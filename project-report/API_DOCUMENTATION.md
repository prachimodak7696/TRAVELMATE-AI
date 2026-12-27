# TRAVELMATE AI: Complete Backend API Documentation

The TRAVELMATE AI backend is built on **FastAPI** (Python 3.10+) with asynchronous routing, strict Pydantic model serialization, CORS middleware, and automated OpenAPI (Swagger) schema generation at `/docs`.

---

## 1. Master API Endpoint Index

| # | HTTP Method | Endpoint Path | Tag / Category | Request Payload Summary | Key Response Fields | Implementation Status |
| :- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `GET` | `/api/health` | Health Check | None | `status`, `database.mode`, `llm_provider`, `features` | **VERIFIED ACTIVE** |
| 2 | `POST` | `/api/plan` | Travel Planning | `{raw_prompt?, user_requirements}` | `success`, `data: TravelPlan` (LangGraph output) | **VERIFIED ACTIVE** |
| 3 | `POST` | `/api/replan` | Travel Planning | `{current_plan, modification_type, modified_params}` | `success`, `data: TravelPlan` (selective replanning) | **VERIFIED ACTIVE** |
| 4 | `GET` | `/api/destinations` | Destinations | Query params: `interests`, `budget` | `success`, `data: DestinationRecommendation[]` | **VERIFIED ACTIVE** |
| 5 | `GET` | `/api/destinations/{id}` | Destinations | Path param: `dest_id` | `success`, `data: DestinationData` | **VERIFIED ACTIVE** |
| 6 | `GET` | `/api/digital-twin/{id}` | Digital Twin | Path: `dest_id`, Query: `weather` | `success`, `data: DigitalTwinData` (waypoints, routes) | **VERIFIED ACTIVE** |
| 7 | `GET` | `/api/safety/{name}` | Safety & Support | Path param: `dest_name` | `success`, `data: SafetyAssistantData` | **VERIFIED ACTIVE** |
| 8 | `POST` | `/api/expenses/calculate`| Expenses | `{total_budget, group_members, transport_cost, hotel_cost}` | `success`, `data: ExpenseSplitData` (balances, settlements) | **VERIFIED ACTIVE** |
| 9 | `POST` | `/api/personality-quiz` | Smart Tourism | `{answers: Record<string, string>}` | `success`, `data: TravelPersonalityProfile` | **VERIFIED ACTIVE** |
| 10 | `GET` | `/api/smart-tourism/{name}`| Smart Tourism | Path: `dest_name`, Query: `travellers` | `risk`, `crowd`, `environmental`, `culture_food`, `accessibility` | **VERIFIED ACTIVE** |
| 11 | `GET` | `/api/surprise-me` | Smart Tourism | None | `success`, `data: {destination, surprise_reason}` | **VERIFIED ACTIVE** |
| 12 | `GET` | `/api/journey/facilities` | Journey Studio | Query param: `destination` | `living_facilities`, `food_stops`, `essential_facilities`, `attractions` | **VERIFIED ACTIVE** |
| 13 | `GET` | `/api/journey/essential-facilities` | Journey Studio | Query params: `destination`, `category` | `success`, `data: EssentialFacilityItem[]` | **VERIFIED ACTIVE** |
| 14 | `POST` | `/api/journey/calculate-route` | Journey Studio | `{start_location, destination, intermediate_stops, travel_mode}` | `total_distance_km`, `total_duration_hours`, `legs` | **VERIFIED ACTIVE** |
| 15 | `POST` | `/api/journey/optimize` | Journey Studio | `{start_location, destination, intermediate_stops, travel_mode}` | `original_route`, `optimized_route`, `distance_saved_km`, `time_saved_hours` | **VERIFIED ACTIVE** |
| 16 | `POST` | `/api/journey/create-custom` | Journey Studio | `{destination_name, selected_living_facility, selected_food_stops, selected_places...}` | `success`, `data: TravelPlan` (assembled custom journey) | **VERIFIED ACTIVE** |
| 17 | `POST` | `/api/journey/save` | Journey Studio | `{journey_data}` | `success`, `journey_id`, `share_url` | **VERIFIED ACTIVE** |
| 18 | `GET` | `/api/journey/get/{id}` | Journey Studio | Path param: `journey_id` | `success`, `data: SavedJourney` | **VERIFIED ACTIVE** |
| 19 | `POST` | `/api/journey/review` | Journey Studio | `{entity_type, entity_id, author, rating, comment}` | `success`, `message`, `review_id` | **VERIFIED ACTIVE** |
| 20 | `GET` | `/api/replanning/status` | Real-Time Replanning | None | `is_active`, `is_paused`, `monitored_channels` | **VERIFIED ACTIVE** |
| 21 | `POST` | `/api/replanning/monitoring/start` | Real-Time Replanning | `{channels?}` | `success`, `message`, `data: monitoring_status` | **VERIFIED ACTIVE** |
| 22 | `POST` | `/api/replanning/monitoring/pause` | Real-Time Replanning | None | `success`, `message`, `data: monitoring_status` | **VERIFIED ACTIVE** |
| 23 | `GET` | `/api/replanning/notifications` | Real-Time Replanning | None | `success`, `data: ReplanningNotification[]` | **VERIFIED ACTIVE** |
| 24 | `POST` | `/api/replanning/notifications/dismiss` | Real-Time Replanning | `{notification_id}` | `success: boolean` | **VERIFIED ACTIVE** |
| 25 | `POST` | `/api/replanning/analyze` | Real-Time Replanning | `{event, current_plan}` | `priority`, `affected_days`, `affected_activities` | **VERIFIED ACTIVE** |
| 26 | `POST` | `/api/replanning/propose` | Real-Time Replanning | `{event, current_plan}` | `success`, `data: ReplanningProposal` | **VERIFIED ACTIVE** |
| 27 | `POST` | `/api/replanning/approve` | Real-Time Replanning | `{proposal_id, current_plan}` | `success`, `message`, `updated_plan`, `version` | **VERIFIED ACTIVE** |
| 28 | `POST` | `/api/replanning/reject` | Real-Time Replanning | `{proposal_id, reason?}` | `success`, `message` | **VERIFIED ACTIVE** |
| 29 | `GET` | `/api/replanning/history` | Real-Time Replanning | None | `success`, `data: ReplanningHistoryItem[]` | **VERIFIED ACTIVE** |
| 30 | `POST` | `/api/replanning/history/{id}/restore` | Real-Time Replanning | Path: `version_id`, Body: `{current_plan}` | `success`, `message`, `restored_plan` | **VERIFIED ACTIVE** |
| 31 | `POST` | `/api/replanning/simulate` | Real-Time Replanning | `{event_type, destination?}` | `success`, `notification`, `proposal` | **VERIFIED ACTIVE** |
| 32 | `POST` | `/api/companion/chat` | Travel Companion | `{message, current_plan?, session_id?}` | `reply`, `cards`, `action_preview`, `follow_ups`, `agent_trace` | **VERIFIED ACTIVE** |
| 33 | `POST` | `/api/companion/action/confirm` | Travel Companion | `{action_id, current_plan?}` | `success`, `message`, `updated_plan` | **VERIFIED ACTIVE** |
| 34 | `POST` | `/api/companion/action/cancel` | Travel Companion | `{action_id}` | `success: boolean`, `message` | **VERIFIED ACTIVE** |
| 35 | `GET` | `/api/companion/context` | Travel Companion | None | `success`, `suggested_prompts`, `active_agents` | **VERIFIED ACTIVE** |
| 36 | `DELETE`| `/api/companion/history` | Travel Companion | None | `success: boolean` | **VERIFIED ACTIVE** |
| 37 | `POST` | `/api/saved-trips` | Saved Trips Store | `{trip: TravelPlan}` | `success: true`, `data: TravelPlan` (with `id`) | **VERIFIED ACTIVE** |
| 38 | `GET` | `/api/saved-trips` | Saved Trips Store | None | `success: true`, `data: TravelPlan[]` | **VERIFIED ACTIVE** |
| 39 | `GET` | `/api/saved-trips/{id}` | Saved Trips Store | Path param: `trip_id` | `success: true`, `data: TravelPlan` | **VERIFIED ACTIVE** |
| 40 | `DELETE`| `/api/saved-trips/{id}` | Saved Trips Store | Path param: `trip_id` | `success: true`, `message` | **VERIFIED ACTIVE** |
| 41 | `POST` | `/api/saved-trips/{id}/duplicate` | Saved Trips Store | Path param: `trip_id` | `success: true`, `data: duplicated_plan` | **VERIFIED ACTIVE** |
| 42 | `POST` | `/api/assistant/chat` | Legacy Assistant | `{message, current_plan}` | `reply`, `plan_updated`, `updated_plan` | **VERIFIED ACTIVE** |

