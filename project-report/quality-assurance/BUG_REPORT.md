# BUG REPORT — TRAVELMATE AI

**Audit Date:** 2026-12-22  
**Total Verified Defects:** **19** (`1` Critical, `7` High, `7` Medium, `4` Low)

---

## Summary by Severity

| Severity | Count | Bug IDs |
|---|---|---|
| **CRITICAL** | 1 | BUG-10 |
| **HIGH** | 7 | BUG-01, BUG-02, BUG-03, BUG-04, BUG-05, BUG-06, BUG-11 |
| **MEDIUM** | 7 | BUG-07, BUG-08, BUG-09, BUG-12, BUG-13, BUG-14, BUG-15 |
| **LOW** | 4 | BUG-16, BUG-17, BUG-18, BUG-19 |

---

## CRITICAL BUGS

### BUG-10: Severe API Latency (62–119s) & `ReadTimeout` Due to `qwen/qwen3.8-27b` 429s + Blocking SDK Retry
- **Severity:** **CRITICAL** | **Priority:** **P0**
- **Affected Files:** `.env`, `backend/services/llm_service.py` (line 37)
- **Description:** `.env` sets `GROQ_MODEL=qwen/qwen3.8-27b` (1,000 OTPM free-tier limit) and `LLMService` configures `AsyncOpenAI(..., max_retries=1)`. Under multi-agent execution, almost every agent triggers `HTTP 429 Too Many Requests` and the OpenAI client sleeps `4s–51s` per retry before cascading to `openai/gpt-oss-120b` (which replies in `<1s`).
- **Steps to Reproduce:** Send `POST /api/plan` or `POST /api/replan` with a natural language prompt while watching `uvicorn` logs.
- **Expected Result:** Model cascading triggers immediately on 429 (`<2–6s` total plan latency).
- **Actual Result:** Live Phase 9 queries took `62.5s–118.9s` (`test_live_scenarios_and_perf.py` hit `httpx.ReadTimeout` at 120s in initial run; Playwright timed out at 90s when contending).
- **Root Cause:** Blocking `max_retries=1` in `AsyncOpenAI` + low-quota `GROQ_MODEL` override in `.env`.
- **Recommended Fix:** Set `GROQ_MODEL=openai/gpt-oss-120b` in `.env` and `max_retries=0` in `llm_service.py:37`.

---

## HIGH-PRIORITY BUGS

### BUG-01: `POST /api/assistant/chat` Crashes with HTTP 500 When `current_plan` Is Omitted
- **Severity:** **HIGH** | **Priority:** **P1**
- **Affected Files:** `backend/api/assistant.py` (lines 18–26), `backend/orchestration/assistant_graph.py` (line 27)
- **Description:** Calling `/api/assistant/chat` without `current_plan` passes `None` into `AssistantOrchestrator.process_chat`, crashing with `AttributeError: 'NoneType' object has no attribute 'get'`.
- **Steps to Reproduce:** `POST /api/assistant/chat` with `{"message": "Hello"}`.
- **Expected Result:** HTTP 200 contextual reply or HTTP 400 validation message.
- **Actual Result:** HTTP 500 (`test_bug_assistant_chat_without_current_plan_raises_500` FAILED).
- **Recommended Fix:** Guard `current_plan = current_plan or {}` in `AssistantOrchestrator.process_chat`.

### BUG-02: `POST /api/journey/create-custom` Crashes with HTTP 500 for Uncatalogued Cities
- **Severity:** **HIGH** | **Priority:** **P1**
- **Affected File:** `backend/api/trips.py` (lines 271, 296–318, 444–458)
- **Description:** For cities not in static `DESTINATIONS_DATA` (e.g., `"Agra"`), `get_destination_by_id("Agra")` returns `None`, causing `base_dest.get(...)` to throw `AttributeError`.
- **Steps to Reproduce:** `POST /api/journey/create-custom` with `{"destination_name": "Agra", ...}`.
- **Expected Result:** HTTP 200 assembling custom journey using `resolve_coordinates("Agra")`.
- **Actual Result:** Unhandled `AttributeError` (`test_bug_create_custom_journey_unknown_destination_raises_500` FAILED).
- **Recommended Fix:** Default `base_dest = get_destination_by_id(dest_name) or {}` and resolve coordinates dynamically.

### BUG-03: `GET /api/journey/facilities` Crashes for Uncatalogued Cities
- **Severity:** **HIGH** | **Priority:** **P1**
- **Affected File:** `backend/api/trips.py` (lines 140–145)
- **Description:** `dest = get_destination_by_id(destination)` returns `None` for unlisted cities like `"Agra"`, causing `dest.get("attractions", [])` to raise `AttributeError`.
- **Steps to Reproduce:** `GET /api/journey/facilities?destination=Agra`.
- **Expected Result:** HTTP 200 with dynamic attractions/facilities for Agra.
- **Actual Result:** Unhandled `AttributeError` (`test_bug_journey_facilities_unknown_destination_raises_500` FAILED).
- **Recommended Fix:** Fallback cleanly when `dest` is `None` and fetch/synthesize attractions.

