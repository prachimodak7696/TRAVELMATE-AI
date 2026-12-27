# AI AGENT & LANGGRAPH ORCHESTRATION TEST REPORT — TRAVELMATE AI

**Audit Date:** 2026-12-22  
**Inspected & Executed Files:** `backend/orchestration/workflow.py`, `backend/agents/*.py`, `backend/agents/replanning_agents.py`, `backend/services/companion_service.py`, `backend/orchestration/assistant_graph.py`, `backend/services/llm_service.py`.

---

## 1. LangGraph `StateGraph` Architecture (Observed from Code)

```mermaid
flowchart LR
    START([START]) --> UP[user_preference_agent]
    UP --> DEST[destination_agent]
    DEST --> TRANS[transport_agent]
    TRANS --> HOTEL[hotel_agent]
    HOTEL --> WEATHER[weather_agent]
    WEATHER --> BUDGET[budget_agent]
    BUDGET --> ITIN[itinerary_agent]
    ITIN --> OPT[optimizer_agent]
    OPT --> END([END])
```

- **State Definition (`backend/models/state.py`):** `TravelPlanState(TypedDict, total=False)` with `agent_trace: Annotated[List[Dict[str, Any]], operator.add]`.
- **Important Architectural Observation:** Although the docstring in `workflow.py:52` mentions *"Parallel execution of Transport, Hotel, Weather, Budget"*, the compiled graph edges (lines 71–77) execute **100% sequentially** (`destination -> transport -> hotel -> weather -> budget -> itinerary -> optimizer`).
- **Selective Replanning Discrepancy:** `execute_selective_replanning()` bypasses `planning_graph` and mutates a plain dict via `state.update()`, losing `operator.add` accumulation and overwriting `agent_trace` (BUG-09).
- **Disconnected Agents:** The 8 agents in `backend/agents/replanning_agents.py` and the 10 conversational roles in `SmartCompanionService` run outside LangGraph via direct async method calls.

---

## 2. Truthfulness Audit of Every Agent Implementation

| Agent Name | File | Actual Decision Mechanism | LLM Used? | Live External API? | Verdict |
|---|---|---|---|---|---|
| **User Preference Agent** | `user_preference_agent.py` | Groq NLP JSON extraction + regex fallback + group averaging | **Yes (Groq)** | No | **PASS** (Real AI) |
| **Destination Recommendation Agent** | `destination_agent.py` | Static catalog lookup + Groq dynamic profile/rationale generation | **Yes (Groq)** | No | **PASS** (Real AI) |
| **Transportation Agent** | `transport_agent.py` | Groq dynamic transit generation + Groq selection + heuristic fallback | **Yes (Groq)** | No (booking links static) | **PASS** (Real AI, Estimated Prices) |
| **Hotel Recommendation Agent** | `hotel_agent.py` | Static catalog + Groq dynamic stays + Groq selection (room math bug for 4 pax) | **Yes (Groq)** | No (booking links static) | **PARTIAL** (BUG-07) |
| **Weather and Safety Agent** | `weather_agent.py` | OpenWeatherMap if key present -> else Groq seasonal forecast -> heuristic | **Yes (Groq)** | Optional (Key absent -> **Simulated/AI**) | **SIMULATED / AI** |
| **Budget Estimation Agent** | `budget_agent.py` | Deterministic arithmetic + Groq optimization suggestions | **Yes (Groq)** | No | **PASS** |
| **Itinerary Planning Agent** | `itinerary_agent.py` | Static/Groq attractions + deterministic day slot builder + rain swap | **Yes (Groq)** | No | **PASS** |
| **Travel Plan Optimizer Agent** | `optimizer_agent.py` | 3-stage deterministic cost-cut loop + Groq explainable synthesis | **Yes (Groq)** | No | **PARTIAL** (BUG-14) |
| **Change Detection Agent** | `replanning_agents.py` | Keyword/severity rule engine scanning itinerary slots | **No** | No | **RULE-BASED** |
| **Weather Monitoring Agent** | `replanning_agents.py` | Hardcoded 3 indoor shelter templates (Wax Museum, Cheese Factory, Tea Pavilion) | **No** | No | **SIMULATED** |
| **Transport Monitoring Agent** | `replanning_agents.py` | Hardcoded 2 bypass route templates | **No** | No | **SIMULATED** |
| **Attraction Availability Agent** | `replanning_agents.py` | Hardcoded 2 substitute attraction templates | **No** | No | **SIMULATED** |
| **Budget Replanning Agent** | `replanning_agents.py` | Hardcoded 3 savings bullets (`Mountain Cottage`, `Thali`, `24 km`) | **No** | No | **SIMULATED** |
| **Accommodation Agent (Replan)** | `replanning_agents.py` | Hardcoded 2 stay templates (`Highland Strawberry Homestay`, `Pine Forest Lodge`) | **No** | No | **SIMULATED** |
| **Itinerary Replanning Agent** | `replanning_agents.py` | Deterministic list swap (`old_acts.pop(0)`) | **No** | No | **RULE-BASED** |
| **Validation Agent** | `replanning_agents.py` | Deterministic check (reads wrong budget key `total_estimated_cost_inr`) | **No** | No | **FAIL** (BUG-04) |
| **Smart Companion 10-Role Mesh** | `companion_service.py` | Keyword intent classifier + static/Groq item discovery + Groq conversational reply | **Yes (Groq)** | No | **PARTIAL** (BUG-05, BUG-08, missing intents) |

