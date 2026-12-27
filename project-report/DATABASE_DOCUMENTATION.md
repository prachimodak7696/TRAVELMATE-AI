# TRAVELMATE AI: Database Architecture & Data Model Documentation

This document describes the database design, data persistence strategies, document schemas, and entity relationships implemented in **TRAVELMATE AI**.

---

## 1. Dual-Mode Storage Architecture

To provide high-performance database querying in production while maintaining a zero-configuration developer experience, TRAVELMATE AI implements an **Asynchronous Dual-Mode Storage Pattern**:

```mermaid
flowchart TD
    App[FastAPI Application Lifecycle] --> Connect[DatabaseManager.connect()]
    Connect --> TryMongo{Attempt MongoDB Connection<br/>mongodb://localhost:27017}
    
    TryMongo -- Success (ping < 1500ms) --> ModeMongo[Mode: 'mongodb'<br/>Motor AsyncIOMotorClient]
    ModeMongo --> MongoColl[(MongoDB Collection: 'trips')]
    
    TryMongo -- Timeout or ConnectionRefused --> ModeJSON[Mode: 'local_json'<br/>Graceful Auto-Fallback]
    ModeJSON --> LocalFile[(Persistent Storage: backend/data/saved_trips.json)]
    
    Repo[TripRepository Operations<br/>save, get, list, delete, duplicate] --> ReadWrite{Check db_manager.is_connected}
    ReadWrite -- True --> MongoColl
    ReadWrite -- False --> LocalFile
```

### Key Storage Characteristics
- **Primary Engine:** MongoDB (via Motor `AsyncIOMotorClient` for asynchronous, non-blocking I/O).
- **Fallback Engine:** Persistent local JSON storage located at `backend/data/saved_trips.json` with thread-safe atomic file operations.
- **Failover Behavior:** When the backend boots, `DatabaseManager` pings MongoDB with a strict 1.5-second server selection timeout (`serverSelectionTimeoutMS=1500`). If a MongoDB daemon is not running on port 27017, the application automatically switches to `local_json` mode with zero downtime or crashed requests.
- **CRUD Abstraction:** `TripRepository` (`backend/database/repository.py`) provides unified static and class methods: `save_trip`, `get_trip`, `list_trips`, `delete_trip`, and `duplicate_trip`.

---

## 2. Entity Relationship Model (ER Diagram)

```mermaid
erDiagram
    TRAVEL_PLAN ||--|| USER_REQUIREMENTS : specifies
    TRAVEL_PLAN ||--|| DESTINATION : features
    TRAVEL_PLAN ||--|{ TRANSPORT_OPTION : evaluates
    TRAVEL_PLAN ||--|| SELECTED_TRANSPORT : books
    TRAVEL_PLAN ||--|{ HOTEL_OPTION : evaluates
    TRAVEL_PLAN ||--|| SELECTED_HOTEL : books
    TRAVEL_PLAN ||--|{ DAY_ITINERARY : schedules
    DAY_ITINERARY ||--|{ ACTIVITY_ITEM : contains
    TRAVEL_PLAN ||--|| BUDGET_BREAKDOWN : itemizes
    TRAVEL_PLAN ||--|| DIGITAL_TWIN_DATA : visualizes
    DIGITAL_TWIN_DATA ||--|{ DIGITAL_TWIN_WAYPOINT : positions
    DIGITAL_TWIN_DATA ||--|{ DIGITAL_TWIN_ROUTE : traces
    TRAVEL_PLAN ||--|| EXPENSE_SPLIT_DATA : tracks
    EXPENSE_SPLIT_DATA ||--|{ EXPENSE_ITEM : logs
    EXPENSE_SPLIT_DATA ||--|{ SETTLEMENT_INSTRUCTION : resolves
    TRAVEL_PLAN ||--|| SAFETY_DATA : advises

    TRAVEL_PLAN {
        string id PK
        string title
        datetime created_at
        boolean is_saved
    }

    USER_REQUIREMENTS {
        string starting_location
        string preferred_destination
        string start_date
        string end_date
        int total_budget
        int num_travellers
        string travel_type
        string preferred_transport
        string accommodation_preference
        string[] interests
    }

    DESTINATION {
        string id PK
        string name
        string location
        string state_or_country
        float latitude
        float longitude
        int estimated_cost_inr
        string best_time_to_visit
        int recommended_duration_days
        string[] key_highlights
    }

    DAY_ITINERARY {
        int day_number
        string date
        string theme
        float day_total_cost_inr
        string weather_summary
    }

    ACTIVITY_ITEM {
        string id PK
        string title
        string time_slot
        float estimated_cost_inr
        float duration_hours
        string location_name
        float latitude
        float longitude
        boolean is_outdoor
        string rain_alternative
    }

    BUDGET_BREAKDOWN {
        float transportation_cost_inr
        float accommodation_cost_inr
        float food_cost_inr
        float activities_cost_inr
        float other_expenses_inr
        float total_estimated_budget_inr
        float user_budget_inr
        float remaining_budget_inr
        boolean within_budget
    }

    DIGITAL_TWIN_WAYPOINT {
        string id PK
        string name
        float x
        float y
        float z
        float latitude
        float longitude
        float elevation_m
        string landmark_type
    }
```

