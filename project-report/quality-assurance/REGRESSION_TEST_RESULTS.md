# TRAVELMATE AI – Regression Test Results

**Execution Date:** December 22, 2026  
**Command Executed:**
```bash
py -m pytest -v --cov=backend --cov-report=term-missing \
  tests/test_agents_unit.py \
  tests/test_api_endpoints.py \
  tests/test_bug_reproducers.py \
  tests/test_regression.py
```

---

## Overall Pytest Results
- **Total Tests Executed:** `43`
- **Passed:** `43`
- **Failed:** `0`
- **Skipped:** `0`
- **Execution Time:** `15.27s`
- **Backend Statement Coverage:** `71%` (`3,472` statements, `1,012` missed) — up from `66%` pre-fix.

---

## Regression Coverage Breakdown

| Suite File | Tests | Passed | Scope Covered |
|---|---:|---:|---|
| `tests/test_agents_unit.py` | 18 | 18 | User Preference, Destination (known & unknown), Transport, Hotel, Weather, Budget, Itinerary, Optimizer, 8 Replanning Agents, Selective Replanning, Haversine/TSP Routing, Splitwise, Digital Twin, Journey Studio, Companion, `TripRepository` CRUD |
| `tests/test_api_endpoints.py` | 7 | 7 | Health, Destinations/DigitalTwin/Safety/SmartTourism, Auth (`register`, `login`, `me`, `logout`, `401`, `403` ownership isolation, `409` duplicate email, PBKDF2 hash storage), Journey Studio routes, Replanning lifecycle, Companion & Assistant endpoints |
| `tests/test_bug_reproducers.py` | 13 | 13 | Verified regressions for `BUG-01..BUG-04`, `BUG-07..BUG-10`, `BUG-13..BUG-15`, unknown action `404`, and uncatalogued city stay change |
| `tests/test_regression.py` | 5 | 5 | Core health check, Budget/Optimizer cost enforcement, non-increasing TSP route optimization, Splitwise transaction bounds, Database persistence round-trip |

---

## Regression Verification Matrix by Core Workflow

| Core Workflow | Automated Coverage | Live Verification | Status |
|---|---|---|---|
| **Multi-Agent Travel Plan Generation** | `test_agents_unit.py`, `test_api_endpoints.py` | Scenarios 1–5 (`200 OK`) | **NO REGRESSION** |
| **LangGraph Parallel Orchestration** | `test_selective_replanning_budget`, `test_bug_selective_replanning_preserves_agent_trace` | Scenarios 1–7 (`8` agents traced) | **NO REGRESSION** |
| **My Journey Studio & TSP Optimizer** | `test_journey_studio_endpoints`, `test_reg_route_optimizer_never_increases_distance` | Facilities + `109 km` saved + token save/load | **NO REGRESSION** |
| **Dynamic Real-Time Replanning** | `test_all_8_replanning_agents`, `test_replanning_lifecycle_and_validation_errors` | `weather`, `attraction`, `transport`, `budget`, `approve`, `history`, `restore` | **NO REGRESSION** |
| **Smart Travel Companion** | `test_companion_and_assistant_endpoints`, `test_bug_companion_*` | 8/8 queries (`200 OK`, accurate intents, `no_raw_bold=True`) | **NO REGRESSION** |
| **Saved Trips Auth & Persistence** | `test_saved_trips_auth_crud_and_ownership`, `test_reg_database_save_reload_delete` | E2E Registration, Save, View, Delete (`200`/`401`/`403`) | **NO REGRESSION** |
| **Digital Twin Synchronization** | `test_bug_digital_twin_synchronizes_itinerary`, `test_destinations_and_digital_twin_and_safety` | Test 7 (`Jaipur 3D Digital Twin`), E2E WebGL Canvas (`1` canvas) | **NO REGRESSION** |
