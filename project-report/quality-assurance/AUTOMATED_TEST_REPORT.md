# AUTOMATED TEST REPORT — TRAVELMATE AI

**Audit Date:** 2026-12-22  
**Frameworks Used:** `pytest 9.2.0` + `pytest-cov 7.1.0` + `pytest-asyncio 1.5.0` (Backend), `Playwright 1.66.1` via Microsoft Edge (`channel="msedge"`) (Frontend E2E), `httpx` AsyncClient (Live API & Scenario Runner).

---

## 1. Existing Test Discovery
- **Discovered Existing File:** `backend/test_api.py` (78 lines).
- **Pytest Discovery Check (`py -m pytest --collect-only backend/test_api.py`):** **`0 items collected`**.
- **Root Cause:** `backend/test_api.py` defines a single script entrypoint `async def run_tests()` under `if __name__ == "__main__":` rather than `test_*` functions, uses live `saved-trips` mutations without cleanup, and hardcodes a Mahabaleshwar prompt.

---

## 2. Newly Created Automated Test Suites (Non-Destructive, Isolated in `tests/`)

| Test Suite File | Purpose | Total Cases | Passed | Failed | Notes |
|---|---|---|---|---|---|
| `tests/test_agents_unit.py` | Unit tests for 8 planning agents, 8 replanning agents, algorithms (TSP, Splitwise), DT, Smart Tourism, Companion intents, and isolated `TripRepository` CRUD | **18** | **17** | **1** | 1 failure exposes real selective replanning trace-overwrite bug (`workflow.py:217-278`). |
| `tests/test_api_endpoints.py` | FastAPI ASGI integration tests across health, destinations, DT, safety, saved trips, journey studio, replanning lifecycle, companion & assistant validation | **6** | **6** | **0** | Covers 200, 400, 404 paths using isolated temp storage. |
| `tests/test_regression.py` | Core workflow regression suite (health, budget optimizer, TSP bounds, Splitwise bounds, DB roundtrip) | **5** | **5** | **0** | Ready for CI/post-fix runs. |
| `tests/test_bug_reproducers.py` | Explicit bug reproducer assertions for confirmed backend defects (BUG-01 to BUG-08) | **8** | **1** | **7** | 7 failures confirm live bugs (`500` crashes, key mismatch, silent 200 fallback, 1-room for 4 friends, greedy regex). |
| `tests/test_e2e_browser.py` | Playwright Edge E2E automation covering 17 UI journey checks + screenshots + network/console monitoring | **17** | **16*** | **1** | *Step 16 failed on broken Unsplash image (`ERR_BLOCKED_BY_ORB`); companion & toast partial behaviors documented in `FRONTEND_TEST_REPORT.md`. |

---

## 3. How to Re-Run Automated Suites

```powershell
# Run core backend unit + API + regression suite with coverage
py -m pytest -v --cov=backend --cov-report=term-missing tests/test_agents_unit.py tests/test_api_endpoints.py tests/test_regression.py

# Run bug reproducer suite (expected to pass once bugs are fixed)
py -m pytest -v tests/test_bug_reproducers.py

# Run Playwright browser E2E against running frontend (5173) & backend (8000)
py tests/test_e2e_browser.py
```
