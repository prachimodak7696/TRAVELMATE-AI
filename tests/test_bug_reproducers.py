"""
Bug Reproducer Tests (Initial QA Audit - DO NOT expect all to pass before bug fixes).
These tests explicitly exercise discovered defects in the current codebase.
"""
import pytest
import httpx
from backend.main import app


@pytest.mark.asyncio
async def test_bug_assistant_chat_without_current_plan_raises_500():
    """BUG-01: /api/assistant/chat crashes with AttributeError when current_plan is omitted."""
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        r = await client.post("/api/assistant/chat", json={"message": "Hello"})
    assert r.status_code == 200, f"Expected 200, got {r.status_code}: {r.text}"


@pytest.mark.asyncio
async def test_bug_create_custom_journey_unknown_destination_raises_500():
    """BUG-02: /api/journey/create-custom crashes with AttributeError for cities not in DESTINATIONS_DATA (e.g., Agra)."""
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        r = await client.post("/api/journey/create-custom", json={
            "destination_name": "Agra",
            "starting_location": "Delhi",
            "start_date": "2026-12-10",
            "end_date": "2026-12-12",
            "num_travellers": 2,
            "total_budget": 15000,
        })
    assert r.status_code == 200, f"Expected 200, got {r.status_code}: {r.text}"


@pytest.mark.asyncio
async def test_bug_journey_facilities_unknown_destination_raises_500():
    """BUG-03: /api/journey/facilities crashes with AttributeError when destination is unknown (e.g., Agra)."""
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        r = await client.get("/api/journey/facilities?destination=Agra")
    assert r.status_code == 200, f"Expected 200, got {r.status_code}: {r.text}"


@pytest.mark.asyncio
async def test_bug_replanning_budget_key_mismatch(sample_plan):
    """BUG-04: DynamicReplanningService reads 'total_estimated_cost_inr' instead of 'total_estimated_budget_inr'."""
    from backend.services.replanning_service import DynamicReplanningService
    prop = await DynamicReplanningService.create_replanning_proposal(
        {"category": "budget", "title": "Trim budget", "target_budget": 20000, "affected_day": 1},
        sample_plan,
    )
    orig_total = sample_plan["budget_breakdown"]["total_estimated_budget_inr"]  # 26145
    new_total = prop["full_proposed_plan"]["budget_breakdown"].get("total_estimated_budget_inr")
    # Expect total_estimated_budget_inr to reflect the budget delta instead of remaining stale at 26145
    assert new_total != orig_total, "Budget key mismatch: total_estimated_budget_inr was never updated!"


@pytest.mark.asyncio
async def test_bug_companion_confirm_action_unknown_id_returns_404(sample_plan):
    """BUG-05: /api/companion/action/confirm silently falls back to 'Panchgani' on unknown action_id."""
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        r = await client.post("/api/companion/action/confirm", json={
            "action_id": "NON_EXISTENT_ACTION_999",
            "current_plan": sample_plan,
        })
    assert r.status_code == 404, f"Expected 404 for unknown action_id, got {r.status_code}: {r.json()}"


@pytest.mark.asyncio
async def test_bug_companion_change_hotel_unknown_city_crashes(sample_plan):
    """BUG-06: confirm_action('change_hotel') crashes with ValueError: min() on empty list for uncatalogued city."""
    from backend.services.companion_service import SmartCompanionService, PENDING_ACTIONS
    plan_agra = dict(sample_plan)
    plan_agra["selected_destination"] = {**sample_plan["selected_destination"], "id": "agra", "name": "Agra"}
    PENDING_ACTIONS["test_act_agra"] = {"mod_type": "change_hotel", "target_place": "Agra", "entities": {}}
    res = await SmartCompanionService.confirm_action("test_act_agra", plan_agra)
    assert res["success"] is True