---

## 3. Live Travel Planning Scenarios (Phase 9 Executed Results)

| Scenario | Status | Latency | Destination | Est. Cost vs Budget | Within Budget? | Issues Observed |
|---|---|---|---|---|---|---|
| **1. Goa Romantic (3d, 2p, ₹35k)** | `200` | `62.5s` | Goa | ₹27,300 / ₹35,000 | `True` | Latency inflated by 429 retries. |
| **2. Manali Adventure (4d, Delhi, 4p, ₹30k)** | `200` | `109.1s` | Manali | ₹20,160 / ₹30,000 | `True` | Selected HRTC Bus + Hosteller Manali accurately. |
| **3. Jaipur Heritage (3d, 2p, ₹25k)** | `200` | `88.7s` | Jaipur | ₹22,890 / ₹25,000 | `True` | Selected Vande Bharat + Shahpura House Heritage Haveli. |
| **4. Missing Info ("Plan trip to Goa for 2p")** | `200` | `118.9s` | Goa | ₹41,895 / ₹50,000 | `True` | **Silent Defaults:** Did not prompt user for missing origin/dates; assumed New Delhi, Dec 1–5, ₹50k. |
| **5. Tight Budget (5d Luxury Goa, 4p, ₹8k)** | `200` | `81.8s` | Goa | ₹23,520 / ₹8,000 | `False` | Correctly flagged `within_budget: false`, but optimizer still labeled status `"Fully Optimized & Feasible"`. |
| **6. Preference/Budget Change (₹35k -> ₹18k)** | `200` | `74.1s` | Goa | ₹15,540 / ₹18,000 | `True` | Successfully recalculated costs within new ₹18k cap. |
| **7. Destination Change (Goa -> Jaipur)** | `200` | `88.6s` | Jaipur | Updated | `True` | Zero Goa leakage; itinerary updated to Amber Fort, City Palace, Hawa Mahal. |

---

## 4. Smart Travel Companion Live Queries (Phase 12 Executed Results)

| Query | Intent Detected | Latency | Cards | Outcome |
|---|---|---|---|---|
| `Find vegetarian restaurants near my hotel` | `find_food` | `2.65s` | 4 | **PASS** — Returned Goa vegetarian options near hotel. |
| `Suggest cheaper transportation` | `general_chat` | `1.59s` | 0 | **PARTIAL** — Answered via Groq text, but lacks a dedicated `find_transport` intent/cards. |
| `What can I visit nearby?` | `find_places` | `2.40s` | 4 | **PASS** — Returned Goa attractions & contextual reply. |
| `What activities can I do tomorrow?` | `general_chat` | `0.82s` | 0 | **PARTIAL** — Answered generically instead of reading Day 2 itinerary stops. |
| `Change tomorrow's itinerary` | `general_chat` | `0.75s` | 0 | **FAIL** — Missed `modify_itinerary` intent (no `action_preview` generated). |
| `Find nearby hospitals` | `find_facilities` | `0.79s` | 1 | **PASS** — Returned hospital card for Goa. |
| `How much budget is remaining?` | `budget_info` | `0.45s` | 1 | **PASS** — Correctly calculated `₹7,700` remaining from ₹35,000. |
| `Find hotels under ₹3,000 per night` | `find_hotel` | `15.44s` | 2 | **PASS** — Returned Zostel Goa (₹1,800/night). |
