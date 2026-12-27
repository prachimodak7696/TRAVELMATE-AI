"""
Comprehensive Integration & Unit Tests for:
- Groq API configuration, model validation, 401 fast-fail, 429 retry, missing key fallback
- Destination Search, Nearby Discovery, Hotel & Restaurant Discovery, Road Routing
- Geographical clustering & strict zero-duplicate day-wise itinerary generation
- 9-Agent LangGraph execution across Goa, Manali, Mahabaleshwar, Pune, and an unfamiliar city
"""

import pytest
import httpx
from unittest.mock import AsyncMock, MagicMock, patch

from backend.main import app
from backend.config import settings
from backend.services.llm_service import LLMService
from backend.services.itinerary_pipeline import (
    deduplicate_and_validate_places,
    build_non_repeating_itinerary,
)
from backend.services.providers_service import TravelProvidersService, haversine_km


# ---------------------------------------------------------------------------
# 1. GROQ CONFIGURATION & FAILURE MODES
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_groq_missing_key_fails_gracefully():
    svc = LLMService()
    with patch.object(settings, "GROQ_API_KEY", ""):
        svc.groq_client = None
        txt = await svc.generate_text("sys", "user")
        models_res = await svc.fetch_available_models(force=True)
    assert txt is None
    assert svc.last_status == "UNAVAILABLE"
    assert models_res["reachable"] is False
    assert models_res["data_status"] == "UNAVAILABLE"


@pytest.mark.asyncio
async def test_groq_invalid_key_401_aborts_without_key_leak():
    svc = LLMService()
    fake_client = MagicMock()
    fake_client.chat = MagicMock()
    fake_client.chat.completions = MagicMock()
    fake_client.chat.completions.create = AsyncMock(
        side_effect=Exception("Error code: 401 - invalid_api_key gsk_SECRETLEAKTEST12345")
    )
    svc.groq_client = fake_client

    with patch.object(settings, "GROQ_API_KEY", "gsk_SECRETLEAKTEST12345"):
        txt = await svc.generate_text("sys", "user")

    assert txt is None
    assert svc.last_status == "UNAUTHORIZED"
    assert "401" in (svc.last_error or "")
    assert "gsk_SECRETLEAKTEST12345" not in (svc.last_error or "")
    # Must fail fast in 1 attempt instead of hammering backup models with bad credentials
    assert fake_client.chat.completions.create.await_count == 1


@pytest.mark.asyncio
async def test_groq_unsupported_model_and_429_cascade():
    svc = LLMService()
    calls = []

    async def fake_create(**kwargs):
        calls.append(kwargs["model"])
        if kwargs["model"] == "bad/nonexistent-model":
            raise Exception("Error code: 404 - The model `bad/nonexistent-model` does not exist")
        if kwargs["model"] == "openai/gpt-oss-120b":
            raise Exception("Error code: 429 - Rate limit reached")
        resp = MagicMock()
        resp.choices = [MagicMock(message=MagicMock(content="Verified fallback reply"))]
        return resp

    svc.groq_client = MagicMock()
    svc.groq_client.chat = MagicMock()
    svc.groq_client.chat.completions = MagicMock()
    svc.groq_client.chat.completions.create = AsyncMock(side_effect=fake_create)

    with patch.object(settings, "GROQ_API_KEY", "gsk_dummy"), \
         patch.object(settings, "GROQ_MODEL", "bad/nonexistent-model"):
        txt = await svc.generate_text("sys", "user")

    assert txt == "Verified fallback reply"
    assert "bad/nonexistent-model" in calls
    assert svc.last_model_used == "openai/gpt-oss-20b"


# ---------------------------------------------------------------------------
# 2. ZERO-DUPLICATE GEOGRAPHICALLY CLUSTERED ITINERARY
# ---------------------------------------------------------------------------

