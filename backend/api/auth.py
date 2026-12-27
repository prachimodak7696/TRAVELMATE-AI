from fastapi import APIRouter, Body, Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from typing import Any, Dict, Optional

from backend.services.auth_service import AuthService, get_current_user
from backend.services.rate_limiter import auth_rate_limiter

router = APIRouter(prefix="/api/auth", tags=["Authentication"])
_optional_bearer = HTTPBearer(auto_error=False)


@router.post("/register", status_code=status.HTTP_201_CREATED)
async def register(request: Request, payload: Dict[str, Any] = Body(...)):
    """Create a new user account with a salted PBKDF2-HMAC-SHA256 password hash."""
    auth_rate_limiter.check(request, "auth_register")
    name = str(payload.get("name") or "")
    email = str(payload.get("email") or "")
    password = str(payload.get("password") or "")
    result = await AuthService.register_user(name=name, email=email, password=password)
    return {"success": True, "data": result}


@router.post("/login")
async def login(request: Request, payload: Dict[str, Any] = Body(...)):
    """Verify credentials and issue a signed Bearer session token."""
    auth_rate_limiter.check(request, "auth_login")
    email = str(payload.get("email") or "")
    password = str(payload.get("password") or "")
    if not email.strip() or not password:
        raise HTTPException(status_code=400, detail="Email and password are required.")
    result = await AuthService.authenticate_user(email=email, password=password)
    return {"success": True, "data": result}


@router.post("/logout")
async def logout(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(_optional_bearer),
):
    """Revoke the current Bearer token."""
    if not credentials or not credentials.credentials:
        raise HTTPException(status_code=401, detail="Authentication required.")
    AuthService.revoke_token(credentials.credentials)
    return {"success": True, "message": "Logged out successfully."}


@router.get("/me")
async def current_profile(current_user: Dict[str, Any] = Depends(get_current_user)):
    """Return the authenticated user's profile."""
    return {"success": True, "data": {"user": current_user}}
