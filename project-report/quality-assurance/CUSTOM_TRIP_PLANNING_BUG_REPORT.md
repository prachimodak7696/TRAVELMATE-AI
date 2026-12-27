# CUSTOM TRIP PLANNING – ROOT CAUSE BUG REPORT

**Reported Symptom:**  
When planning a custom trip (e.g. entering an uncatalogued destination such as `"Ratnagiri"` in the Planner's `"Suggest / Custom Location"` flow or using custom trip-planning / My Journey Studio), the frontend displayed:

> `"Error: Travel planning service encountered an internal error."`

---

## 1. Request Trace (End-to-End)

1. **Frontend Submission ([PlannerDashboard.tsx](file:///c:/Users/admin.DESKTOP-A2370QF/agentic%20ai%20treap%20planing/frontend/src/pages/PlannerDashboard.tsx)):**
   - `handleSubmit()` builds `{ raw_prompt, user_requirements: { preferred_destination: customDestination, ... } }` and invokes `generatePlan(payload)` in [TripContext.tsx](file:///c:/Users/admin.DESKTOP-A2370QF/agentic%20ai%20treap%20planing/frontend/src/context/TripContext.tsx).
   - `api.planTrip(payload)` ([api.ts](file:///c:/Users/admin.DESKTOP-A2370QF/agentic%20ai%20treap%20planing/frontend/src/services/api.ts)) sends `POST /api/plan`.
   - When `/api/plan` catches an unhandled exception and returns HTTP `500` with `detail: "Travel planning service encountered an internal error."` ([trips.py](file:///c:/Users/admin.DESKTOP-A2370QF/agentic%20ai%20treap%20planing/backend/api/trips.py#L29)), `TripContext.generatePlan` displays `Error: ${err.message}`.
2. **Backend Execution ([workflow.py](file:///c:/Users/admin.DESKTOP-A2370QF/agentic%20ai%20treap%20planing/backend/orchestration/workflow.py)):**
   - `UserPreferenceAgent` -> `DestinationAgent` -> parallel fan-out to `[TransportationAgent, HotelAgent, WeatherAgent]` -> `BudgetEstimationAgent` -> `ItineraryAgent` -> `TravelPlanOptimizerAgent`.
   - For uncatalogued destinations (`get_destination_by_id("Ratnagiri") is None`), `DestinationAgent` calls `llm_service.generate_destination_profile()`. When Groq omits `hotels` or hits `400 BadRequest` / `429 RateLimitError`, `selected_destination` proceeds with `hotels: []`.
   - `HotelAgent.run()` then calls `llm_service.generate_dynamic_stays()`, whose JSON schema returns `"facility_type"` instead of `"tier"` (or returns `[]` under 400/429 rate-limits).

---

## 2. Exact Backend Traceback Evidence (Observed in Live Uvicorn Log `task-4561.log` & Deterministic Reproducer)

### Crash A — `KeyError: 'tier'` in `HotelAgent.run()`
```text
2026-12-23 20:35:45,616 [ERROR] travelmate.api.trips: Agent orchestration failed
Traceback (most recent call last):
  File "...\backend\api\trips.py", line 23, in generate_travel_plan
    plan = await execute_full_planning(user_inputs, raw_prompt=raw_prompt)
  ...
  File "...\backend\orchestration\workflow.py", line 34, in node_hotel
    return await HotelAgent.run(state)
  File "...\backend\agents\hotel_agent.py", line 100, in run
    "summary": f"Selected {selected_hotel['tier']} hotel '{selected_hotel['name']}' ({nights} nights, {rooms_needed} room(s)) for ₹{selected_hotel['total_cost_inr']:,} via {decision_source}."
                           ~~~~~~~~~~~~~~^^^^^^^^
KeyError: 'tier'
INFO:     127.0.0.1:52453 - "POST /api/plan HTTP/1.1" 500 Internal Server Error
```
(Also occurred at `backend\agents\hotel_agent.py`, line 88: `if h["tier"].lower() == pref_tier.lower():`.)

### Crash B — `TypeError: 'NoneType' object is not subscriptable` in `HotelAgent.run()`
```text
2026-12-23 20:35:45,388 [ERROR] travelmate.api.trips: Agent orchestration failed
Traceback (most recent call last):
  File "...\backend\api\trips.py", line 23, in generate_travel_plan
    plan = await execute_full_planning(user_inputs, raw_prompt=raw_prompt)
  ...
  File "...\backend\agents\hotel_agent.py", line 100, in run
    "summary": f"Selected {selected_hotel['tier']} hotel '{selected_hotel['name']}' ({nights} nights, {rooms_needed} room(s)) for ₹{selected_hotel['total_cost_inr']:,} via {decision_source}."
                           ~~~~~~~~~~~~~~^^^^^^^^
TypeError: 'NoneType' object is not subscriptable
INFO:     127.0.0.1:49305 - "POST /api/plan HTTP/1.1" 500 Internal Server Error
```

---

## 3. Confirmed Root Causes & Contributing Factors

| ID | Affected Module | Root Cause | Impact |
|---|---|---|---|
| **RC-1** | `backend/agents/hotel_agent.py` | Schema mismatch (`generate_dynamic_stays` emits `facility_type` without `tier`), unguarded `h["tier"]`/`h["price_per_night_inr"]` access, no fallback when `raw_hotels` / LLM stays return `[]`, and subscripting `selected_hotel` when `None`. | HTTP `500` `"Travel planning service encountered an internal error."` on custom/uncatalogued cities (`Ratnagiri`, etc.). |
| **RC-2** | `backend/services/llm_service.py` | Groq `400 Bad Request` errors with `json_validate_failed` / `failed to generate json` were not retried without `response_format={"type": "json_object"}`, triggering premature cascading across models and hitting `429` rate limits faster. | Increased LLM cascade retries and empty dynamic stay/attraction responses. |
| **RC-3** | Sibling Agents (`destination_agent.py`, `transport_agent.py`, `itinerary_agent.py`, `weather_agent.py`, `budget_agent.py`, `optimizer_agent.py`), `digital_twin_service.py`, `workflow.py` | Partial LLM JSON, `None`/string numeric inputs, missing `"title"`/`"mode"`/`"tier"` keys, empty `attractions` or `forecasts` lists, and 1-day-only LLM forecast padding (`test_weather_agent_returns_forecasts`) lacked defensive guards. | Latent `KeyError`/`TypeError`/`IndexError`/`ValueError` on custom or partial payloads. |
| **RC-4** | `backend/api/trips.py` & `frontend/src/pages/*` | `/api/plan` lacked explicit validation for invalid date ranges (`end_date < start_date`) or negative budgets; `/api/journey/create-custom` used `int(d.get(k, default))` / `float(d.get(k, default))` which raised `TypeError` when `None` values were sent in custom place objects; `PlannerDashboard` submit buttons lacked `disabled={loading}`; `BuildMyJourneyView` & `CustomJourneyStudio` triggered facility fetches on empty `""` destinations. | Unfriendly `400`/`500` errors on invalid inputs or empty initial studio state. |
