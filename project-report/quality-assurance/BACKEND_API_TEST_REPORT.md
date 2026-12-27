# BACKEND REST API TEST REPORT — TRAVELMATE AI

**Audit Date:** 2026-12-22  
**Test Execution Methods:** FastAPI `ASGITransport` (`tests/test_api_endpoints.py`, `tests/test_bug_reproducers.py`) + Live Uvicorn HTTP tests (`tests/test_live_scenarios_and_perf.py`) against `http://127.0.0.1:8000`.

---

## 1. Complete Endpoint Audit Matrix

| Method | Endpoint | Success Test | Error / Validation Test | Result | Notes |
|---|---|---|---|---|---|
| `GET` | `/api/health` | `200 OK` | N/A | **PASS** | Returns DB mode, Groq model, `demo_mode: false`, 8 agents. |
| `POST` | `/api/plan` | `200 OK` (5 scenarios) | Empty/invalid handling | **PASS** (Slow) | Dynamic Groq plans work; latency `62.5s–118.9s` due to 429 retry bug. |
| `POST` | `/api/replan` | `200 OK` (budget, dest) | Missing `current_plan` -> `400` | **PASS** | Selective agents run; drops earlier `agent_trace` items (BUG-09). |
| `GET` | `/api/destinations` | `200 OK` | Query params `interests`, `budget` | **PASS** | Returns scored destinations. |
| `GET` | `/api/destinations/{id}` | `200 OK` | Unknown ID | **PARTIAL** | Returns `None` (`{"success": true, "data": null}`) instead of `404`. |
| `GET` | `/api/digital-twin/{id}` | `200 OK` | `?weather=Rain` | **PASS** | Dynamic city coords resolved; generic waypoints outside Mahabaleshwar. |
| `GET` | `/api/safety/{dest_name}` | `200 OK` | Custom city `"Jaipur"` | **PASS** | Adapts contact titles & hospital labels dynamically. |
| `POST` | `/api/expenses/calculate` | `200 OK` (Unit/Service) | Untyped payload | **PARTIAL** | Works for valid dict; untyped `Body(...)` lacks 422 schema check. |
| `POST` | `/api/personality-quiz` | `200 OK` (via UI & Service) | Default dict | **PASS** | Rule-based profile match (`SmartTourismService`). |
| `GET` | `/api/smart-tourism/{dest}` | `200 OK` | Custom city `"Goa"` | **PASS** | Returns simulated/heuristic Smart Tourism 2.0 overview. |
| `GET` | `/api/surprise-me` | `200 OK` | N/A | **PASS** | Random selection from `DESTINATIONS_DATA`. |
| `GET` | `/api/journey/facilities` | `200 OK` (`Goa`) | `?destination=Agra` -> **500** | **FAIL** | Crashes with `AttributeError` when `get_destination_by_id` returns `None` (BUG-03). |
| `GET` | `/api/journey/essential-facilities` | `200 OK` (`Goa`) | Category filter | **PASS** | Returns 8 essential facilities (synthesized for uncatalogued cities). |
| `POST` | `/api/journey/calculate-route` | `200 OK` | Missing fields | **PASS** | Computes leg distances & times via Haversine. |
| `POST` | `/api/journey/optimize` | `200 OK` | Unordered stops | **PASS** | Saved `109.0 km`; sets `requires_user_approval: true`. |
| `POST` | `/api/journey/save` | `200 OK` | N/A | **PASS** | Returns `TMJ-*` share token (in-memory only). |
| `GET` | `/api/journey/get/{id}` | `200 OK` | Invalid ID -> `404` | **PASS** | Clean 404 on missing token. |
| `POST` | `/api/journey/create-custom` | `200 OK` (`Goa`) | `"Agra"` -> **500** | **FAIL** | Crashes on uncatalogued city (BUG-02); off-by-one day count vs AI planner. |
| `POST` | `/api/saved-trips` | `200 OK` | N/A | **PASS** | Persists to local JSON (or MongoDB if running). |
| `GET` | `/api/saved-trips` | `200 OK` | N/A | **PASS** | Lists all saved trips sorted descending. |
| `GET` | `/api/saved-trips/{id}` | `200 OK` | Missing -> `404` | **PASS** | Clean 404 handling. |
| `DELETE` | `/api/saved-trips/{id}` | `200 OK` | Missing -> `404` | **PASS** | Clean delete & 404 handling. |
| `POST` | `/api/saved-trips/{id}/duplicate` | `200 OK` | Missing -> `404` | **PASS** | Clones trip with new ID. |
| `POST` | `/api/companion/chat` | `200 OK` (8 queries) | Empty msg -> `400` | **PASS** | Context-aware Groq replies; some intent gaps (see AI Agent report). |
| `POST` | `/api/companion/action/confirm` | `200 OK` | Bad `action_id` -> **200** | **FAIL** | Should return `404`, instead falls back to adding `"Panchgani"` (BUG-05). |
| `POST` | `/api/companion/action/cancel` | `200 OK` | N/A | **PASS** | Cancels pending action cleanly. |
| `GET` | `/api/companion/context` | `200 OK` | N/A | **PASS** | Returns suggested prompts. |
| `POST` | `/api/assistant/chat` | `200 OK` (`with plan`) | Missing `current_plan` -> **500** | **FAIL** | Crashes with `AttributeError` when `current_plan` is omitted (BUG-01). |
| `GET` | `/api/replanning/status` | `200 OK` | N/A | **PASS** | Returns simulated monitoring channels. |
| `POST` | `/api/replanning/simulate-event` | `200 OK` (4 types) | Missing plan -> `400` | **PASS** | Generates approval-ready proposal (5 agents traced). |
| `POST` | `/api/replanning/approve` | `200 OK` | Missing plan -> `400` | **PASS** | Archives history & applies plan (wrong budget key BUG-04). |
| `POST` | `/api/replanning/reject` | `200 OK` | N/A | **PASS** | Preserves original plan. |
| `GET` | `/api/replanning/history` | `200 OK` | N/A | **PASS** | Returns version snapshots. |
| `POST` | `/api/replanning/restore/{id}` | `200 OK` | Bad ID -> `404` | **PASS** | Restores prior snapshot cleanly. |
| `POST` | `/api/replanning/what-if` | `200 OK` | Missing plan -> `400` | **PASS** | Returns non-destructive simulation metrics. |
