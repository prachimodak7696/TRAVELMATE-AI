import copy
import pytest
from unittest.mock import AsyncMock, patch

from backend.agents.user_preference_agent import UserPreferenceAgent
from backend.agents.destination_agent import DestinationAgent
from backend.agents.transport_agent import TransportationAgent
from backend.agents.hotel_agent import HotelAgent
from backend.agents.weather_agent import WeatherAgent
from backend.agents.budget_agent import BudgetEstimationAgent
from backend.agents.itinerary_agent import ItineraryAgent
from backend.agents.optimizer_agent import TravelPlanOptimizerAgent
from backend.agents.replanning_agents import (
    ChangeDetectionAgent,
    WeatherMonitoringAgent,
    TransportMonitoringAgent,
    AttractionAvailabilityAgent,
    BudgetReplanningAgent,
    AccommodationAgent,
    ItineraryReplanningAgent,
    ValidationAgent,
)
from backend.services.auxiliary_service import auxiliary_service
from backend.services.digital_twin_service import digital_twin_service
from backend.services.journey_service import (
    calculate_haversine_distance_km,
    calculate_multi_stop_route,
    optimize_route_sequence,
    resolve_coordinates,
    get_living_facilities_for_destination,
    get_food_stops_for_destination,
    get_essential_facilities_for_destination,
    save_journey_to_storage,
    get_journey_from_storage,
)
from backend.services.smart_tourism_service import SmartTourismService
from backend.services.companion_service import SmartCompanionService
from backend.services.replanning_service import DynamicReplanningService
from backend.database.repository import TripRepository
from backend.orchestration.workflow import execute_selective_replanning


# ---------------------------------------------------------------------------
# 1. CORE PLANNING AGENTS (INDEPENDENT UNIT TESTS)
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_user_preference_agent_group_and_defaults():
    state = {
        "raw_prompt": None,
        "user_requirements": {
            "group_members": [
                {"name": "A", "interests": ["Mountains"], "budget_preference": 20000},
                {"name": "B", "interests": ["Food"], "budget_preference": 30000},
            ]
        },
        "agent_trace": [],
    }
    res = await UserPreferenceAgent.run(state)
    reqs = res["user_requirements"]
    assert reqs["travel_type"] == "Group"
    assert reqs["num_travellers"] == 2
    assert reqs["total_budget"] == 25000
    assert set(["Mountains", "Food"]).issubset(set(reqs["interests"]))
    assert res["agent_trace"][0]["agent"] == "User Preference Agent"


@pytest.mark.asyncio
async def test_user_preference_agent_nlp_mocked():
    mocked = {
        "starting_location": "Delhi",
        "preferred_destination": "Jaipur",
        "start_date": "2026-12-10",
        "end_date": "2026-12-13",
        "total_budget": 25000,
        "num_travellers": 2,
        "travel_type": "Couple",
        "preferred_transport": "Train",
        "interests": ["Culture", "Historical Places"],
        "accommodation_preference": "Mid-range",
    }
    with patch("backend.agents.user_preference_agent.llm_service.extract_preferences_from_nlp", AsyncMock(return_value=mocked)):
        res = await UserPreferenceAgent.run({"raw_prompt": "Plan Jaipur trip", "user_requirements": {}})
    assert res["user_requirements"]["preferred_destination"] == "Jaipur"
    assert res["user_requirements"]["total_budget"] == 25000


@pytest.mark.asyncio
async def test_destination_agent_known_destination():
    with patch("backend.agents.destination_agent.llm_service.generate_destination_rationale", AsyncMock(return_value="Great fit.")):
        res = await DestinationAgent.run({
            "user_requirements": {
                "preferred_destination": "Goa",
                "interests": ["Beaches"],
                "total_budget": 35000,
            }
        })
    assert res["selected_destination"]["name"].lower() == "goa"
    assert res["selected_destination"]["match_percentage"] == 98


