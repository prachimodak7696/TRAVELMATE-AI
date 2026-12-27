# CUSTOM TRIP PLANNING – FIX IMPLEMENTATION REPORT

**Project:** TRAVELMATE AI  
**Report Date:** 2026-12-24  
**Classification:** FIXED AND VERIFIED (Pytest + Live Multi-Destination + Playwright E2E)

---

## 1. Root Cause Summary & Exact Files Modified

Custom trip failures (`"Error: Travel planning service encountered an internal error."`) and stale inline studio state stemmed from unvalidated `None`/string numeric types across downstream agents, unvalidated `None` coordinates/costs in custom journey payloads, rigid city lookups, substring attraction merging bugs (`Goa Point A` vs `Goa Point B`), and stale `BuildMyJourneyView` selections across inline destination changes.

| File | Changes Made |
|---|---|
| `backend/services/itinerary_pipeline.py` | Created unified `deduplicate_and_validate_places`, `cluster_places_across_days`, and `build_non_repeating_itinerary`. Fixed canonical title normalization so trailing single letters (e.g. `"Goa Point A"` vs `"Goa Point B"`) are preserved and exact word-set / `<0.08 km` co-location checks prevent false duplicates. |
| `backend/api/trips.py` | Added strict `400` validation in `POST /api/plan` and `POST /api/journey/create-custom` (negative budget, `num_travellers < 1`, malformed dates, `end_date < start_date`). Hardened `_safe_int` / `_safe_float` helpers, integrated live geocoding (`providers_service.geocode_location`) and OSRM routing in `/api/journey/facilities` and `/api/journey/calculate-route`, and wired `create-custom` through `build_non_repeating_itinerary` supporting `interests`, `food_preferences`, `hotel_preferences`, and `selected_attractions`. |
| `backend/agents/hotel_agent.py` | Coerced `num_travellers` & `total_budget`, normalized stay tiers (`tier \|\| facility_type \|\| "Mid-range"`), and ensured safe fallback stay synthesis without `KeyError`/`NoneType`. |
| `backend/agents/destination_agent.py` | Integrated `providers_service.geocode_location()` fallback and dynamic profile normalization before registering unfamiliar destinations. |
| `backend/agents/transport_agent.py` | Normalized numeric fields (`num_travellers`, `total_budget`) and sanitized LLM transport entries. |
| `backend/agents/itinerary_agent.py` | Integrated curated places, user-selected attractions, live `providers_service.discover_places()`, and Groq suggestions via `build_non_repeating_itinerary` while preserving `[Weather Replacement]` semantics. |
| `backend/agents/weather_agent.py`, `backend/agents/budget_agent.py`, `backend/agents/optimizer_agent.py` | Guarded empty forecast lists and normalized `None`/string numeric inputs. |
| `backend/services/weather_service.py` | Padded short LLM forecast responses to match `duration_days` and labeled Groq estimates `is_simulated: True`, `data_status: "ESTIMATED DATA"`. |
| `backend/services/digital_twin_service.py` | Safe `float()` parsing for waypoint coordinates (`None`/string safe). |
| `backend/orchestration/workflow.py` | Added `RestaurantAgent` (`Restaurant Discovery Agent`) into the 9-agent `StateGraph` and coerced shared numeric totals before auxiliary computation. |
| `frontend/src/pages/PlannerDashboard.tsx` | Added `disabled={loading}`, reversed-date toast validation (`"Error: Return date must be on or after departure date."`), and positive finite numeric guards. |
| `frontend/src/pages/BuildMyJourneyView.tsx` | Skipped empty-destination calls, validated `finalDestination.trim()`, and reset `selectedLivingFacility` and `selectedFoodStops` cleanly when switching destinations inline (resolving earlier stale state leakage). |
| `frontend/src/pages/CustomJourneyStudio.tsx` | Skipped empty mount fetch and added client date-order validation. |
| `frontend/src/services/api.ts` | Exposed typed client helpers (`fetchLlmStatus`, `searchDiscoveryPlaces`, `discoverNearbyPlaces`, `discoverHotels`, `discoverRestaurants`). |

---

## 2. Before vs. After Behavior

| Scenario | Before Fix | After Fix |
|---|---|---|
| Custom destination `"Ratnagiri"` via Planner (`POST /api/plan`) | Crashed with `500 Internal Server Error` (`KeyError`/`NoneType` downstream). | Returns HTTP `200`, generates unique multi-day itinerary & Digital Twin (`15,279.1 ms` E2E browser round-trip). |
| Custom Journey Studio `"Hampi"` + multiple stops (`POST /api/journey/create-custom`) | `None` coordinates crashed float casts / `500` on unknown destinations; inline destination switches leaked old selections. | Returns HTTP `200`, resets stale selections on city switch, calculates multi-stop road route (`km`), and opens 3D Digital Twin (`canvas=1`). |
| Custom plan with manually supplied places (`Goa Point A`, `Goa Point B`, 3 days) | Earlier substring normalization merged `Goa Point A` with `Goa Point B` (`1/1` activities). | Keeps both distinct stops (`2/2` activities, `dup_free=True`) across all 5 tested cities. |
| Invalid inputs (`end_date < start_date`, negative budget) | Silent invalid ranges or server errors. | Rejected cleanly with HTTP `400` and client toast validation (`toast_shown=True` in Playwright). |

---

## 3. Post-Fix Test Evidence

- **Playwright Custom Trip E2E (`scratch/test_custom_trip_e2e.py`):** **8/8 PASS** (`0` console errors, `0` page errors, `0` unexpected HTTP errors), covering registration, reversed-date validation, Ratnagiri custom plan, Save/Retrieve, Hampi My Journey Studio + stops + 3D Digital Twin, Goa standard plan, and Dynamic Replanning Digital Twin sync.
- **Live 5-City API Suite (`scratch/verify_all_destinations_live.py`):** `POST /api/plan` and `POST /api/journey/create-custom` returned `200` with `no_duplicates=True` across `Goa`, `Manali`, `Mahabaleshwar`, `Pune`, and `Hampi`.
- **Backend Pytest Regression (`pytest`):** **55/55 PASS**, `71%` code coverage.