@pytest.mark.asyncio
async def test_bug_hotel_agent_4_friends_1_room():
    """BUG-07: HotelAgent calculates 1 room for 4 friends (4 // 3 + (1 if 4 % 3 > 1 else 0) == 1)."""
    from unittest.mock import AsyncMock, patch
    from backend.agents.hotel_agent import HotelAgent
    with patch("backend.agents.hotel_agent.llm_service.decide_hotel", AsyncMock(return_value=None)):
        res = await HotelAgent.run({
            "user_requirements": {
                "num_travellers": 4,
                "travel_type": "Friends",
                "total_budget": 20000,
                "accommodation_preference": "Budget",
                "start_date": "2026-12-01",
                "end_date": "2026-12-04",
            },
            "selected_destination": {"id": "goa", "name": "Goa"},
        })
    assert res["selected_hotel"]["rooms_count"] >= 2, f"4 friends got only {res['selected_hotel']['rooms_count']} room!"


def test_bug_companion_destination_regex_captures_phrase():
    """BUG-08: Companion regex captures 'My Hotel In Jaipur' instead of 'Jaipur'."""
    from backend.services.companion_service import SmartCompanionService
    ctx = SmartCompanionService._extract_trip_context(None)
    _, entities = SmartCompanionService._classify_intent("find veg restaurants near my hotel in jaipur", ctx)
    assert entities.get("destination") == "Jaipur", f"Captured '{entities.get('destination')}' instead of 'Jaipur'"


def test_bug_companion_intent_classification_modify_and_transport():
    """BUG-13: Companion classifies itinerary edit and cheaper transport queries into correct intents."""
    from backend.services.companion_service import SmartCompanionService
    ctx = SmartCompanionService._extract_trip_context(None)
    intent_mod, _ = SmartCompanionService._classify_intent("Change tomorrow's itinerary", ctx)
    intent_tr, _ = SmartCompanionService._classify_intent("Suggest cheaper transportation", ctx)
    assert intent_mod == "modify_itinerary"
    assert intent_tr == "find_transport"


@pytest.mark.asyncio
async def test_bug_selective_replanning_preserves_agent_trace(sample_plan):
    """BUG-09: Selective replanning must preserve prior agent_trace entries plus new trace."""
    from unittest.mock import AsyncMock, patch
    from backend.orchestration.workflow import execute_selective_replanning
    with patch("backend.agents.budget_agent.llm_service.decide_budget_optimization", AsyncMock(return_value=None)), \
         patch("backend.agents.optimizer_agent.llm_service.decide_optimizer_strategy", AsyncMock(return_value=None)), \
         patch("backend.agents.hotel_agent.llm_service.decide_hotel", AsyncMock(return_value=None)):
        updated = await execute_selective_replanning(sample_plan, "budget", {"total_budget": 18000})
    assert len(updated.get("agent_trace", [])) > 0
    assert updated["digital_twin_data"]["destination_name"].startswith("Goa")


@pytest.mark.asyncio
async def test_bug_optimizer_budget_exceeded_verdict_accuracy(sample_plan):
    """BUG-14: Optimizer status must report 'Budget Exceeded' when estimated cost exceeds budget."""
    import copy
    from unittest.mock import AsyncMock, patch
    from backend.agents.optimizer_agent import TravelPlanOptimizerAgent
    state = copy.deepcopy(sample_plan)
    state["user_requirements"]["total_budget"] = 1000
    state["budget_breakdown"]["user_budget_inr"] = 1000
    state["budget_breakdown"]["total_estimated_budget_inr"] = 25000
    with patch("backend.agents.optimizer_agent.llm_service.decide_optimizer_strategy", AsyncMock(return_value=None)):
        res = await TravelPlanOptimizerAgent.run(state)
    assert "Exceed" in res["optimizer_verdict"]["status"] or "Tight" in res["optimizer_verdict"]["status"]
    assert res["optimizer_verdict"]["status"] != "Within Budget"


def test_bug_llm_service_no_blocking_sdk_retries():
    """BUG-10: LLMService configures max_retries=0 and bounded timeout so 429 fails fast instead of hanging 60s+."""
    from backend.services.llm_service import llm_service
    if llm_service.groq_client is not None:
        assert llm_service.groq_client.max_retries == 0
        assert float(llm_service.groq_client.timeout) <= 20.0
    assert llm_service.is_active is True or llm_service.groq_client is None


