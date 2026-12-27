# TRAVELMATE AI: Multi-Agent Architecture & Agent Workflow Specification

This document details the multi-agent design, state orchestration, coordination mechanics, and individual agent responsibilities implemented in **TRAVELMATE AI**.

---

## 1. What Makes Agentic AI Fundamentally Different from a Normal Chatbot?

| Evaluation Dimension | Standard AI Travel Chatbot (e.g., ChatGPT / Single Prompt) | TRAVELMATE AI Multi-Agent Architecture |
| :--- | :--- | :--- |
| **System Model** | Single monolithic LLM prompt attempting to generate hotel, transport, weather, and budget in one pass. | Mesh of **specialized, decoupled AI agents**, each with dedicated responsibilities, tools, and validation rules. |
| **Execution Control** | Linear text stream; cannot enforce strict mathematical constraints or budget ceilings. | Orchestrated **LangGraph state machine** with conditional routing, state validation, and strict arithmetic budget models. |
| **State Management** | Ephemeral context window. Forgets details on long conversations; cannot reliably update specific itinerary slots. | Strongly typed **`TravelPlanState`** persisted in memory, MongoDB, and local JSON repositories with version history. |
| **Adaptability & Replanning**| Generates a static text itinerary once. If real-world conditions change, requires regenerating everything from scratch. | **Continuous environmental monitoring** with selective multi-agent replanning that mutates only affected days. |
| **Safety & Confirmation**| May hallucinate non-existent hotels, incorrect train timings, or alter plans silently. | **Human-in-the-Loop:** Requires explicit user confirmation via **Action Preview Cards** before applying mutations. |
| **Spatial Awareness** | Plain text output with zero spatial awareness of altitude, drop-offs, or route gradients. | Deeply integrated **3D WebGL Digital Twin** and 2D Leaflet mapping synchronized with active itinerary slots. |

---

## 2. Global Multi-Agent Planning Workflow (LangGraph)

TRAVELMATE AI utilizes **LangGraph** (`langgraph.graph.StateGraph`) to manage state transitions across planning agents:

```mermaid
flowchart TD
    Start([User Request / Natural Language Prompt]) --> PrefNode[1. User Preference Agent]
    
    PrefNode --> DestNode[2. Destination Recommendation Agent]
    
    DestNode --> TransNode[3. Transportation Agent]
    TransNode --> HotelNode[4. Hotel Recommendation Agent]
    HotelNode --> WeatherNode[5. Weather & Safety Agent]
    WeatherNode --> BudgetNode[6. Budget Estimation Agent]
    
    BudgetNode --> ItinNode[7. Itinerary Planning Agent]
    ItinNode --> OptimNode[8. Travel Plan Optimizer Agent]
    
    OptimNode --> Validate{Optimizer Validation<br/>Budget & Time Feasibility}
    Validate -- Conflicts Found --> Refine[Selective Constraint Adjustment]
    Refine --> ItinNode
    Validate -- Feasible (100% Adherence) --> End([Compiled TravelPlan State])

    subgraph State["Shared State: TravelPlanState"]
        direction TB
        raw_prompt
        user_requirements
        selected_destination
        transportation_options
        hotel_options
        weather_forecasts
        budget_breakdown
        itinerary
        agent_trace
    end

    PrefNode -.-> State
    DestNode -.-> State
    TransNode -.-> State
    HotelNode -.-> State
    WeatherNode -.-> State
    BudgetNode -.-> State
    ItinNode -.-> State
    OptimNode -.-> State
```

---

## 3. Detailed Specifications of the 8 Core Planning Agents

### 1. User Preference Agent
- **Source Code:** `backend/agents/user_preference_agent.py`
- **Main Responsibility:** Converts unstructured conversational user prompts into normalized `UserRequirements`.
- **Inputs:** `raw_prompt` string (e.g., *"3-day road trip from Pune to Mahabaleshwar with ₹25k budget for 2 pax"*).
- **Processing Logic:** Runs regex entity extractors and LLM prompt parsers to identify starting location, destination, budget, dates, group size, and travel style.
- **Outputs:** Normalized `UserRequirements` object appended to state.
- **Trace Output:** `{"agent": "User Preference Agent", "status": "completed", "execution_time_ms": 18}`

### 2. Destination Recommendation Agent
- **Source Code:** `backend/agents/destination_agent.py`
- **Main Responsibility:** Matches user preferences against destination candidates.
- **Inputs:** `user_requirements`, `interests`, `budget`.
- **Processing Logic:** Evaluates match percentage based on tag similarity, geographical proximity to starting location, and cost compatibility using `DESTINATIONS_DATA`.
- **Outputs:** Scored `destination_candidates` list and selected `selected_destination`.

### 3. Transportation Agent
- **Source Code:** `backend/agents/transport_agent.py`
- **Main Responsibility:** Evaluates multi-modal transportation options between starting location and destination.
- **Inputs:** `starting_location`, `selected_destination`, `preferred_transport`, `num_travellers`.
- **Processing Logic:** Generates transit options (Private Cab, State Bus, Express Train, Self-Drive) with realistic departure/arrival times, travel durations, and estimated fares.
- **Outputs:** `transportation_options` list and `selected_transport`.