@pytest.mark.asyncio
async def test_destination_agent_unknown_destination_creates_dynamic():
    with patch("backend.agents.destination_agent.llm_service.generate_destination_profile", AsyncMock(return_value=None)), \
         patch("backend.agents.destination_agent.llm_service.generate_destination_rationale", AsyncMock(return_value="Custom rationale.")):
        res = await DestinationAgent.run({
            "user_requirements": {
                "preferred_destination": "Hampi",
                "interests": ["Historical Places"],
                "total_budget": 18000,
            }
        })
    assert res["selected_destination"]["name"] == "Hampi"
    assert "latitude" in res["selected_destination"]


@pytest.mark.asyncio
async def test_transport_agent_selects_within_budget():
    with patch("backend.agents.transport_agent.llm_service.generate_dynamic_transport_options", AsyncMock(return_value=[])), \
         patch("backend.agents.transport_agent.llm_service.decide_transport", AsyncMock(return_value=None)):
        res = await TransportationAgent.run({
            "user_requirements": {
                "starting_location": "Delhi",
                "total_budget": 15000,
                "num_travellers": 2,
                "preferred_transport": "Any",
            },
            "selected_destination": {"name": "Jaipur"},
        })
    assert len(res["transportation_options"]) >= 3
    assert res["selected_transport"] is not None
    assert res["selected_transport"]["estimated_cost_inr"] > 0


@pytest.mark.asyncio
async def test_hotel_agent_room_and_tier_calculation():
    with patch("backend.agents.hotel_agent.llm_service.decide_hotel", AsyncMock(return_value=None)):
        res = await HotelAgent.run({
            "user_requirements": {
                "num_travellers": 4,
                "travel_type": "Friends",
                "total_budget": 20000,
                "accommodation_preference": "Mid-range",
                "start_date": "2026-12-01",
                "end_date": "2026-12-04",
            },
            "selected_destination": {"id": "goa", "name": "Goa"},
        })
    assert res["selected_hotel"] is not None
    assert res["selected_hotel"]["nights_count"] == 2
    assert res["selected_hotel"]["rooms_count"] >= 1


@pytest.mark.asyncio
async def test_weather_agent_returns_forecasts():
    res = await WeatherAgent.run({
        "user_requirements": {"start_date": "2026-12-01", "end_date": "2026-12-04"},
        "selected_destination": {"name": "Goa"},
    })
    assert len(res["weather_forecasts"]) == 3
    assert res["weather_forecasts"][0]["destination"] == "Goa"


@pytest.mark.asyncio
async def test_budget_agent_flags_deficit():
    with patch("backend.agents.budget_agent.llm_service.decide_budget_optimization", AsyncMock(return_value=None)):
        res = await BudgetEstimationAgent.run({
            "user_requirements": {
                "total_budget": 10000,
                "num_travellers": 2,
                "start_date": "2026-12-01",
                "end_date": "2026-12-04",
            },
            "selected_transport": {"estimated_cost_inr": 6000},
            "selected_hotel": {"total_cost_inr": 8000},
        })
    bd = res["budget_breakdown"]
    assert bd["within_budget"] is False
    assert bd["remaining_budget_inr"] < 0
    assert len(bd["optimization_suggestions"]) >= 1


@pytest.mark.asyncio
async def test_itinerary_agent_rain_substitution():
    res = await ItineraryAgent.run({
        "user_requirements": {"start_date": "2026-12-10", "end_date": "2026-12-12"},
        "selected_destination": {"id": "goa", "name": "Goa"},
        "weather_forecasts": [
            {"date": "2026-12-10", "condition": "Rain", "temp_c": 24, "disruption_risk": "High"},
            {"date": "2026-12-11", "condition": "Sunny", "temp_c": 30, "disruption_risk": "Low"},
        ],
    })
    assert len(res["itinerary"]) == 2
    day1_acts = (
        res["itinerary"][0]["morning_activities"]
        + res["itinerary"][0]["afternoon_activities"]
        + res["itinerary"][0]["evening_activities"]
    )
    assert any("[Weather Replacement]" in a.get("title", "") for a in day1_acts)


