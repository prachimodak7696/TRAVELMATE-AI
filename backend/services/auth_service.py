"""
Authentication and Password Security Service for TRAVELMATE AI.

Provides:
- Salted PBKDF2-HMAC-SHA256 password hashing (never stores plaintext)
- Constant-time password and signature verification
- Compact HMAC-SHA256 Bearer token issuance, verification, and revocation
- Dual persistence: MongoDB `users` collection with async-locked JSON fallback
"""

import asyncio
import base64
import hashlib
import hmac
import json
import logging
import os
import secrets
import time
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from backend.config import settings
from backend.database.mongo import db_manager

logger = logging.getLogger("travelmate.auth")

LOCAL_USERS_FILE = Path(__file__).parent.parent / "data" / "local_users.json"
_USERS_FILE_LOCK = asyncio.Lock()

# Ephemeral runtime fallback secret if AUTH_SECRET_KEY is unset in environment
_RUNTIME_SECRET = secrets.token_hex(32)
_REVOKED_JTIS: set[str] = set()

_bearer_scheme = HTTPBearer(auto_error=False)


def _get_signing_secret() -> bytes:
    configured = getattr(settings, "AUTH_SECRET_KEY", "").strip()
    secret = configured if configured else _RUNTIME_SECRET
    return secret.encode("utf-8")