### 4. Hotel Recommendation Agent
- **Source Code:** `backend/agents/hotel_agent.py`
- **Main Responsibility:** Curates accommodations matched to traveler preferences and budget ceilings.
- **Inputs:** `selected_destination`, `total_budget`, `accommodation_preference`, `num_travellers`.
- **Processing Logic:** Filters hotels by tier (Luxury Resort, Mid-range Hotel, Backpacker Hostel, Heritage Homestay), user ratings (≥ 4.0), and proximity to prime attractions.
- **Outputs:** `hotel_options` list and `selected_hotel`.

### 5. Weather & Safety Agent
- **Source Code:** `backend/agents/weather_agent.py`
- **Main Responsibility:** Evaluates meteorological conditions and generates contingency plans for adverse weather.
- **Inputs:** `selected_destination`, `start_date`, `end_date`.
- **Processing Logic:** Evaluates precipitation risk and wind conditions. If rain exceeds safety thresholds, flags exposed viewpoints (e.g., Arthur's Seat) and injects weather-shielded indoor cultural alternatives.
- **Outputs:** `weather_forecasts` with disruption risk score and indoor recommendation list.

### 6. Budget Estimation Agent
- **Source Code:** `backend/agents/budget_agent.py`
- **Main Responsibility:** Computes itemized expenditures and enforces user budget compliance.
- **Inputs:** `selected_transport`, `selected_hotel`, `num_travellers`, `itinerary_days`, `total_budget`.
- **Processing Logic:**
  $$\text{Total Cost} = \text{Transport} + \text{Accommodation} + \text{Food} + \text{Activities} + \text{Buffer}$$
  $$\text{Surplus} = \text{User Budget} - \text{Total Cost}$$
- **Outputs:** Structured `budget_breakdown` with surplus/deficit and per-person cost breakdown.

### 7. Itinerary Planning Agent
- **Source Code:** `backend/agents/itinerary_agent.py`
- **Main Responsibility:** Synthesizes attractions into a cohesive, chronologically sequenced daily schedule.
- **Inputs:** `selected_destination`, `weather_forecasts`, `selected_hotel`, `num_travellers`.
- **Processing Logic:** Allocates activities into Morning (08:30–12:00), Afternoon (13:30–16:30), and Evening (17:00–19:30) slots. Balances outdoor sightseeing with meal stops and rest intervals.
- **Outputs:** Day-wise `itinerary` array.

### 8. Travel Plan Optimizer Agent
- **Source Code:** `backend/agents/optimizer_agent.py`
- **Main Responsibility:** Final quality audit across temporal sequencing, budget ceilings, and route feasibility.
- **Inputs:** Full compiled state.
- **Processing Logic:** Detects schedule overlaps, ensures meal breaks are scheduled, verifies budget adherence, and generates explainable reasoning notes.
- **Outputs:** `optimizer_verdict` with resolved conflicts, cost savings, and explainable audit notes.

---

## 4. Dynamic Replanning Multi-Agent Mesh

When environmental anomalies occur during an active trip, the **Replanning Agent Mesh** (`backend/agents/replanning_agents.py`) collaborates in real time:

```mermaid
sequenceDiagram
    autonumber
    actor Sensor as Anomaly Signal (IMD Rain Alert / Highway Landslide)
    participant CD as Change Detection Agent
    participant WM as Weather / Transport Monitoring Agent
    participant IR as Itinerary Replanning Agent
    participant BR as Budget Replanning Agent
    participant VA as Validation Agent
    actor User as Traveler (Approval UI)

    Sensor->>CD: Environmental Signal Ingested
    CD->>CD: Classifies Priority (Critical/High) & Affected Days
    CD->>WM: Dispatches Impact Scope
    WM->>WM: Finds Sheltered Indoor Places / Road Bypasses
    WM->>IR: Hands off Safe Alternatives
    IR->>BR: Requests Cost Delta Calculation
    BR->>VA: Hands off Proposed Mutation
    VA->>VA: Validates Feasibility & Time Windows
    VA->>User: Displays Action Preview Proposal (Cost: +₹450, Impact: Safe Indoors)
    User->>IR: User Clicks "Confirm & Apply"
    IR->>IR: Applies Changes, Archives Version (v1.0), Updates Map & Digital Twin
```

---

## 5. Smart Travel Companion Multi-Agent Mesh

In the **Travel Companion** (`backend/services/companion_service.py`), ten lightweight agents collaborate synchronously across every user turn:

```mermaid
flowchart LR
    Msg[User Voice/Text Message] --> Intent[Intent Understanding Agent]
    Context[Active Trip Plan] --> TripCtx[Trip Context Agent]
    
    Intent & TripCtx --> Router{Intent Routing}
    
    Router -- Food Query --> RestAgent[Restaurant Discovery Agent]
    Router -- Stay Query --> AccomAgent[Accommodation Agent]
    Router -- Route / EV / Fuel --> TransAgent[Transport Agent]
    Router -- Emergency / Hospital --> SafetyAgent[Weather & Safety Agent]
    Router -- Budget Info --> BudgAgent[Budget Agent]
    Router -- Modify Journey --> ItinMod[Itinerary Modification Agent]
    
    ItinMod --> ActionCard[Action Preview Generator]
    RestAgent & AccomAgent & TransAgent & SafetyAgent & BudgAgent --> Cards[Structured Card Generator]
    
    ActionCard & Cards --> RespGen[Response Generation Agent]
    RespGen --> AudioText[TTS Voice Output + Chat Bubble]
```
