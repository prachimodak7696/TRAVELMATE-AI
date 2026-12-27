# REGRESSION TEST REPORT — TRAVELMATE AI

**Audit Date:** 2026-12-22  
**Suite Locations:** `tests/test_regression.py` (Core Passing Regressions) & `tests/test_bug_reproducers.py` (Defect-Fix Verification Suite)

---

## 1. Regression Coverage Matrix

| Regression Area | Test File / Case | Current Pre-Fix Status | Post-Fix Target |
|---|---|---|---|
| System Health & Agent Registry | `test_regression.py::test_reg_health_check` | **PASS** | Must remain PASS |
| Budget Deficit & 3-Stage Optimizer | `test_regression.py::test_reg_budget_and_optimizer_enforcement` | **PASS** | Must remain PASS |
| Haversine + TSP Route Optimizer Approval | `test_regression.py::test_reg_route_optimizer_never_increases_distance` | **PASS** | Must remain PASS |
| Splitwise $O(N)$ Debt Settlement Bounds | `test_regression.py::test_reg_splitwise_settlement_bounds` | **PASS** | Must remain PASS |
| Database Save / Reload / Delete Cycle | `test_regression.py::test_reg_database_save_reload_delete` | **PASS** | Must remain PASS |
| API Endpoint Contracts & 400/404 Handling | `tests/test_api_endpoints.py` (6 tests) | **PASS** | Must remain PASS |
| Assistant Chat Without Active Plan | `test_bug_reproducers.py::test_bug_assistant_chat_without_current_plan_raises_500` | **FAIL (500)** | Fix BUG-01 -> PASS (200) |
| Custom Journey Unknown City | `test_bug_reproducers.py::test_bug_create_custom_journey_unknown_destination_raises_500` | **FAIL (500)** | Fix BUG-02 -> PASS (200) |
| Journey Facilities Unknown City | `test_bug_reproducers.py::test_bug_journey_facilities_unknown_destination_raises_500` | **FAIL (500)** | Fix BUG-03 -> PASS (200) |
| Replanning Budget Total Update | `test_bug_reproducers.py::test_bug_replanning_budget_key_mismatch` | **FAIL** | Fix BUG-04 -> PASS |
| Companion Unknown `action_id` Guard | `test_bug_reproducers.py::test_bug_companion_confirm_action_unknown_id_returns_404` | **FAIL (200)** | Fix BUG-05 -> PASS (404) |
| Hotel Room Math for 4 Friends | `test_bug_reproducers.py::test_bug_hotel_agent_4_friends_1_room` | **FAIL (1 room)** | Fix BUG-07 -> PASS (>=2 rooms) |
| Companion Regex Destination Parsing | `test_bug_reproducers.py::test_bug_companion_destination_regex_captures_phrase` | **FAIL** | Fix BUG-08 -> PASS |
| Selective Replanning Trace Accumulation | `test_agents_unit.py::test_selective_replanning_budget` | **FAIL (1 trace)** | Fix BUG-09 -> PASS (>=4 traces) |
| Broken Unsplash Image & E2E Flow | `tests/test_e2e_browser.py` | **PARTIAL** | Fix image URL & navbar overflow -> 100% PASS |

---

## 2. Post-Fix Verification Command
Once approved fixes are applied to `backend/` and `frontend/`, execute:

```powershell
py -m pytest -v --cov=backend --cov-report=term-missing tests/
py tests/test_e2e_browser.py
```

All tests in `tests/test_regression.py`, `tests/test_api_endpoints.py`, `tests/test_agents_unit.py`, and `tests/test_bug_reproducers.py` must pass (`0 failed`) with zero new console/network errors in Playwright.