def test_bug_digital_twin_synchronizes_itinerary(sample_plan):
    """BUG-15: DigitalTwinService synchronizes dynamic waypoints & daily routes from modified itinerary."""
    from backend.services.digital_twin_service import digital_twin_service
    dt = digital_twin_service.get_digital_twin_for_destination(
        "Goa", "Sunny", itinerary=sample_plan["itinerary"]
    )
    wp_names = [w.name for w in dt.waypoints]
    assert "Fort Aguada Visit" in wp_names
    assert "Candolim Beach Walk" in wp_names
    assert len(dt.daily_routes) == len(sample_plan["itinerary"])


@pytest.mark.asyncio
async def test_replanning_approve_synchronizes_digital_twin(sample_plan):
    """FIX 1: Approving a weather replanning proposal must rebuild digital_twin_data to match the updated itinerary."""
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        r_sim = await client.post("/api/replanning/simulate-event", json={
            "event_type": "weather",
            "current_plan": sample_plan,
        })
        assert r_sim.status_code == 200
        prop = r_sim.json()["proposal"]
        r_app = await client.post("/api/replanning/approve", json={
            "proposal_id": prop["proposal_id"],
            "current_plan": sample_plan,
        })
        assert r_app.status_code == 200
        approved_plan = r_app.json()["approved_plan"]

    dt_waypoints = [w["name"] for w in approved_plan["digital_twin_data"]["waypoints"]]
    assert "Fort Aguada Visit" not in dt_waypoints
    assert any("Wax Museum" in name or "Goa" in name for name in dt_waypoints)


@pytest.mark.asyncio
async def test_data_transparency_no_fake_live_weather_or_mahabaleshwar(sample_plan):
    """FIX 2: Simulated weather events and non-Mahabaleshwar confidence scores must use honest data provenance."""
    from backend.services.smart_tourism_service import SmartTourismService

    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        r_sim = await client.post("/api/replanning/simulate-event", json={
            "event_type": "weather",
            "current_plan": sample_plan,
        })
        assert r_sim.status_code == 200
        impact = r_sim.json()["proposal"]["impact_analysis"]

    assert impact.get("data_status") == "SIMULATED EVENT"
    assert "SIMULATED EVENT" in impact["verified_source"]
    assert "OpenWeatherMap Live" not in impact["verified_source"]

    conf = SmartTourismService.get_confidence_score("Goa", has_live_weather=False, has_live_llm=True)
    joined_sources = " ".join(conf.data_sources)
    assert "Goa" in joined_sources
    assert "Mahabaleshwar" not in joined_sources
    assert "Verified live" not in conf.freshness
    assert "ESTIMATED DATA" in conf.freshness


@pytest.mark.asyncio
async def test_hotel_agent_custom_destination_dynamic_stays_without_tier_or_empty():
    """Reproducer: HotelAgent crashed with KeyError: 'tier' or TypeError: NoneType on custom destinations."""
    from unittest.mock import AsyncMock, patch
    from backend.agents.hotel_agent import HotelAgent

    state = {
        "user_requirements": {
            "total_budget": 20000,
            "num_travellers": 2,
            "start_date": "2026-12-10",
            "end_date": "2026-12-14",
            "accommodation_preference": "Mid-range",
        },
        "selected_destination": {"id": "ratnagiri", "name": "Ratnagiri", "hotels": []},
    }

    # Case 1: generate_dynamic_stays schema uses facility_type instead of tier
    with patch(
        "backend.agents.hotel_agent.llm_service.generate_dynamic_stays",
        AsyncMock(return_value=[{"id": "lf_dyn_1", "name": "Kohinoor Samudra Beach Resort", "facility_type": "Luxury Resort", "rating": 4.6, "price_per_night_inr": 4200}]),
    ), patch("backend.agents.hotel_agent.llm_service.decide_hotel", AsyncMock(return_value=None)):
        res1 = await HotelAgent.run(state)
    assert res1["selected_hotel"] is not None
    assert res1["selected_hotel"]["tier"] == "Luxury Resort"
    assert res1["selected_hotel"]["total_cost_inr"] > 0

    # Case 2: LLM exhausted / returns [] -> falls back to curated stays instead of NoneType crash
    with patch("backend.agents.hotel_agent.llm_service.generate_dynamic_stays", AsyncMock(return_value=[])), \
         patch("backend.agents.hotel_agent.llm_service.decide_hotel", AsyncMock(return_value=None)):
        res2 = await HotelAgent.run(state)
    assert res2["selected_hotel"] is not None
    assert len(res2["hotel_options"]) >= 1
    assert res2["agent_trace"][0]["status"] == "Completed"