---

## 2. Core API Workflow Specifications

### Workflow 1: LangGraph Full Multi-Agent Planning
- **Route:** `POST /api/plan`
- **Frontend Caller:** `PlannerDashboard.tsx` (`api.generatePlan(payload)`)
- **Backend Flow:**
  ```mermaid
  sequenceDiagram
    autonumber
    actor User
    participant FE as Frontend Dashboard
    participant API as /api/plan
    participant Graph as LangGraph Orchestrator
    participant State as TravelPlanState
    participant Agents as 8 Planning Agents
    participant Repo as TripRepository

    User->>FE: Enters Prompt ("3-day trip to Mahabaleshwar, ₹20k")
    FE->>API: POST /api/plan {raw_prompt: "..."}
    API->>Graph: execute_full_planning()
    Graph->>State: Initialize TravelPlanState
    Graph->>Agents: Sequential & Parallel Node Runs
    Agents-->>Graph: Updates state with stay, route, budget, itinerary
    Graph-->>API: Returns compiled TravelPlan
    API-->>FE: 200 OK with TravelPlan
    FE->>User: Displays interactive dashboard, 3D Digital Twin, and map
  ```

### Workflow 2: Conversational Journey Modification with Explicit Confirmation
- **Route 1 (Preview):** `POST /api/companion/chat`
- **Route 2 (Execution):** `POST /api/companion/action/confirm`
- **Frontend Caller:** `TravelCompanionView.tsx`
- **Payload & Response Example:**
  ```json
  // Request to /api/companion/chat
  {
    "message": "Add Panchgani as a stop in our journey",
    "current_plan": { "id": "trip_123", "selected_destination": { "name": "Mahabaleshwar" } }
  }

  // Response with Action Preview
  {
    "reply": "I've prepared the requested modification for your journey: Journey Update: Add Stop...",
    "action_preview": {
      "action_id": "act_90a282",
      "action_type": "add_stop",
      "target_place": "Panchgani",
      "cost_delta_inr": 450,
      "details": [
        "Action: Add Stop",
        "Target Destination: Panchgani",
        "Recalculates transit route and Day 2 timeline",
        "Requires your explicit confirmation before applying."
      ]
    }
  }

  // Execution: POST /api/companion/action/confirm
  {
    "action_id": "act_90a282",
    "current_plan": { "id": "trip_123", "..." : "..." }
  }

  // Confirmation Response
  {
    "success": true,
    "message": "Successfully added Panchgani to your itinerary and updated your route map!",
    "updated_plan": { "itinerary": [...], "budget_breakdown": {...} }
  }
  ```

### Workflow 3: Environmental Change Detection and Replanning
- **Route:** `POST /api/replanning/propose` → `POST /api/replanning/approve`
- **Frontend Caller:** `JourneyCommandCenter.tsx` & `ReplanningModal.tsx`
- **Backend Execution:**
  1. Incoming anomaly event (e.g., rainfall > 50mm, ghat road closure).
  2. `ChangeDetectionAgent` determines severity (Critical/High/Medium) and affected day.
  3. `WeatherMonitoringAgent` or `TransportMonitoringAgent` searches alternative indoor shelters or bypass roads.
  4. `ItineraryReplanningAgent` constructs a `ReplanningProposal` showing side-by-side activity changes.
  5. User reviews in the modal and clicks **"Approve & Update Plan"**.
  6. Backend creates an archive of the previous version (`v1.0`) in `ReplanningHistory` and assigns active state to `v1.1`.