### BUG-04: Dynamic Replanning Updates Wrong Budget Field (`total_estimated_cost_inr` vs `total_estimated_budget_inr`)
- **Severity:** **HIGH** | **Priority:** **P1**
- **Affected Files:** `backend/services/replanning_service.py` (lines 232–233), `backend/agents/replanning_agents.py` (line 430)
- **Description:** `BudgetBreakdown` uses `total_estimated_budget_inr`, whereas `DynamicReplanningService` and `ValidationAgent` read/write `total_estimated_cost_inr`, leaving the real budget untouched (`test_bug_replanning_budget_key_mismatch` FAILED).
- **Recommended Fix:** Standardize on `total_estimated_budget_inr` and update `remaining_budget_inr` / `within_budget`.

### BUG-05: What-If Simulator "Apply Scenario" Sends Wrong Budget Parameter (`target_budget` Instead of `total_budget`)
- **Severity:** **HIGH** | **Priority:** **P1**
- **Affected File:** `frontend/src/components/WhatIfSimulator.tsx` (lines 73–76)
- **Description:** Clicking "Apply Scenario" after changing budget sends `{ target_budget: simBudget }` to `/api/replan`, which `BudgetEstimationAgent` (`user_reqs.get("total_budget")`) ignores completely.
- **Recommended Fix:** Pass `{ total_budget: simBudget }` and remove hardcoded Mahabaleshwar bus (`420`) / hotel (`1800`) rates.

### BUG-06: Broken Unsplash Image (`ERR_BLOCKED_BY_ORB`) Across Multiple Views
- **Severity:** **HIGH** | **Priority:** **P1**
- **Affected Files:** `backend/services/travel_data.py:21`, `frontend/src/pages/LandingPage.tsx:113`, `frontend/src/pages/PlannerDashboard.tsx:79`, `backend/api/trips.py:449`
- **Description:** `https://images.unsplash.com/photo-1626014903816-43187c1f7b0e` fails to load (`net::ERR_BLOCKED_BY_ORB`) in Edge on Planner, Destinations, and Saved Trips pages (`03_planner_dashboard.png`, `05_saved_trips.png`).
- **Recommended Fix:** Replace with a verified reachable image URL or local bundled asset and add `onError` fallback handlers.

### BUG-11: No Authentication/Authorization & Unsafe CORS Wildcard With Credentials
- **Severity:** **HIGH** | **Priority:** **P1**
- **Affected Files:** `backend/main.py:38-44`, `backend/api/*.py`
- **Description:** Open CRUD on `/api/saved-trips` and open access to `/api/plan` Groq inference, combined with `allow_origins=["*"]` + `allow_credentials=True`.
- **Recommended Fix:** Restrict CORS origins via `.env` and add user auth + rate limiting before public deployment.

---

## MEDIUM-PRIORITY BUGS

### BUG-07: `HotelAgent` Allocates Only 1 Room for 4 Friends
- **Severity:** **MEDIUM** | **Priority:** **P2**
- **Affected File:** `backend/agents/hotel_agent.py` (line 29)
- **Description:** `(4 // 3) + (1 if (4 % 3) > 1 else 0)` evaluates to `1` room for 4 friends (`test_bug_hotel_agent_4_friends_1_room` FAILED).
- **Recommended Fix:** Use `math.ceil(num_travellers / 2)` for standard double occupancy or `math.ceil(num_travellers / 3)` (`2` rooms for 4 friends).

### BUG-08: Companion Regex Captures Phrase `"My Hotel In Jaipur"` Instead of `"Jaipur"`
- **Severity:** **MEDIUM** | **Priority:** **P2**
- **Affected File:** `backend/services/companion_service.py` (line 629)
- **Description:** Non-greedy regex matches from `"near"` in `"find veg restaurants near my hotel in jaipur"`, extracting `"My Hotel In Jaipur"` (`test_bug_companion_destination_regex_captures_phrase` FAILED).
- **Recommended Fix:** Check `known_places` first or tighten regex to match only proper-noun/single-word city tokens.

### BUG-09: `execute_selective_replanning` Overwrites `agent_trace` on Every Node
- **Severity:** **MEDIUM** | **Priority:** **P2**
- **Affected File:** `backend/orchestration/workflow.py` (lines 217–278)
- **Description:** Uses `state.update(...)` on a plain dict instead of accumulating `agent_trace`, dropping all earlier agent traces (`test_selective_replanning_budget` FAILED: `1` trace instead of `>=4`).
- **Recommended Fix:** Accumulate `agent_trace` explicitly inside a merge helper.