@pytest.mark.asyncio
async def test_custom_destination_full_plan_pipeline_ratnagiri_fallback():
    """Verify POST /api/plan succeeds cleanly for uncatalogued custom destinations even when LLM calls fail."""
    from unittest.mock import AsyncMock, patch

    payload = {
        "user_requirements": {
            "starting_location": "Pune",
            "preferred_destination": "Ratnagiri",
            "start_date": "2026-12-10",
            "end_date": "2026-12-13",
            "total_budget": 25000,
            "num_travellers": 2,
            "travel_type": "Couple",
            "interests": ["Beaches", "Nature"],
            "accommodation_preference": "Mid-range",
        }
    }

    with patch("backend.agents.destination_agent.llm_service.generate_destination_profile", AsyncMock(return_value=None)), \
         patch("backend.agents.destination_agent.llm_service.generate_destination_rationale", AsyncMock(return_value="Scenic coastal getaway.")), \
         patch("backend.agents.transport_agent.llm_service.generate_dynamic_transport_options", AsyncMock(return_value=[])), \
         patch("backend.agents.transport_agent.llm_service.decide_transport", AsyncMock(return_value=None)), \
         patch("backend.agents.hotel_agent.llm_service.generate_dynamic_stays", AsyncMock(return_value=[])), \
         patch("backend.agents.hotel_agent.llm_service.decide_hotel", AsyncMock(return_value=None)), \
         patch("backend.services.llm_service.llm_service.generate_json", AsyncMock(return_value=None)), \
         patch("backend.agents.budget_agent.llm_service.decide_budget_optimization", AsyncMock(return_value=None)), \
         patch("backend.agents.itinerary_agent.llm_service.generate_dynamic_attractions", AsyncMock(return_value=[])), \
         patch("backend.agents.optimizer_agent.llm_service.decide_optimizer_strategy", AsyncMock(return_value=None)):
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
            r = await client.post("/api/plan", json=payload)

    assert r.status_code == 200
    data = r.json()["data"]
    assert data["selected_destination"]["name"] == "Ratnagiri"
    assert data["selected_hotel"] is not None
    assert len(data["itinerary"]) == 3
    assert data["digital_twin_data"] is not None


@pytest.mark.asyncio
async def test_custom_trip_validation_and_none_fields():
    """Verify clear 400 validation errors on invalid inputs and None-safe custom place assembly."""
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        r_bad_dates = await client.post("/api/plan", json={
            "user_requirements": {
                "preferred_destination": "Goa",
                "start_date": "2026-12-15",
                "end_date": "2026-12-10",
                "total_budget": 20000,
                "num_travellers": 2,
            }
        })
        assert r_bad_dates.status_code == 400

        r_neg_budget = await client.post("/api/plan", json={
            "user_requirements": {"preferred_destination": "Goa", "total_budget": -500}
        })
        assert r_neg_budget.status_code == 400

        r_custom = await client.post("/api/journey/create-custom", json={
            "destination_name": "Hampi",
            "starting_location": "Bengaluru",
            "start_date": "2026-12-10",
            "end_date": "2026-12-13",
            "num_travellers": 3,
            "total_budget": 32000,
            "selected_places": [
                {"id": "p1", "title": "Virupaksha Temple", "latitude": None, "longitude": None, "estimated_cost_inr": None},
                {"id": "p2", "title": "Vittala Temple", "latitude": 15.342, "longitude": 76.475, "estimated_cost_inr": 600},
            ],
            "custom_user_places": [
                {"title": "Matanga Hill Sunset", "latitude": None, "estimated_cost_inr": None}
            ],
        })
        assert r_custom.status_code == 200
        c_data = r_custom.json()["data"]
        assert c_data["selected_destination"]["name"] == "Hampi"
        assert c_data["budget_breakdown"]["user_budget_inr"] == 32000
        assert len(c_data["itinerary"]) == 3
        assert c_data["digital_twin_data"] is not None