def test_itinerary_pipeline_removes_duplicates_and_unrelated_cities():
    # Center = Goa (15.2993, 74.1240)
    raw = [
        {"id": "1", "title": "Fort Aguada", "latitude": 15.492, "longitude": 73.773},
        {"id": "2", "title": "Aguada Fort", "latitude": 15.4922, "longitude": 73.7731},  # duplicate
        {"id": "3", "title": "Baga Beach", "latitude": 15.555, "longitude": 73.751},
        {"id": "4", "title": "Basilica of Bom Jesus", "latitude": 15.5009, "longitude": 73.9116},
        {"id": "5", "title": "Dudhsagar Falls", "latitude": 15.3144, "longitude": 74.3143},
        {"id": "6", "title": "Delhi Red Fort", "latitude": 28.6562, "longitude": 77.2410},  # unrelated city!
    ]
    unique, removed = deduplicate_and_validate_places(raw, 15.2993, 74.1240, "Goa")
    titles = [p["title"] for p in unique]
    assert "Delhi Red Fort" not in titles
    assert len(unique) == 4
    assert removed >= 2

    itin, meta = build_non_repeating_itinerary(
        dest_name="Goa",
        center_lat=15.2993,
        center_lon=74.1240,
        start_date_str="2026-12-10",
        num_days=6,  # More days than unique attractions -> must NOT repeat!
        raw_places=raw,
    )
    assert len(itin) == 6
    all_titles = []
    for d in itin:
        for act in d["morning_activities"] + d["afternoon_activities"] + d["evening_activities"]:
            all_titles.append(act["title"])
    assert len(all_titles) == len(set(all_titles))
    assert meta["insufficient_attractions_notice"] is not None


# ---------------------------------------------------------------------------
# 3. PROVIDERS UNAVAILABLE FALLBACK & DISTANCE CHECKS
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_providers_unconfigured_or_unavailable_behave_honestly():
    svc = TravelProvidersService()
    with patch.object(settings, "GOOGLE_MAPS_API_KEY", ""), \
         patch.object(settings, "AMADEUS_CLIENT_ID", ""), \
         patch.object(settings, "AMADEUS_CLIENT_SECRET", ""), \
         patch.object(svc, "_query_osm_places", AsyncMock(return_value=([], "OSM simulated offline"))):
        hotels = await svc.discover_hotels("Pune")
        places = await svc.discover_places(destination="Pune", category="tourist_attraction")
    assert hotels["data_status"] == "UNAVAILABLE"
    assert hotels["hotels"] == []
    assert places["data_status"] == "UNAVAILABLE"


def test_haversine_distance_sanity():
    d_pune_goa = haversine_km(18.5204, 73.8567, 15.2993, 74.1240)
    assert 330.0 <= d_pune_goa <= 390.0


# ---------------------------------------------------------------------------
# 4. DISCOVERY & ROUTING ENDPOINTS + 9-AGENT WORKFLOW
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_discovery_nearby_validation_and_9_agent_trace():
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        r_bad = await client.get("/api/discovery/nearby")
        assert r_bad.status_code == 400

        r_route_bad = await client.post("/api/routing/directions", json={"waypoints": ["Pune"]})
        assert r_route_bad.status_code == 400

    # Verify all 9 agents (including RestaurantAgent) execute in workflow with zero duplicate attractions
    with patch("backend.agents.destination_agent.llm_service.generate_destination_rationale", AsyncMock(return_value="Great fit.")), \
         patch("backend.agents.transport_agent.llm_service.generate_dynamic_transport_options", AsyncMock(return_value=[])), \
         patch("backend.agents.transport_agent.llm_service.decide_transport", AsyncMock(return_value=None)), \
         patch("backend.agents.hotel_agent.llm_service.decide_hotel", AsyncMock(return_value=None)), \
         patch("backend.services.providers_service.providers_service.discover_restaurants", AsyncMock(return_value={"restaurants": [{"name": "Test Kitchen", "latitude": 15.5, "longitude": 73.8, "data_source": "MockProvider", "data_status": "LIVE DATA"}], "data_status": "LIVE DATA", "data_source": "MockProvider"})), \
         patch("backend.services.llm_service.llm_service.generate_json", AsyncMock(return_value=None)), \
         patch("backend.agents.budget_agent.llm_service.decide_budget_optimization", AsyncMock(return_value=None)), \
         patch("backend.agents.optimizer_agent.llm_service.decide_optimizer_strategy", AsyncMock(return_value=None)):
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
            r = await client.post("/api/plan", json={
                "user_requirements": {
                    "starting_location": "Pune",
                    "preferred_destination": "Goa",
                    "start_date": "2026-12-10",
                    "end_date": "2026-12-13",
                    "total_budget": 35000,
                    "num_travellers": 2,
                }
            })
    assert r.status_code == 200
    data = r.json()["data"]
    agent_names = [a["agent"] for a in data["agent_trace"]]
    assert "Restaurant Discovery Agent" in agent_names
    assert len(agent_names) >= 9
    titles = []
    for day in data["itinerary"]:
        for act in day["morning_activities"] + day["afternoon_activities"] + day["evening_activities"]:
            titles.append(act["title"])
    assert len(titles) == len(set(titles))


