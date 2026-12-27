# TRAVELMATE AI: Technical Architecture Specification

This document details the software architecture, technical stack, inter-service communication protocols, and system component diagrams of **TRAVELMATE AI**.

---

## 1. Verified Technology Stack Table

| Architectural Layer | Technology / Library | Version | Purpose in TRAVELMATE AI | Actual Implementation Usage |
| :--- | :--- | :--- | :--- | :--- |
| **Frontend Framework** | **React** | `19.3.1` | User Interface Component Architecture | Component-based Single Page Application (SPA) with declarative hooks and reactive state. |
| **Frontend Language** | **TypeScript** | `7.0.2` | Static Type Safety & Model Contracts | Strictly typed interfaces for all plans, waypoints, agents, and cards in `frontend/src/types/index.ts`. |
| **Styling & Design** | **Tailwind CSS** | `3.4.17` | Responsive Design & Glassmorphism | Custom CSS utility classes, glassmorphic navigation, soft shadows, and dark mode themes. |
| **Build & Bundler** | **Vite** | `8.3.8` | Ultra-fast HMR & Production Bundling | Compiles TypeScript and JSX modules into optimized ES6 bundles in `< 55s`. |
| **Icons Library** | **Lucide React** | `1.74.0` | Modern Vector UI Icons | Consistent SVG iconography used across navigation, agent pills, and cards. |
| **2D Mapping** | **Leaflet** | `1.9.4` | Interactive 2D Geographic Maps | Renders OpenStreetMap base tiles, route polyline tracks, and custom HTML waypoint markers. |
| **3D Digital Twin** | **Three.js** | `0.187.0` | Real-Time 3D WebGL Visualization | Procedural terrain geometry, 3D waypoint markers, animated Catmull-Rom routes, rain particles. |
| **Backend Framework** | **FastAPI** | `>=0.115.0` | Asynchronous Web API Gateway | High-performance asynchronous REST endpoints, automated CORS, and OpenAPI docs. |
| **Backend Language** | **Python** | `>=3.10` | Core Server-Side Business Logic | Asynchronous co-routines (`async`/`await`), type annotations, and multi-agent execution. |
| **ASGI Web Server** | **Uvicorn** | `>=0.30.0` | Production ASGI Server | Lightning-fast asynchronous HTTP/1.1 request handling with hot-reload support. |
| **Agentic Framework** | **LangGraph** | `>=0.2.0` | Multi-Agent State Machine Orchestration| Compiles state graphs (`StateGraph`), manages node transitions, and controls cyclic replanning loops. |
| **LLM Integrations** | **Google GenAI / OpenAI** | `0.1.1 / 1.40` | Natural Language Prompt Parsing | Supports Gemini 2.0 and GPT-4o; includes zero-downtime deterministic heuristic fallback. |
| **Database (Primary)** | **MongoDB (Motor)** | `>=3.5.0` | Async Document Persistence | Asynchronous document storage for user journeys, reviews, and version histories. |
| **Database (Fallback)**| **Local JSON Repository** | Native Python | Zero-Configuration Storage | Thread-safe atomic file persistence (`backend/data/saved_trips.json`) when MongoDB is absent. |
| **Voice Interface** | **Web Speech API** | Native Browser | Bidirectional Voice Assistant | Native `SpeechRecognition` (STT) and `SpeechSynthesis` (TTS) in Chromium browsers. |

---

## 2. End-to-End System Architecture Diagram