@pytest.mark.asyncio
async def test_optimizer_agent_downgrades_when_over_budget(sample_plan):
    over_state = copy.deepcopy(sample_plan)
    over_state["user_requirements"]["total_budget"] = 18000
    over_state["budget_breakdown"]["total_estimated_budget_inr"] = 27000
    with patch("backend.agents.optimizer_agent.llm_service.decide_optimizer_strategy", AsyncMock(return_value=None)):
        res = await TravelPlanOptimizerAgent.run(over_state)
    assert res["optimizer_verdict"]["cost_saved_inr"] > 0
    assert res["selected_hotel"]["tier"] == "Budget"
    assert res["selected_transport"]["mode"] == "Train"


# ---------------------------------------------------------------------------
# 2. REPLANNING AGENTS & SELECTIVE REPLANNING
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_all_8_replanning_agents(sample_plan):
    event = {"category": "weather", "title": "Heavy Storm", "severity": "high", "affected_day": 1}
    cd = await ChangeDetectionAgent.run(event, sample_plan)
    wm = await WeatherMonitoringAgent.run(event, sample_plan)
    tm = await TransportMonitoringAgent.run(event, sample_plan)
    aa = await AttractionAvailabilityAgent.run(event, sample_plan)
    br = await BudgetReplanningAgent.run(event, sample_plan)
    ac = await AccommodationAgent.run(event, sample_plan)
    ir = await ItineraryReplanningAgent.run(
        sample_plan["itinerary"],
        [{"target_slot": "morning_activities", "new_activity": wm["recommended_indoor_alternatives"][0]}],
        affected_day=1,
    )
    va = await ValidationAgent.run(sample_plan, budget_limit=35000)

    assert cd["priority"] == "Critical"
    assert len(wm["recommended_indoor_alternatives"]) == 3
    assert tm["best_alternative"] is not None
    assert aa["recommended_replacement"] is not None
    assert br["total_identified_savings"] > 0
    assert ac["recommended_stay"] is not None
    assert ir["applied_changes"][0]["day"] == 1
    assert va["requires_user_approval"] is True


@pytest.mark.asyncio
async def test_selective_replanning_budget(sample_plan):
    with patch("backend.agents.hotel_agent.llm_service.decide_hotel", AsyncMock(return_value=None)), \
         patch("backend.agents.transport_agent.llm_service.generate_dynamic_transport_options", AsyncMock(return_value=[])), \
         patch("backend.agents.transport_agent.llm_service.decide_transport", AsyncMock(return_value=None)), \
         patch("backend.agents.budget_agent.llm_service.decide_budget_optimization", AsyncMock(return_value=None)), \
         patch("backend.agents.optimizer_agent.llm_service.decide_optimizer_strategy", AsyncMock(return_value=None)):
        updated = await execute_selective_replanning(sample_plan, "budget", {"total_budget": 19000})
    assert updated["budget_breakdown"]["user_budget_inr"] == 19000
    assert len(updated["agent_trace"]) >= 4


# ---------------------------------------------------------------------------
# 3. ALGORITHMS & SERVICES UNIT TESTS
# ---------------------------------------------------------------------------

