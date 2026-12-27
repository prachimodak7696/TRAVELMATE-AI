# RECOMMENDED FIXES — TRAVELMATE AI

> **Note per QA Protocol:** No production source files were modified during this initial audit. Apply these fixes only after review and approval.

---

## Priority 1 — Critical & High-Impact Fixes (Do Before Hackathon Demo)

### FIX-01: Eliminate 25–47s Groq 429 Blocking Retries & Switch Active Model
- **Bugs Addressed:** Severe API latency (>60–120s per trip plan) and `ReadTimeout` failures.
- **Affected Files:** `.env`, `backend/services/llm_service.py`
- **Root Cause:** `.env` overrides `GROQ_MODEL` to `qwen/qwen3.8-27b` (1,000 OTPM free-tier limit), and `LLMService._init_clients()` initializes `AsyncOpenAI(..., max_retries=1)` so the SDK sleeps up to 47 seconds on `Retry-After` before cascading to `openai/gpt-oss-120b`.
- **Fix:**
  1. Update `.env`: `GROQ_MODEL=openai/gpt-oss-120b`.
  2. In `backend/services/llm_service.py:37`, change `max_retries=0` so HTTP 429 immediately cascades to backup models in `<50ms` instead of sleeping.
  3. Enable `response_format={"type": "json_object"}` (when supported) in `generate_json()` to eliminate malformed JSON warnings.

### FIX-02: Fix HTTP 500 Crash in `/api/assistant/chat` When No Trip Is Active
- **Bugs Addressed:** BUG-01
- **Affected File:** `backend/orchestration/assistant_graph.py` (line 27) & `backend/api/assistant.py` (line 20)
- **Fix:** Guard `current_plan = current_plan or {}` in `AssistantOrchestrator.process_chat()` and return a helpful prompt/destination-discovery response when `current_plan` is empty instead of calling `.get()` on `None`.

### FIX-03: Fix HTTP 500 Crashes in `/api/journey/facilities` and `/api/journey/create-custom` for Uncatalogued Cities
- **Bugs Addressed:** BUG-02, BUG-03
- **Affected File:** `backend/api/trips.py` (lines 140–145, 271–304, 444–459)
- **Fix:** When `get_destination_by_id(dest_name)` returns `None`, fall back to `base_dest = {}` and use `resolve_coordinates(dest_name)` + `get_living_facilities_for_destination(dest_name)` instead of calling `.get()` on `None` or falling back to hardcoded `(17.92, 73.65)` Mahabaleshwar coordinates. Also align day count calculation `(d2 - d1).days` consistently with `ItineraryAgent`.

### FIX-04: Fix Budget Key Mismatch in Dynamic Replanning & Validation
- **Bugs Addressed:** BUG-04
- **Affected Files:** `backend/services/replanning_service.py` (line 232–233), `backend/agents/replanning_agents.py` (line 430)
- **Fix:** Read and update `total_estimated_budget_inr` (matching `BudgetBreakdown` schema in `backend/models/trip.py:118`) and recalculate `remaining_budget_inr` and `within_budget`.

### FIX-05: Fix Selective Replanning Overwriting `agent_trace`
- **Bugs Addressed:** BUG-09
- **Affected File:** `backend/orchestration/workflow.py` (lines 217–278)
- **Fix:** Create a helper `merge_node_result(state, res)` inside `execute_selective_replanning()` that appends `res.get("agent_trace", [])` onto `state["agent_trace"]` instead of overwriting it via `state.update(res)`.

### FIX-06: Fix `WhatIfSimulator` Budget Payload Field (`total_budget` vs `target_budget`)
- **Bugs Addressed:** What-If Simulator "Apply Scenario" silently ignoring budget changes.
- **Affected File:** `frontend/src/components/WhatIfSimulator.tsx` (lines 74–76)
- **Fix:** Send `{ total_budget: simBudget }` (matching `BudgetEstimationAgent` / `UserRequirements`), compute `end_date` from `currentPlan.user_requirements.start_date`, and derive baseline transport/hotel costs from `currentPlan` instead of hardcoded `420` / `1800` constants.