def hash_password(password: str) -> str:
    """Hash a password with a per-user 16-byte random salt via PBKDF2-HMAC-SHA256."""
    salt = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000)
    return f"pbkdf2_sha256${salt}${dk.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    """Verify a password against a stored PBKDF2-HMAC-SHA256 hash in constant time."""
    try:
        algo, salt, expected_hex = stored_hash.split("$", 2)
        if algo != "pbkdf2_sha256":
            return False
        dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000)
        return hmac.compare_digest(dk.hex(), expected_hex)
    except Exception:
        return False


def _b64url_encode(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def _b64url_decode(data: str) -> bytes:
    padding = "=" * (-len(data) % 4)
    return base64.urlsafe_b64decode(data + padding)


def _ensure_local_users_file() -> None:
    LOCAL_USERS_FILE.parent.mkdir(parents=True, exist_ok=True)
    if not LOCAL_USERS_FILE.exists():
        LOCAL_USERS_FILE.write_text("[]", encoding="utf-8")


async def _load_local_users() -> List[Dict[str, Any]]:
    async with _USERS_FILE_LOCK:
        _ensure_local_users_file()
        try:
            return json.loads(LOCAL_USERS_FILE.read_text(encoding="utf-8"))
        except Exception:
            return []


async def _save_local_users(users: List[Dict[str, Any]]) -> None:
    async with _USERS_FILE_LOCK:
        _ensure_local_users_file()
        LOCAL_USERS_FILE.write_text(json.dumps(users, indent=2), encoding="utf-8")


def _public_user(user: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": user["id"],
        "name": user["name"],
        "email": user["email"],
        "created_at": user.get("created_at", ""),
    }


class AuthService:
    """User account registration, credential check, and Bearer token management."""

    TOKEN_TTL_SECONDS = 24 * 3600

    @classmethod
    async def find_user_by_email(cls, email: str) -> Optional[Dict[str, Any]]:
        norm_email = email.strip().lower()
        if db_manager.is_connected and db_manager.db is not None:
            doc = await db_manager.db["users"].find_one({"email": norm_email}, {"_id": 0})
            if doc:
                return doc

        users = await _load_local_users()
        for u in users:
            if u.get("email", "").lower() == norm_email:
                return u
        return None

    @classmethod
    async def find_user_by_id(cls, user_id: str) -> Optional[Dict[str, Any]]:
        if db_manager.is_connected and db_manager.db is not None:
            doc = await db_manager.db["users"].find_one({"id": user_id}, {"_id": 0})
            if doc:
                return doc

        users = await _load_local_users()
        for u in users:
            if u.get("id") == user_id:
                return u
        return None

    @classmethod
    async def register_user(cls, name: str, email: str, password: str) -> Dict[str, Any]:
        clean_name = name.strip()
        clean_email = email.strip().lower()

        if len(clean_name) < 2:
            raise HTTPException(status_code=400, detail="Name must be at least 2 characters.")
        if "@" not in clean_email or "." not in clean_email.split("@")[-1]:
            raise HTTPException(status_code=400, detail="A valid email address is required.")
        if len(password) < 6:
            raise HTTPException(status_code=400, detail="Password must be at least 6 characters.")

        existing = await cls.find_user_by_email(clean_email)
        if existing:
            raise HTTPException(status_code=409, detail="An account with this email already exists.")

        user_doc = {
            "id": f"usr_{uuid.uuid4().hex[:12]}",
            "name": clean_name,
            "email": clean_email,
            "password_hash": hash_password(password),
            "created_at": datetime.now(timezone.utc).isoformat(),
        }

        if db_manager.is_connected and db_manager.db is not None:
            await db_manager.db["users"].insert_one(dict(user_doc))
        else:
            users = await _load_local_users()
            users.append(user_doc)
            await _save_local_users(users)

        token = cls.issue_token(user_doc)
        return {"user": _public_user(user_doc), "token": token}

    @classmethod
    async def authenticate_user(cls, email: str, password: str) -> Dict[str, Any]:
        user = await cls.find_user_by_email(email)
        if not user or not verify_password(password, user.get("password_hash", "")):
            raise HTTPException(status_code=401, detail="Invalid email or password.")
        token = cls.issue_token(user)
        return {"user": _public_user(user), "token": token}

    @classmethod
    def issue_token(cls, user: Dict[str, Any]) -> str:
        header = _b64url_encode(json.dumps({"alg": "HS256", "typ": "JWT"}, separators=(",", ":")).encode("utf-8"))
        now = int(time.time())
        payload = _b64url_encode(
            json.dumps(
                {
                    "sub": user["id"],
                    "email": user["email"],
                    "name": user["name"],
                    "iat": now,
                    "exp": now + cls.TOKEN_TTL_SECONDS,
                    "jti": uuid.uuid4().hex,
                },
                separators=(",", ":"),
            ).encode("utf-8")
        )
        signing_input = f"{header}.{payload}".encode("ascii")
        sig = hmac.new(_get_signing_secret(), signing_input, hashlib.sha256).digest()
        return f"{header}.{payload}.{_b64url_encode(sig)}"

    @classmethod
    def verify_token(cls, token: str) -> Dict[str, Any]:
        try:
            parts = token.split(".")
            if len(parts) != 3:
                raise ValueError("Malformed token")
            header_b64, payload_b64, sig_b64 = parts
            signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
            expected_sig = hmac.new(_get_signing_secret(), signing_input, hashlib.sha256).digest()
            actual_sig = _b64url_decode(sig_b64)
            if not hmac.compare_digest(expected_sig, actual_sig):
                raise ValueError("Invalid token signature")

            claims = json.loads(_b64url_decode(payload_b64).decode("utf-8"))
            if int(claims.get("exp", 0)) < int(time.time()):
                raise ValueError("Token expired")
            if claims.get("jti") in _REVOKED_JTIS:
                raise ValueError("Token revoked")
            return claims
        except HTTPException:
            raise
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired authentication token.",
                headers={"WWW-Authenticate": "Bearer"},
            )

    @classmethod
    def revoke_token(cls, token: str) -> None:
        claims = cls.verify_token(token)
        jti = claims.get("jti")
        if jti:
            _REVOKED_JTIS.add(jti)


async def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(_bearer_scheme),
) -> Dict[str, Any]:
    """FastAPI dependency enforcing valid Bearer authentication."""
    if not credentials or credentials.scheme.lower() != "bearer" or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Please sign in to access saved trips.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    claims = AuthService.verify_token(credentials.credentials)
    user = await AuthService.find_user_by_id(claims["sub"])
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account not found or token no longer valid.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return _public_user(user)