def test_haversine_and_tsp_route_optimization():
    d_km = calculate_haversine_distance_km((18.5204, 73.8567), (17.9237, 73.6586))
    assert 50 < d_km < 150

    route = calculate_multi_stop_route("Pune", "Goa", ["Satara", "Kolhapur"], "car")
    assert len(route["legs"]) == 3
    assert route["total_distance_km"] > 0

    # Intentionally out-of-order stops (Pune -> Kolhapur -> Satara -> Goa)
    opt_small = optimize_route_sequence("Pune", "Goa", ["Kolhapur", "Satara"], "car")
    assert opt_small["requires_user_approval"] is True
    assert opt_small["optimized_distance_km"] <= opt_small["original_distance_km"]

    # >7 stops triggers greedy nearest-neighbor branch
    many_stops = ["Lonavala", "Khandala", "Pune", "Satara", "Karad", "Kolhapur", "Belgaum", "Panjim"]
    opt_large = optimize_route_sequence("Mumbai", "Goa", many_stops, "car")
    assert len(opt_large["optimized_stops"]) == 8


def test_auxiliary_splitwise_debt_settlement():
    split = auxiliary_service.calculate_expense_split(
        total_budget=20000,
        group_members=["Aarav", "Rohan", "Priya"],
        transport_cost=3000,
        hotel_cost=6000,
        destination_name="Goa",
    )
    assert len(split.group_members) == 3
    assert split.total_group_expense_inr > 0
    assert len(split.settlements) <= 2  # At most N-1 transactions


def test_digital_twin_and_smart_tourism():
    dt_maha = digital_twin_service.get_digital_twin_for_destination("mahabaleshwar", "Rain")
    assert dt_maha.weather_preset == "rainy"
    assert len(dt_maha.waypoints) >= 5

    dt_agra = digital_twin_service.get_digital_twin_for_destination("agra", "Sunny")
    assert "Agra" in dt_agra.destination_name
    assert dt_agra.center_latitude == resolve_coordinates("Agra")[0]

    risk = SmartTourismService.get_travel_risk_prediction("Goa")
    assert risk.overall_risk_score > 0
    profile = SmartTourismService.analyze_travel_personality({"vibe": "beaches", "pace": "relaxed", "company": "couple"})
    assert len(profile.recommended_activities) >= 1


def test_journey_facilities_and_in_memory_share():
    assert len(get_living_facilities_for_destination("Goa")) >= 1
    assert len(get_food_stops_for_destination("Goa")) >= 1
    assert len(get_essential_facilities_for_destination("Goa")) >= 1
    saved = save_journey_to_storage({"destination": "Jaipur", "stops": ["Amber Fort"]})
    assert saved["success"] is True
    loaded = get_journey_from_storage(saved["share_token"])
    assert loaded["destination"] == "Jaipur"


def test_companion_intent_classification_and_empty_context():
    ctx = SmartCompanionService._extract_trip_context(None)
    assert ctx["destination_name"] is None
    intent_food, ent_food = SmartCompanionService._classify_intent("find veg restaurants in jaipur", ctx)
    assert intent_food == "find_food"
    assert ent_food.get("is_veg") is True
    assert ent_food.get("destination") == "Jaipur"

    intent_hosp, ent_hosp = SmartCompanionService._classify_intent("find nearby hospitals", ctx)
    assert intent_hosp == "find_facilities"
    assert ent_hosp.get("facility_category") == "hospital"


# ---------------------------------------------------------------------------
# 4. DATABASE REPOSITORY CRUD TESTS (ISOLATED TEMP JSON)
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_trip_repository_crud(isolated_repo, sample_plan):
    saved = await TripRepository.save_trip(sample_plan)
    assert saved["is_saved"] is True

    fetched = await TripRepository.get_trip(saved["id"])
    assert fetched["title"] == "Goa Coastal Escape"

    updated = await TripRepository.update_trip(saved["id"], {"title": "Goa Updated"})
    assert updated["title"] == "Goa Updated"

    dup = await TripRepository.duplicate_trip(saved["id"])
    assert dup["id"] != saved["id"]
    assert "Copy of" in dup["title"]

    trips = await TripRepository.list_trips()
    assert len(trips) == 2

    assert await TripRepository.delete_trip(saved["id"]) is True
    assert await TripRepository.delete_trip(dup["id"]) is True
    assert await TripRepository.list_trips() == []