```mermaid
flowchart TD
    User([Traveler / Group Planner]) <--> UI[Frontend SPA: React 19 + Tailwind CSS]

    subgraph Client["Client-Side Presentation Layer"]
        UI --> MapView[2D Leaflet Interactive Map]
        UI --> TwinView[3D Digital Twin Engine: Three.js WebGL]
        UI --> VoiceModule[Web Speech API: Speech-to-Text & SpeechSynthesis]
        UI --> StudioView[Build My Journey Studio]
        UI --> CommandView[Replanning Command Center]
        UI --> CompanionView[Smart Travel Companion]
    end

    VoiceModule <--> REST_API[REST API Gateway: FastAPI + Uvicorn]
    UI <--> REST_API

    subgraph Server["Server-Side Business Logic & Orchestration"]
        REST_API --> Router[API Route Controllers: /trips, /replanning, /companion, /saved-trips]
        
        Router --> LG_Orchestrator[LangGraph Multi-Agent Orchestrator]
        Router --> ReplanService[Dynamic Replanning Engine]
        Router --> CompanionService[Smart Companion Service]
        Router --> JourneyService[Journey Customization Service]
        Router --> DigitalTwinService[Digital Twin Spatial Service]

        subgraph Agents["Specialized Autonomous Agent Mesh"]
            A1[User Preference Agent]
            A2[Destination Agent]
            A3[Transportation Agent]
            A4[Hotel Agent]
            A5[Weather & Safety Agent]
            A6[Budget Estimation Agent]
            A7[Itinerary Agent]
            A8[Optimizer Agent]
            A9[Change Detection & Anomaly Agent]
            A10[Smart Companion Conversational Mesh]
        end

        LG_Orchestrator --> Agents
        ReplanService --> Agents
        CompanionService --> Agents

        Agents <--> LLM_Layer[LLM Service: Google Gemini 2.0 / OpenAI / Heuristic Engine]
    end

    subgraph Data["Data & Persistence Layer"]
        Router --> DB_Manager[Database Manager: db_manager]
        DB_Manager --> Mongo[(MongoDB Cluster: travelmate_ai)]
        DB_Manager --> LocalJSON[(Persistent Local File: saved_trips.json)]
        
        Agents --> GeoData[Curated Travel & POI Database: travel_data.py]
    end
```

---

## 3. End-to-End Information Flow (Request to Visualization)

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Browser as React SPA (Frontend)
    participant API as FastAPI Backend (/api/plan)
    participant LG as LangGraph Workflow
    participant Mesh as Planning Agents (8 Nodes)
    participant DT as Digital Twin Service
    participant DB as TripRepository (Mongo/JSON)
    participant ThreeJS as WebGL View (Three.js)

    User->>Browser: Enters Prompt ("3-day trip to Mahabaleshwar, ₹25k budget")
    Browser->>API: POST /api/plan {raw_prompt: "..."}
    API->>LG: execute_full_planning()
    
    rect rgb(240, 248, 255)
        note over LG, Mesh: Multi-Agent Execution Pipeline
        LG->>Mesh: UserPreferenceAgent parses dates, budget, travelers
        Mesh->>Mesh: DestinationAgent matches Mahabaleshwar (95% score)
        Mesh->>Mesh: TransportAgent evaluates Cab vs Bus vs Train fares
        Mesh->>Mesh: HotelAgent selects stay matching ₹4k/night ceiling
        Mesh->>Mesh: WeatherAgent checks rain advisories
        Mesh->>Mesh: BudgetAgent calculates ₹20,500 total, ₹4,500 surplus
        Mesh->>Mesh: ItineraryAgent schedules 3-day morning/afternoon/evening slots
        Mesh->>Mesh: OptimizerAgent audits conflicts & generates explainability notes
    end

    Mesh-->>LG: Compiled TravelPlanState
    LG->>DT: get_digital_twin_for_destination("Mahabaleshwar")
    DT-->>LG: Injects 9 3D Waypoints & 3 Daily Route Curves
    LG->>DB: save_trip(plan)
    DB-->>LG: Confirmed Persistence
    LG-->>API: Returns completed TravelPlan JSON
    API-->>Browser: 200 OK Response
    
    Browser->>ThreeJS: Renders Sahyadri 3D Terrain + Landmark Markers
    Browser->>User: Displays interactive itinerary, budget breakdown & 3D explorer
```