### FIX-07: Fix Broken Unsplash Image URL (`ERR_BLOCKED_BY_ORB`)
- **Bugs Addressed:** Broken image across `LandingPage.tsx`, `PlannerDashboard.tsx`, `DestinationsView.tsx`, `SavedTripsView.tsx`, and `travel_data.py`.
- **Affected Files:** `backend/services/travel_data.py:21`, `frontend/src/pages/LandingPage.tsx:113`, `frontend/src/pages/PlannerDashboard.tsx:79`, `backend/api/trips.py:449`
- **Fix:** Replace `photo-1626014903816-43187c1f7b0e` with a verified working Unsplash hill-station photo URL or local bundled asset in `frontend/src/assets/`, and add `onError` image fallbacks on `<img>` tags.

### FIX-08: Fix Navbar Horizontal Overflow (`>1600px`) & Hidden Tabs on `1280px` Laptops
- **Bugs Addressed:** Header overflow shifting page layouts (`06_companion.png`, `07_digital_twin.png`).
- **Affected File:** `frontend/src/components/Navbar.tsx`
- **Fix:** Add `overflow-x-hidden` or tighten nav padding / group secondary items into a dropdown menu ("Tools ▾") so all navigation links fit cleanly within `1280px–1440px` without causing horizontal page scroll.

---

## Priority 2 — Medium & Low Fixes (Correctness, UX & Security Hardening)

1. **FIX-09 (`backend/services/companion_service.py`):**
   - Return HTTP `404` on unknown `action_id` in `confirm_action` instead of silently inserting `"Panchgani"`.
   - Fix `_detect_destination_in_query` regex so `"near my hotel in jaipur"` extracts `"Jaipur"` rather than `"My Hotel In Jaipur"`.
   - Remove duplicate `follow_ups` assignment and duplicate `"Response Generation Agent"` trace in `else:` branch (lines 453–482).
2. **FIX-10 (`backend/agents/hotel_agent.py:29`):** Fix room calculation for groups (`math.ceil(num_travellers / 2)` or `3` max per room cleanly, e.g., `4` friends -> `2` rooms instead of `1`).
3. **FIX-11 (`frontend/src/pages/TravelCompanionView.tsx` & `App.tsx`):**
   - Parse `**bold**` Markdown in companion chat bubbles (e.g., light regex/JSX formatter) so raw asterisks never show.
   - Show an error icon (`AlertCircle`, already imported in `App.tsx:24`!) on error toasts instead of green `CheckCircle2`.
   - Persist `currentPlan` + `activeTab` in `sessionStorage` / `localStorage` (or clear companion chat when `currentPlan` is null) so `F5` refresh doesn't lose the active trip.
   - Remove unused dead imports `AssistantView` and `CustomJourneyStudio` in `App.tsx`.
4. **FIX-12 (`backend/services/digital_twin_service.py` & `DigitalTwinExplorer.tsx`):**
   - Build 3D waypoints directly from the generated `itinerary` activities and `selected_hotel` instead of 3 generic placeholders.
   - Filter Three.js waypoint meshes and route splines when the user clicks `Day 1 / Day 2 / Day 3`, and dynamically generate camera presets from `data.waypoints` instead of hardcoding `Arthur's Seat / Pratapgad / Venna Lake`.
5. **FIX-13 (`backend/services/replanning_service.py` & `frontend/src/pages/SmartTourismView.tsx`):** Remove pre-seeded Mahabaleshwar notifications on startup and empty-plan Sahyadri fallbacks.
6. **FIX-14 (Security & Concurrency):** Restrict CORS `allow_origins` via `settings.ALLOWED_ORIGINS`, add Pydantic request DTOs + `slowapi` rate limiting, add `asyncio.Lock` around local JSON file writes, move `ReplanningStateStore` & `SAVED_JOURNEYS` to MongoDB/Redis, and parallelize `transport_agent`, `hotel_agent`, and `weather_agent` in LangGraph `workflow.py`.
