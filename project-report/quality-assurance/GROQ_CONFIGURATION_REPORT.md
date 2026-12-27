# GROQ CONFIGURATION REPORT

**Project:** TRAVELMATE AI  
**Report Date:** 2026-12-24  
**Classification:** LIVE DATA (Groq API) + VERIFIED CODE & UNIT/LIVE TESTS

---

## 1. Environment & Credential Security

- `GROQ_API_KEY` is read strictly from `backend/.env` via Pydantic `Settings` (`backend/config.py`) and never hardcoded in source files.
- `.gitignore` excludes `*.env`, `.env`, and environment secret artifacts so credentials are never committed.
- `backend/services/llm_service.py` implements `_sanitize_error_message()` to scrub `gsk_[A-Za-z0-9_-]+` tokens from logs and HTTP responses (`test_groq_invalid_key_401_aborts_without_key_leak` verified zero key leakage).
- `.env.example` documents `GROQ_MODEL="openai/gpt-oss-120b"` alongside optional provider keys (`GOOGLE_MAPS_API_KEY`, `AMADEUS_CLIENT_ID`, `AMADEUS_CLIENT_SECRET`, `OPENWEATHER_API_KEY`).

---

## 2. Live Model Discovery & Model Selection

Live verification against `GET https://api.groq.com/openai/v1/models` and `GET /api/llm/status` returned HTTP `200`:

| Field | Observed Result |
|---|---|
| `configured` | `true` |
| `reachable` | `true` |
| `sample_completion_ok` | `true` |
| `configured_model` | `"openai/gpt-oss-120b"` |
| `configured_model_supported` | `true` |
| `active_model` | `"openai/gpt-oss-20b"` (dynamic fallback during burst) |
| `available_chat_models` | `["allam-2-7b", "openai/gpt-oss-120b", "openai/gpt-oss-20b", "qwen/qwen3.8-27b"]` |
| `data_status` | `"LIVE DATA"` |
| `error` | `null` |

The previous invalid/deprecated default model identifiers were replaced in `.env.example` and `LLMService._build_model_order()` so model calls prioritize live-verified chat models (`openai/gpt-oss-120b`, `openai/gpt-oss-20b`, `qwen/qwen3.8-27b`, `allam-2-7b`) and dynamically refresh supported models from `/openai/v1/models`.

---

## 3. Error Handling, Rate Limits & Centralization Audit

All agents (`UserPreferenceAgent`, `DestinationAgent`, `HotelAgent`, `RestaurantAgent`, `TransportAgent`, `WeatherAgent`, `BudgetAgent`, `ItineraryAgent`, `OptimizerAgent`, and `SmartCompanionService`) route LLM inference through the shared `LLMService` singleton (`backend/services/llm_service.py`).

Verified resilience modes:
1. **Missing API Key (`test_groq_missing_key_fails_gracefully`):** Sets `last_status = "UNAVAILABLE"`, returns `None` cleanly without crashing, and reports `reachable: False`, `data_status: "UNAVAILABLE"`.
2. **Invalid Credentials HTTP 401 (`test_groq_invalid_key_401_aborts_without_key_leak`):** Fast-fails in **1 attempt** (`last_status = "UNAUTHORIZED"`), strips `gsk_*` strings, and avoids hammering backup models with bad credentials.
3. **Unsupported Model / 404 & Rate Limit 429 (`test_groq_unsupported_model_and_429_cascade` + live logs):** Uses bounded retry (`0.25s` backoff) and cascades deterministically to supported backup models (`openai/gpt-oss-20b` / `qwen/qwen3.8-27b`). Observed live under concurrent 5-destination testing in `uvicorn` logs: 429s on `openai/gpt-oss-120b` automatically cascaded and completed with `HTTP/1.1 200 OK`.
4. **JSON Mode Rejection (`HTTP 400 json_validate_failed`):** Retries cleanly without `response_format={"type": "json_object"}` and parses JSON payload safely.

---

## 4. Verification Summary

| Check | Result | Evidence |
|---|---|---|
| `GET /api/llm/status` (live backend) | PASS | `200 OK`, `reachable=true`, `data_status="LIVE DATA"` |
| `test_groq_missing_key_fails_gracefully` | PASS | Graceful `UNAVAILABLE` |
| `test_groq_invalid_key_401_aborts_without_key_leak` | PASS | Fast-fail 1 attempt, redacted token |
| `test_groq_unsupported_model_and_429_cascade` | PASS | Cascaded to `openai/gpt-oss-20b` |
| Central `LLMService` adoption | PASS | All 9 workflow agents + companion share `LLMService` |