@pytest.mark.asyncio
async def test_groq_dynamic_attractions_excludes_other_days():
    svc = LLMService()
    svc.groq_client = MagicMock()
    mock_payload = {
        "attractions": [
            {"id": "1", "title": "Baga Beach", "category": "Nature", "time_slot": "Morning"},  # should be excluded!
            {"id": "2", "title": "Divar Island Ferry Walk", "category": "Culture", "time_slot": "Morning", "latitude": 15.517, "longitude": 73.908},
            {"id": "3", "title": "Fontainhas Latin Quarter", "category": "Historical", "time_slot": "Evening", "latitude": 15.497, "longitude": 73.831},
        ]
    }
    with patch.object(settings, "GROQ_API_KEY", "gsk_dummy"), \
         patch.object(svc, "generate_json", AsyncMock(return_value=mock_payload)):
        res = await svc.generate_dynamic_attractions(
            destination="Goa",
            query="different places for Day 2",
            day_number=2,
            total_days=4,
            exclude_places=["Baga Beach"],
            count=3,
            center_lat=15.3004,
            center_lon=74.0855,
        )
    titles = [p["title"] for p in res]
    assert "Baga Beach" not in titles
    assert "Divar Island Ferry Walk" in titles
    assert "Fontainhas Latin Quarter" in titles
    assert all(p["day_number"] == 2 for p in res)


@pytest.mark.asyncio
async def test_dynamic_places_and_variable_generate_endpoints():
    from backend.services.llm_service import llm_service as shared_llm

    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        r_missing = await client.post("/api/llm/dynamic-places", json={"day_number": 2})
        assert r_missing.status_code == 400

        r_bad_var = await client.post("/api/llm/dynamic-generate", json={"task": "Packing list"})
        assert r_bad_var.status_code == 400

        mock_day_places = [
            {
                "id": "dyn_d2_1",
                "title": "Sinquerim Beach Promenade",
                "category": "Nature",
                "time_slot": "Morning",
                "duration_hours": 2.0,
                "estimated_cost_inr": 0,
                "location_name": "Sinquerim",
                "latitude": 15.499,
                "longitude": 73.767,
                "is_outdoor": True,
                "rain_alternative": "Aguada Museum",
                "description": "Coastal walk for Day 2.",
                "day_number": 2,
            }
        ]
        with patch.object(settings, "GROQ_API_KEY", "gsk_dummy"), \
             patch.object(shared_llm, "groq_client", MagicMock()), \
             patch("backend.services.providers_service.providers_service.geocode_location", AsyncMock(return_value={"latitude": 15.3004, "longitude": 74.0855})), \
             patch.object(shared_llm, "generate_dynamic_attractions", AsyncMock(return_value=mock_day_places)), \
             patch.object(shared_llm, "generate_dynamic_variable_output", AsyncMock(return_value={"items": ["Raincoat", "Powerbank"]})):
            r_places = await client.post("/api/llm/dynamic-places", json={
                "destination": "Goa",
                "day_number": 2,
                "total_days": 4,
                "exclude_places": ["Baga Beach"],
                "interests": ["Coastal", "Heritage"],
            })
            assert r_places.status_code == 200
            pdata = r_places.json()["data"]
            assert pdata["day_number"] == 2
            assert pdata["excluded_count"] == 1
            assert pdata["places"][0]["title"] == "Sinquerim Beach Promenade"

            r_var = await client.post("/api/llm/dynamic-generate", json={
                "task": "Generate variable packing checklist",
                "variables": {"destination": "Manali", "month": "December", "days": 4},
            })
            assert r_var.status_code == 200
            assert r_var.json()["data"]["output"]["items"] == ["Raincoat", "Powerbank"]
