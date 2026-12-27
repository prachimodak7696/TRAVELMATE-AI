import copy
import json
import pytest
from backend.database import repository as repo_mod
from backend.services import auth_service as auth_mod
from backend.services.rate_limiter import auth_rate_limiter, plan_rate_limiter


@pytest.fixture(autouse=True)
def reset_rate_limiters():
    auth_rate_limiter.reset()
    plan_rate_limiter.reset()


@pytest.fixture
def isolated_repo(tmp_path, monkeypatch):
    """Isolates TripRepository and AuthService file storage so real data is never modified."""
    temp_file = tmp_path / "test_saved_trips.json"
    temp_file.write_text("[]", encoding="utf-8")
    monkeypatch.setattr(repo_mod, "LOCAL_STORAGE_FILE", str(temp_file))
    temp_users = tmp_path / "test_users.json"
    temp_users.write_text("[]", encoding="utf-8")
    monkeypatch.setattr(auth_mod, "LOCAL_USERS_FILE", temp_users)
    auth_mod._REVOKED_JTIS.clear()
    # Force local_json mode during unit/API repo tests to avoid polluting MongoDB if running
    monkeypatch.setattr(repo_mod.db_manager, "is_connected", False)
    return temp_file


@pytest.fixture
def sample_plan():
    """Minimal valid TravelPlan-shaped fixture for unit & API testing."""
    return {
        "id": "plan_sample_01",
        "title": "Goa Coastal Escape",
        "created_at": "2026-12-01T10:00:00",
        "user_requirements": {
            "starting_location": "Mumbai",
            "preferred_destination": "Goa",
            "start_date": "2026-12-10",
            "end_date": "2026-12-13",
            "total_budget": 35000,
            "num_travellers": 2,
            "travel_type": "Couple",
            "preferred_transport": "Any",
            "interests": ["Beaches", "Food"],
            "accommodation_preference": "Mid-range",
        },
        "selected_destination": {
            "id": "goa",
            "name": "Goa",
            "location": "West Coast, India",
            "state_or_country": "Goa, India",
            "image_url": "https://example.com/goa.jpg",
            "estimated_cost_inr": 25000,
            "best_time_to_visit": "Nov - Feb",
            "recommended_duration_days": 3,
            "short_description": "Sunny beaches and heritage.",
            "match_percentage": 96,
            "rationale": "Matches beach preference.",
            "key_highlights": ["Baga Beach", "Aguada Fort"],
            "latitude": 15.2993,
            "longitude": 74.124,
        },
        "destination_candidates": [],
        "itinerary": [
            {
                "day_number": 1,
                "date": "2026-12-10",
                "theme": "Arrival & Beaches",
                "morning_activities": [
                    {
                        "id": "act_1",
                        "title": "Fort Aguada Visit",
                        "time_slot": "Morning",
                        "description": "Historic coastal fort.",
                        "category": "Historical",
                        "estimated_cost_inr": 200,
                        "duration_hours": 2.0,
                        "location_name": "Sinquerim",
                        "latitude": 15.492,
                        "longitude": 73.773,
                        "is_outdoor": True,
                        "rain_alternative": "Goa State Museum",
                    }
                ],
                "afternoon_activities": [
                    {
                        "id": "act_2",
                        "title": "Candolim Beach Walk",
                        "time_slot": "Afternoon",
                        "description": "Relax by the coast.",
                        "category": "Nature",
                        "estimated_cost_inr": 300,
                        "duration_hours": 2.0,
                        "location_name": "Candolim",
                        "latitude": 15.518,
                        "longitude": 73.762,
                        "is_outdoor": True,
                        "rain_alternative": "Indoor Spice Lounge",
                    }
                ],
                "evening_activities": [],
                "day_total_cost_inr": 500,
                "weather_summary": "Sunny, 29°C",
            }
        ],
        "budget_breakdown": {
            "transportation_cost_inr": 6000,
            "accommodation_cost_inr": 12000,
            "food_cost_inr": 4200,
            "activities_cost_inr": 2700,
            "other_expenses_inr": 1245,
            "total_estimated_budget_inr": 26145,
            "user_budget_inr": 35000,
            "remaining_budget_inr": 8855,
            "within_budget": True,
            "currency": "INR",
            "optimization_suggestions": ["Within budget."],
        },
        "transportation_options": [
            {
                "id": "t_train",
                "mode": "Train",
                "provider": "Vande Bharat",
                "departure_point": "Mumbai",
                "arrival_point": "Goa",
                "departure_time": "06:00 AM",
                "arrival_time": "02:00 PM",
                "duration_hours": 8.0,
                "estimated_cost_inr": 3600,
                "convenience_score": 8,
                "booking_url": "https://www.irctc.co.in",
                "rationale": "Affordable rail.",
            },
            {
                "id": "t_flight",
                "mode": "Flight",
                "provider": "IndiGo",
                "departure_point": "Mumbai",
                "arrival_point": "Goa",
                "departure_time": "08:00 AM",
                "arrival_time": "09:15 AM",
                "duration_hours": 1.25,
                "estimated_cost_inr": 9000,
                "convenience_score": 9,
                "booking_url": "https://www.makemytrip.com",
                "rationale": "Fastest option.",
            },
        ],
        "selected_transport": {
            "id": "t_flight",
            "mode": "Flight",
            "provider": "IndiGo",
            "departure_point": "Mumbai",
            "arrival_point": "Goa",
            "departure_time": "08:00 AM",
            "arrival_time": "09:15 AM",
            "duration_hours": 1.25,
            "estimated_cost_inr": 9000,
            "convenience_score": 9,
            "booking_url": "https://www.makemytrip.com",
            "rationale": "Fastest option.",
        },
        "hotel_options": [
            {
                "id": "h_budget",
                "name": "Zostel Goa",
                "tier": "Budget",
                "rating": 4.6,
                "price_per_night_inr": 1800,
                "total_cost_inr": 3600,
                "location": "Candolim",
                "address": "Candolim, Goa",
                "amenities": ["Wi-Fi"],
                "match_reason": "Budget stay",
                "latitude": 15.5186,
                "longitude": 73.7661,
                "image_url": "https://example.com/h1.jpg",
                "booking_url": "https://www.zostel.com",
            },
            {
                "id": "h_mid",
                "name": "Resort Rio",
                "tier": "Mid-range",
                "rating": 4.7,
                "price_per_night_inr": 6000,
                "total_cost_inr": 12000,
                "location": "Arpora",
                "address": "Arpora, Goa",
                "amenities": ["Pool"],
                "match_reason": "Mid-range resort",
                "latitude": 15.56,
                "longitude": 73.76,
                "image_url": "https://example.com/h2.jpg",
                "booking_url": "https://www.booking.com",
            },
        ],
        "selected_hotel": {
            "id": "h_mid",
            "name": "Resort Rio",
            "tier": "Mid-range",
            "rating": 4.7,
            "price_per_night_inr": 6000,
            "total_cost_inr": 12000,
            "location": "Arpora",
            "address": "Arpora, Goa",
            "amenities": ["Pool"],
            "match_reason": "Mid-range resort",
            "latitude": 15.56,
            "longitude": 73.76,
            "image_url": "https://example.com/h2.jpg",
            "booking_url": "https://www.booking.com",
        },
        "weather_forecasts": [
            {
                "destination": "Goa",
                "date": "2026-12-10",
                "condition": "Sunny",
                "temp_c": 29,
                "precipitation_chance_pct": 10,
                "safety_advisory": "Clear weather.",
                "disruption_risk": "Low",
                "indoor_alternatives_suggested": [],
            }
        ],
        "optimizer_verdict": {
            "status": "Optimized",
            "conflicts_resolved": [],
            "cost_saved_inr": 0,
            "adjustments_made": [],
            "reasoning": "Good plan",
            "explainable_notes": [],
        },
        "agent_trace": [],
    }
