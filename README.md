# TRAVELMATE AI

> **Explore More. Plan Less. Let AI Guide Your Journey.**

TRAVELMATE AI is an Agentic AI-powered smart travel planning, discovery, dynamic replanning, and 3D Digital Twin platform built with **React 19 + TypeScript + Vite**, **FastAPI + LangGraph**, and **Groq Cloud LLM inference**.

---

## Core Architecture & Features

### 1. Multi-Agent LangGraph Orchestration (9 Planning Agents)
The core travel-planning graph (`backend/orchestration/workflow.py`) coordinates 9 specialized agents over `TravelPlanState`:
1. **User Preference Agent** (`user_preference_agent.py`): Extracts destinations, dates, group size, budget, and interests from structured forms or natural language.
2. **Destination Recommendation Agent** (`destination_agent.py`): Evaluates destinations and geocodes locations dynamically.
3. **Transportation Agent** (`transport_agent.py`): Estimates inter-city travel modes and fares.
4. **Hotel Recommendation Agent** (`hotel_agent.py`): Matches budget tiers (`Budget`, `Mid-range`, `Luxury`) and computes group room allocations.
5. **Restaurant Discovery Agent** (`restaurant_agent.py`): Discovers dining stops via live OpenStreetMap/Google Places with dietary support and regional fallback.
6. **Weather & Safety Agent** (`weather_agent.py`): Provides live OpenWeatherMap alerts when configured or labeled Groq seasonal estimates.
7. **Budget Estimation Agent** (`budget_agent.py`): Reconciles transport, accommodation, food, activities, and buffer against target budget.
8. **Itinerary Planning Agent** (`itinerary_agent.py`): Runs `build_non_repeating_itinerary()` (`itinerary_pipeline.py`) for geo-validated, deduplicated, proximity-clustered day-wise plans plus day-specific Groq AI attraction generation (`POST /api/llm/dynamic-places`).
9. **Travel Plan Optimizer Agent** (`optimizer_agent.py`): Enforces budget alignment and records full execution traces.

### 2. Dynamic Replanning Engine (8 Specialized Agents)
Live trip adaptation (`backend/agents/replanning_agents.py`, `backend/services/replanning_service.py`) handles simulated/disruption events (`weather`, `attraction`, `transport`, `budget`) with human-in-the-loop approval and **instant 3D Digital Twin marker synchronization**.

### 3. Discovery, Routing & Interactive Digital Twin
- **Destination Search, Nearby Venues, Hotels & Restaurants (`/api/discovery/*`):** Connects to Google Places & Amadeus GDS when API keys are configured, and falls back to live OpenStreetMap Nominatim + OSRM driving routes (`/api/routing/directions`) with transparent provenance tags (`LIVE DATA`, `ESTIMATED DATA`, `SIMULATED DATA`, `UNAVAILABLE`).
- **Build My Own Journey Studio:** Custom multi-stop builder with interactive Leaflet maps, OSRM road distances, and direct 3D Digital Twin launch (`/api/journey/create-custom`).
- **3D Digital Twin Explorer:** Three.js WebGL terrain & route visualization with synchronized itinerary markers.
- **Smart Travel Companion, Group Expense Splitter & 24x7 Safety Radar:** Context-aware Q&A, Web Speech voice controls, Splitwise debt settlement, and emergency resources.
- **Authentication & Persistence:** PBKDF2-HMAC-SHA256 salted password hashing and HMAC-SHA256 Bearer tokens (`auth_service.py`), persisted to **MongoDB** (Atlas in production) with local JSON fallback (`backend/data/`) during offline development.

---

## Technology Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS, Leaflet, Three.js, Framer Motion, Lucide React
- **Backend:** Python 3.10+ (3.12 / 3.14), FastAPI, Uvicorn, Pydantic v2, `httpx`, LangGraph, LangChain
- **LLM Engine:** Groq API (`https://api.groq.com/openai/v1`) via `openai` `AsyncOpenAI` (`openai/gpt-oss-120b`, `openai/gpt-oss-20b`, `qwen/qwen3.8-27b`)
- **Geospatial & External APIs:** OpenStreetMap Nominatim & OSRM Routing (keyless); optional Google Maps/Places, Amadeus Hotel GDS, OpenWeatherMap
- **Database:** MongoDB (`motor` + `pymongo`) with persistent local JSON fallback
- **Hosting Targets:** Render (FastAPI backend) + Vercel (Vite React frontend)

---

## Local Development Setup

### 1. Configure Environment Variables
```bash
# Root backend config
cp .env.example .env

# Frontend Vite config
cp frontend/.env.example frontend/.env
```
Add your `GROQ_API_KEY` inside `.env` (never commit `.env` files).

### 2. Start the Backend Server
```bash
pip install -r backend/requirements.txt
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
```
- API Docs: `http://127.0.0.1:8000/docs`
- Health Check: `http://127.0.0.1:8000/api/health`

### 3. Start the Frontend Dev Server
```bash
cd frontend
npm install
npm run dev -- --host 127.0.0.1
```
- Web App: `http://127.0.0.1:5173/`

---

## Running Tests & Checks

```bash
# Backend unit, regression, API, and provider tests
pytest -v tests/test_agents_unit.py tests/test_api_endpoints.py tests/test_bug_reproducers.py tests/test_regression.py tests/test_providers_and_itinerary.py

# Frontend TypeScript, lint, and production build checks
cd frontend
npx tsc --noEmit
npm run lint
npm run build
```

---

## Deployment Documentation

- [GITHUB_SETUP.md](GITHUB_SETUP.md) — Safe Git initialization & secret verification before pushing to GitHub
- [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) — Step-by-step Render (Backend) & Vercel (Frontend) setup
- [PRODUCTION_ENVIRONMENT.md](PRODUCTION_ENVIRONMENT.md) — All production environment variables & secret generation
- [DEPLOYMENT_CHECKLIST.md](DEPLOYMENT_CHECKLIST.md) — Pre-push, pre-deploy, and live smoke-test checklist