---

## 3. Schema & Collection Definitions

### Collection: `trips` (MongoDB) / `saved_trips.json` (Local)
Stores the complete state representation of generated and user-curated travel journeys.

#### Core Document Schema Fields:
```typescript
{
  "_id"?: ObjectId,                   // MongoDB internal primary key
  "id": string,                       // System unique ID (e.g. "trip_1b93f7c4e2")
  "title": string,                    // Human-readable title ("Mahabaleshwar Exploration Journey")
  "created_at": string,               // ISO-8601 UTC timestamp
  "is_saved": boolean,                // Saved indicator flag
  "user_requirements": {
    "starting_location": string,      // "Pune"
    "preferred_destination"?: string, // "Mahabaleshwar"
    "start_date": string,             // "2026-11-20"
    "end_date": string,               // "2026-11-23"
    "total_budget": number,           // 25000
    "num_travellers": number,         // 2
    "travel_type": string,            // "Leisure & Scenic"
    "preferred_transport": string,    // "Car"
    "interests": string[],            // ["Mountains", "Waterfalls", "Photography"]
    "accommodation_preference": string// "Resort"
  },
  "selected_destination": {
    "id": string,
    "name": string,
    "latitude": number,               // 17.9237
    "longitude": number,              // 73.6586
    "image_url": string
  },
  "selected_hotel": {
    "id": string,
    "name": string,
    "tier": string,
    "price_per_night_inr": number,
    "rating": number,
    "amenities": string[]
  },
  "selected_transport": {
    "mode": string,                   // "Car", "Bus", "Train"
    "estimated_cost_inr": number,
    "duration_hours": number
  },
  "itinerary": [
    {
      "day_number": number,
      "date": string,
      "theme": string,
      "morning_activities": ActivityItem[],
      "afternoon_activities": ActivityItem[],
      "evening_activities": ActivityItem[],
      "day_total_cost_inr": number,
      "weather_summary": string
    }
  ],
  "budget_breakdown": {
    "transportation_cost_inr": number,
    "accommodation_cost_inr": number,
    "food_cost_inr": number,
    "activities_cost_inr": number,
    "other_expenses_inr": number,
    "total_estimated_budget_inr": number,
    "user_budget_inr": number,
    "remaining_budget_inr": number,
    "within_budget": boolean
  },
  "agent_trace": [
    {
      "agent": string,
      "status": string,
      "execution_time_ms": number,
      "summary": string
    }
  ],
  "digital_twin_data": {
    "destination_name": string,
    "waypoints": DigitalTwinWaypoint[],
    "daily_routes": DigitalTwinRoute[],
    "elevation_range_m": [number, number]
  }
}
```

---

## 4. In-Memory State Stores

In addition to persistent storage, the backend maintains two real-time state repositories in memory:

### 1. `PENDING_ACTIONS` (`backend/services/companion_service.py`)
- **Purpose:** Temporarily holds proposed natural-language modifications generated by the Smart Travel Companion.
- **Key:** `action_id` (e.g., `"act_90a282"`).
- **Value:** Proposed modification type (`add_stop`, `change_hotel`, `weather_replan`), target coordinates, and cost delta.
- **Lifecycle:** Created during chat processing; deleted or applied when the user taps **Confirm & Apply** (`POST /api/companion/action/confirm`) or **Cancel** (`POST /api/companion/action/cancel`).

### 2. `ReplanningStateStore` (`backend/services/replanning_service.py`)
- **Purpose:** Manages the continuous monitoring loop, live anomaly notifications, active proposals, and version restoration history.
- **Structures:**
  - `monitoring_status`: Active state, check intervals, and monitored channels.
  - `active_notifications`: List of unread anomaly alerts.
  - `pending_proposals`: Dictionary of generated proposals awaiting user approval.
  - `history`: List of archived travel plan versions (`v1.0`, `v1.1`) with snapshot payloads and approval timestamps for one-click rollback.
