# CODE COVERAGE REPORT — TRAVELMATE AI

**Audit Date:** 2026-12-22  
**Tool Used:** `pytest 9.2.0` + `pytest-cov 7.1.0` (`--cov=backend --cov-report=term-missing`)  
**Scope Executed:** `tests/test_agents_unit.py`, `tests/test_api_endpoints.py`, `tests/test_regression.py` (`29` test cases: `28` passed, `1` failed exposing selective replanning trace overwrite bug).

---

## 1. Overall Coverage Summary

| Metric | Measured Result |
|---|---|
| **Backend Statements Total** | `3,076` |
| **Backend Statements Missed** | `1,045` |
| **Backend Statement Coverage** | **`66%`** |
| **Frontend Test Coverage** | **Not Measured** (No unit test runner like Vitest/Jest configured in `frontend/package.json`; verified via `tsc --noEmit`, Vite build, and Playwright Edge E2E) |

---

## 2. Backend Coverage by Module

| Module | Statements | Missed | Coverage | Notes |
|---|---|---|---|---|
| `backend/models/trip.py` | 147 | 0 | **100%** | All Pydantic domain schemas covered. |
| `backend/models/state.py` | 3 | 0 | **100%** | TypedDict state covered. |
| `backend/agents/optimizer_agent.py` | 83 | 2 | **98%** | Budget optimization & deficit resolution well tested. |
| `backend/agents/user_preference_agent.py` | 52 | 3 | **94%** | Group merging & NLP extraction tested. |
| `backend/agents/weather_agent.py` | 30 | 2 | **93%** | Forecast integration tested. |
| `backend/agents/replanning_agents.py` | 134 | 11 | **92%** | All 8 replanning agents exercised. |
| `backend/agents/budget_agent.py` | 65 | 6 | **91%** | Budget brackets & deficits tested. |
| `backend/api/health.py` | 11 | 1 | **91%** | Missing-key branch untested directly. |
| `backend/services/digital_twin_service.py` | 74 | 9 | **88%** | Mahabaleshwar & dynamic city DT covered. |
| `backend/database/repository.py` | 86 | 14 | **84%** | Local JSON CRUD covered; MongoDB lines untested (no live `mongod`). |
| `backend/services/auxiliary_service.py` | 92 | 17 | **82%** | Splitwise & safety tested. |
| `backend/services/journey_service.py` | 188 | 34 | **82%** | Haversine, TSP `<=7` & `>7`, facilities covered; `add_user_review` missed. |
| `backend/agents/itinerary_agent.py` | 93 | 19 | **80%** | Rain replacement & slots covered. |
| `backend/agents/hotel_agent.py` | 68 | 15 | **78%** | Tier selection & rooms covered. |
| `backend/api/saved_trips.py` | 36 | 8 | **78%** | CRUD & 404 covered. |
| `backend/main.py` | 45 | 11 | **76%** | App startup & static mount lines missed in ASGI test mode. |
| `backend/config.py` | 54 | 14 | **74%** | Fallback BaseSettings branch untested. |
| `backend/services/travel_data.py` | 61 | 16 | **74%** | Static catalog covered; dynamic registration partial. |
| `backend/api/trips.py` | 209 | 57 | **73%** | `/plan`, `/expenses/calculate`, `/personality-quiz`, `/review` unit branches missed (tested live separately). |
| `backend/agents/destination_agent.py` | 53 | 15 | **72%** | LLM selection branch missed in mocked unit run (tested live). |
| `backend/agents/transport_agent.py` | 68 | 19 | **72%** | Mahabaleshwar-specific branch untested in unit suite. |
| `backend/services/smart_tourism_service.py` | 139 | 48 | **65%** | Mahabaleshwar branches untested in Goa unit run. |
| `backend/services/replanning_service.py` | 174 | 65 | **63%** | Transport/attraction/budget proposal & what-if branches tested live, not in unit suite. |
| `backend/database/mongo.py` | 42 | 17 | **60%** | Live MongoDB connect/ping untested without `mongod`. |
| `backend/api/companion.py` | 42 | 17 | **60%** | `/action/confirm`, `/action/cancel`, `/history` missed in API unit test. |
| `backend/api/replanning.py` | 96 | 39 | **59%** | Monitoring start/pause, notifications dismiss, analyze missed in unit test. |
| `backend/api/assistant.py` | 18 | 8 | **56%** | Empty-plan crash observed in `test_bug_reproducers.py`. |
| `backend/orchestration/workflow.py` | 175 | 83 | **53%** | `execute_full_planning` covered by live scenario runner instead of mocked unit test. |
| `backend/services/companion_service.py` | 255 | 162 | **36%** | `find_hotel`, `find_places`, `find_facilities`, `budget_info`, `confirm_action` largely uncovered by unit tests. |
| `backend/services/llm_service.py` | 216 | 140 | **35%** | Live Groq calls exercised in live suite, not mocked unit tests. |
| `backend/services/weather_service.py` | 105 | 74 | **30%** | Live OpenWeatherMap API unreachable (no key); Groq weather lines unmocked. |
| `backend/orchestration/assistant_graph.py` | 80 | 68 | **15%** | **Low coverage** — legacy assistant intents barely covered. |
| `backend/test_api.py` | 51 | 51 | **0%** | Script is not pytest-structured (`collected 0 items`). |

---

## 3. Modules Without Meaningful Test Coverage
1. `backend/orchestration/assistant_graph.py` (15%) — Only invoked when `/api/assistant/chat` is called with valid `current_plan`.
2. `backend/services/weather_service.py` (30%) — Live OpenWeatherMap path blocked (no key); Groq seasonal branch untested in unit tests.
3. `backend/services/llm_service.py` (35%) — Cascading, JSON cleanup, and dynamic generators verified via live Groq execution, not deterministic offline unit mocks.
4. `backend/services/companion_service.py` (36%) — Majority of `confirm_action()` and intent branches lack unit tests.
5. `backend/test_api.py` (0%) — Standalone script not runnable under `pytest`.
