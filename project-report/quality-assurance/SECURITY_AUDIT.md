# SECURITY AUDIT REPORT — TRAVELMATE AI

**Audit Date:** 2026-12-22  
**Scope:** Non-destructive static code scan, environment/secret hygiene, CORS, input validation, authentication/authorization, dependency vulnerability audit, and error disclosure checks.

---

## 1. Executive Summary
- **Hardcoded Secrets:** **NONE FOUND** in `backend/` or `frontend/src/`.
- **Frontend Dependency Audit (`npm audit --omit=dev`):** **0 vulnerabilities** across 106 production dependencies (190 total packages).
- **Python Environment Integrity (`py -m pip check`):** **No broken requirements found.**
- **Authentication & Access Control:** **NOT IMPLEMENTED** (all API endpoints are open without user login, JWT, or session ownership).

---

## 2. Security Checklist Results

| Check Area | Status | Evidence / Observation |
|---|---|---|
| API Key Storage | **PASS** | `GROQ_API_KEY` stored in root `.env` and loaded only via `pydantic-settings` in `backend/config.py`. |
| `.gitignore` Protection | **PASS** | `.gitignore` ignores `.env`, `.env*.local`, `frontend/.env`, and `*.env`, keeping `!.env.example`. |
| Client-Side Secret Exposure | **PASS** | Verified `frontend/src/` contains zero `GROQ_API_KEY`, `gsk_`, `AIza`, or `sk-` strings. `VITE_*` only holds `VITE_API_BASE`. |
| Health Endpoint Sanitization | **PASS** | `GET /api/health` (`backend/api/health.py`) returns only model/provider name, never API keys or key prefixes. |
| Frontend NPM Audit | **PASS** | `npm audit --omit=dev` reported `0` info/low/moderate/high/critical vulnerabilities. |
| Python Dependency Check | **PASS** | `py -m pip check` reported `No broken requirements found.` |
| Authentication & Authorization | **FAIL (Missing)** | No login, JWT/OAuth2, API keys, or tenant isolation exist on any endpoint. |
| CORS Policy | **FAIL (Over-Permissive)** | `backend/main.py:38-44` sets `allow_origins=["*"]` with `allow_credentials=True`. |
| Rate Limiting / Quota Guard | **FAIL (Missing)** | No middleware (`slowapi` or token bucket) protects `/api/plan` or `/api/companion/chat` from abuse or Groq quota exhaustion. |
| Error Message Disclosure | **PARTIAL** | Several endpoints return raw Python exception strings (`str(e)`) in HTTP 500 responses. |
| Input Validation | **PARTIAL** | FastAPI + Pydantic validate typed schemas (`UserRequirements`), but major POST routes accept untyped `Dict[str, Any] = Body(...)`. |

---

## 3. Detailed Security Findings

### SEC-01 (HIGH): Complete Absence of Authentication & Authorization
- **Affected Files:** `backend/api/saved_trips.py`, `backend/api/trips.py`, `backend/api/replanning.py`, `backend/api/companion.py`
- **Observation:** Any client able to reach port `8000` can list (`GET /api/saved-trips`), modify, duplicate, or delete (`DELETE /api/saved-trips/{trip_id}`) all saved trips, inspect replanning history, and trigger paid/rate-limited Groq LLM requests (`POST /api/plan`).
- **Recommendation:** Implement JWT or OAuth2 user sessions before public deployment, and scope `TripRepository` queries by authenticated `user_id`.

### SEC-02 (HIGH): Unsafe CORS Configuration (`allow_origins=["*"]` + `allow_credentials=True`)
- **Affected File:** `backend/main.py` (lines 38–44)
- **Observation:** `CORSMiddleware` allows all origins (`*`) alongside `allow_credentials=True`. Allowing arbitrary origins violates least-privilege in production and enables any malicious website visited by a user to call local/hosted backend endpoints.
- **Recommendation:** Read allowed origins from `settings.ALLOWED_ORIGINS` (e.g., `["http://localhost:5173", "http://127.0.0.1:5173"]` in dev and exact domain in prod).

### SEC-03 (MEDIUM): Untyped `Dict[str, Any]` Request Payloads & Missing Rate Limiting
- **Affected Files:** `backend/api/trips.py`, `backend/api/replanning.py`, `backend/api/companion.py`
- **Observation:** Endpoints such as `POST /api/plan`, `POST /api/replan`, and `POST /api/journey/create-custom` accept raw `Dict[str, Any] = Body(...)` instead of strict Pydantic request models, bypassing automatic HTTP `422` validation and enabling invalid payloads to reach internal code (causing HTTP 500 `AttributeError`s, e.g., on `create-custom`). Additionally, no per-IP rate limiting exists to protect the Groq API key quota.
- **Recommendation:** Define explicit Pydantic request DTOs for every POST route and attach `slowapi` rate limits to AI-calling endpoints.

### SEC-04 (LOW): Raw Exception Text Returned in HTTP 500 Responses
- **Affected Files:** `backend/api/trips.py:22,45`, `backend/api/assistant.py:34`, `backend/api/companion.py:34`
- **Observation:** Endpoints raise `HTTPException(status_code=500, detail=f"...: {str(e)}")`, exposing internal Python messages like `'NoneType' object has no attribute 'get'` directly to clients.
- **Recommendation:** Log full stack traces server-side via `logger.exception(...)` and return sanitized generic error messages with correlation IDs to clients.