### BUG-12: Navbar Horizontal Overflow at `1600px` & 7 Tabs Hidden on `1280px` Laptops
- **Severity:** **MEDIUM** | **Priority:** **P2**
- **Affected File:** `frontend/src/components/Navbar.tsx` (lines 103–150)
- **Description:** Playwright confirmed `header_overflow_1600: true` and `desktop_1280_full_nav_visible: false`, causing horizontal page shift when clicking right-aligned nav tabs (`06_companion.png`, `07_digital_twin.png`).
- **Recommended Fix:** Consolidate secondary links or adjust spacing/responsive breakpoints so `<header>` stays within `100vw`.

### BUG-13: Companion Unknown `action_id` Silently Modifies Trip With `"Panchgani"`
- **Severity:** **MEDIUM** | **Priority:** **P2**
- **Affected File:** `backend/services/companion_service.py` (lines 507–517)
- **Description:** `POST /api/companion/action/confirm` with an invalid `action_id` returns `200 OK` and adds `"Panchgani"` to a Goa itinerary (`test_bug_companion_confirm_action_unknown_id_returns_404` FAILED).
- **Recommended Fix:** Raise `HTTPException(status_code=404)` when `action_id` is not in `PENDING_ACTIONS`.

### BUG-14: `TravelPlanOptimizerAgent` Claims `"Fully Optimized & Feasible"` Even When `within_budget=False`
- **Severity:** **MEDIUM** | **Priority:** **P2**
- **Affected File:** `backend/agents/optimizer_agent.py` (line 129)
- **Description:** In Live Test 5 (`₹8,000` budget vs `₹23,520` estimated cost), `status` still reported `"Fully Optimized & Feasible"`.
- **Recommended Fix:** Set `status = "Budget Exceeded — Best-Effort Savings Applied"` when `total_estimated > user_budget`.

### BUG-15: 3D Digital Twin Does Not Sync With Itinerary Landmarks or Filter 3D Scene by Day
- **Severity:** **MEDIUM** | **Priority:** **P2**
- **Affected Files:** `backend/services/digital_twin_service.py` (lines 281–355), `frontend/src/components/DigitalTwinExplorer.tsx` (lines 427–464)
- **Description:** Non-Mahabaleshwar cities render 3 generic waypoints instead of actual itinerary attractions; Day filter only filters the sidebar list, not the WebGL scene; camera presets are hardcoded to Mahabaleshwar.
- **Recommended Fix:** Populate `DigitalTwinData` waypoints/routes dynamically from `state["itinerary"]` and toggle 3D mesh group visibility by day.

---

## LOW-PRIORITY BUGS

### BUG-16: Raw Markdown `**bold**` Asterisks Rendered in Companion Chat Bubbles
- **Severity:** **LOW** | **Priority:** **P3**
- **Affected File:** `frontend/src/pages/TravelCompanionView.tsx`
- **Description:** Chat text displays literal `**TravelMate AI Companion**` and `**Jaipur**` (`06_companion.png`).
- **Recommended Fix:** Render lightweight inline Markdown bold/list formatting.

### BUG-17: Error Toasts Display Green Checkmark Icon (`CheckCircle2`)
- **Severity:** **LOW** | **Priority:** **P3**
- **Affected File:** `frontend/src/App.tsx` (line 74)
- **Description:** Error notifications render with a green `CheckCircle2` icon (`08_api_error_toast.png`).
- **Recommended Fix:** Render `AlertCircle` (already imported) when message starts with `"Error"` or `"Failed"`.

### BUG-18: Unused Page Imports (`AssistantView`, `CustomJourneyStudio`) & `google-genai` Dependency
- **Severity:** **LOW** | **Priority:** **P3**
- **Affected Files:** `frontend/src/App.tsx:14,21`, `backend/requirements.txt:12`
- **Description:** Dead modules and unused dependency increase bundle/install footprint.
- **Recommended Fix:** Remove dead imports/files or route to them intentionally; remove unused `google-genai` from `requirements.txt`.

### BUG-19: `oxlint` Fails on Windows (`@oxlint/binding-win32-x64-msvc` Missing) & `datetime.utcnow()` Deprecation
- **Severity:** **LOW** | **Priority:** **P3**
- **Affected Files:** `frontend/package.json`, `backend/database/repository.py:32,98`
- **Description:** `npm run lint` throws native binding error on Windows; `repository.py` uses deprecated `datetime.utcnow()` under Python 3.14.
- **Recommended Fix:** Reinstall `frontend/node_modules` cleanly or use ESLint/Biome; replace `datetime.utcnow()` with `datetime.now(timezone.utc)`.
