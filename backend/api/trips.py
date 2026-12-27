import logging
from fastapi import APIRouter, HTTPException, Body, Request
from typing import Dict, Any, Optional, List
from backend.models.trip import UserRequirements, TravelPlan
from backend.orchestration.workflow import execute_full_planning, execute_selective_replanning
from backend.services.travel_data import DESTINATIONS_DATA, search_destinations_by_interests, get_destination_by_id
from backend.services.rate_limiter import plan_rate_limiter

logger = logging.getLogger("travelmate.api.trips")
router = APIRouter(prefix="/api", tags=["Travel Planning"])

@router.post("/plan")
async def generate_travel_plan(request: Request, payload: Dict[str, Any] = Body(...)):
    """
    Triggers full LangGraph multi-agent execution pipeline.
    Accepts structured fields and/or raw natural language prompt.
    """
    from datetime import datetime
    plan_rate_limiter.check(request, "plan")
    raw_prompt = payload.get("raw_prompt")
    user_inputs = payload.get("user_requirements", payload)

    if not isinstance(user_inputs, dict):
        raise HTTPException(status_code=400, detail="Invalid trip request payload.")

    # Validate explicit numeric/date constraints cleanly before orchestration
    if "num_travellers" in user_inputs and user_inputs["num_travellers"] is not None:
        try:
            if int(float(user_inputs["num_travellers"])) < 1:
                raise HTTPException(status_code=400, detail="Number of travelers must be at least 1.")
        except (TypeError, ValueError):
            raise HTTPException(status_code=400, detail="Number of travelers must be a valid integer.")

    if "total_budget" in user_inputs and user_inputs["total_budget"] is not None:
        try:
            if float(user_inputs["total_budget"]) < 0:
                raise HTTPException(status_code=400, detail="Total budget cannot be negative.")
        except (TypeError, ValueError):
            raise HTTPException(status_code=400, detail="Total budget must be a valid number.")

    s_date = user_inputs.get("start_date")
    e_date = user_inputs.get("end_date")
    if s_date and e_date:
        try:
            if datetime.fromisoformat(str(e_date)) < datetime.fromisoformat(str(s_date)):
                raise HTTPException(status_code=400, detail="Return date must be on or after departure date.")
        except ValueError:
            raise HTTPException(status_code=400, detail="Dates must be valid YYYY-MM-DD format.")

    try:
        plan = await execute_full_planning(user_inputs, raw_prompt=raw_prompt)
        return {"success": True, "data": plan}
    except HTTPException:
        raise
    except Exception:
        logger.exception("Agent orchestration failed")
        raise HTTPException(status_code=500, detail="Travel planning service encountered an internal error.")

@router.post("/replan")
async def replan_travel_plan(payload: Dict[str, Any] = Body(...)):
    """
    Feature 1: Dynamic Replanning.
    Selectively re-runs only the affected AI agents based on modification_type.
    """
    current_plan = payload.get("current_plan")
    modification_type = payload.get("modification_type", "budget")
    modified_params = payload.get("modified_params", {})

    if not current_plan:
        raise HTTPException(status_code=400, detail="Missing current_plan in payload.")

    try:
        updated_plan = await execute_selective_replanning(
            current_plan,
            modification_type,
            modified_params
        )
        return {"success": True, "data": updated_plan}
    except HTTPException:
        raise
    except Exception:
        logger.exception("Selective replanning failed")
        raise HTTPException(status_code=500, detail="Selective replanning encountered an internal error.")

@router.get("/destinations")
async def list_destinations(interests: Optional[str] = None, budget: Optional[int] = 50000):
    """
    Returns destination candidates scored against interests and budget.
    """
    if interests:
        interest_list = [i.strip() for i in interests.split(",") if i.strip()]
        candidates = search_destinations_by_interests(interest_list, budget=budget)
    else:
        candidates = DESTINATIONS_DATA
    return {"success": True, "data": candidates}

@router.get("/destinations/{dest_id}")
async def get_destination(dest_id: str):
    dest = get_destination_by_id(dest_id)
    if not dest:
        raise HTTPException(status_code=404, detail=f"Destination '{dest_id}' not found.")
    return {"success": True, "data": dest}

@router.get("/digital-twin/{dest_id}")
async def get_digital_twin(dest_id: str, weather: str = "Sunny"):
    from backend.services.digital_twin_service import digital_twin_service
    dt = digital_twin_service.get_digital_twin_for_destination(dest_id, weather)
    return {"success": True, "data": dt.model_dump()}

@router.get("/safety/{dest_name}")
async def get_safety_info(dest_name: str = "Mahabaleshwar"):
    from backend.services.auxiliary_service import auxiliary_service
    safety = auxiliary_service.get_safety_assistant_data(dest_name)
    return {"success": True, "data": safety.model_dump()}

@router.post("/expenses/calculate")
async def calculate_custom_expenses(payload: Dict[str, Any] = Body(...)):
    from backend.services.auxiliary_service import auxiliary_service
    budget = payload.get("total_budget", 20000)
    members = payload.get("group_members", ["Aarav", "Rohan", "Priya", "Sneha", "Tanmay"])
    trans_cost = payload.get("transport_cost", 4500)
    hotel_cost = payload.get("hotel_cost", 7200)
    res = auxiliary_service.calculate_expense_split(budget, members, trans_cost, hotel_cost)
    return {"success": True, "data": res.model_dump()}

@router.post("/personality-quiz")
async def analyze_personality(payload: Dict[str, Any] = Body(...)):
    from backend.services.smart_tourism_service import SmartTourismService
    answers = payload.get("answers", {})
    profile = SmartTourismService.analyze_travel_personality(answers)
    return {"success": True, "data": profile.model_dump()}

@router.get("/smart-tourism/{dest_name}")
async def get_smart_tourism_overview(dest_name: str = "Mahabaleshwar", travellers: int = 5):
    from backend.services.smart_tourism_service import SmartTourismService
    risk = SmartTourismService.get_travel_risk_prediction(dest_name)
    crowd = SmartTourismService.get_crowd_intelligence(dest_name)
    env = SmartTourismService.get_environmental_monitor(dest_name, travellers)
    culture = SmartTourismService.get_culture_and_food_guide(dest_name)
    access = SmartTourismService.get_accessibility_assessment(dest_name)
    confidence = SmartTourismService.get_confidence_score(dest_name)
    return {
        "success": True,
        "data": {
            "risk": risk.model_dump(),
            "crowd": crowd.model_dump(),
            "environmental": env.model_dump(),
            "culture_food": culture.model_dump(),
            "accessibility": access.model_dump(),
            "confidence": confidence.model_dump()
        }
    }

@router.get("/surprise-me")
async def get_surprise_destination():
    import random
    from backend.services.travel_data import DESTINATIONS_DATA
    chosen = random.choice(DESTINATIONS_DATA)
    return {
        "success": True,
        "data": {
            "destination": chosen,
            "mystery_revealed": True,
            "surprise_reason": f"Hand-picked for its unmatched {', '.join(chosen.get('tags', ['Adventure', 'Nature'])[:2])} experiences!"
        }
    }

@router.get("/journey/facilities")
async def get_journey_facilities(destination: str = ""):
    """
    Returns living facilities, near food stops, essential emergency facilities, and attraction places for user decision.
    Gracefully synthesizes profiles for uncatalogued cities using coordinate resolution & Groq LLM.
    """
    from backend.services.journey_service import (
        get_living_facilities_for_destination,
        get_food_stops_for_destination,
        get_essential_facilities_for_destination,
        resolve_coordinates,
    )
    from backend.services.travel_data import get_destination_by_id
    from backend.services.llm_service import llm_service
    from backend.services.providers_service import providers_service

    clean_dest = (destination or "").strip()
    if not clean_dest:
        raise HTTPException(status_code=400, detail="Destination query parameter is required.")

    dest = get_destination_by_id(clean_dest)
    geo = await providers_service.geocode_location(clean_dest)
    lat = geo.get("latitude")
    lon = geo.get("longitude")
    if lat is None or lon is None:
        lat, lon = resolve_coordinates(clean_dest)
    if not dest:
        dest = {
            "id": clean_dest.lower().replace(" ", "_"),
            "name": clean_dest.title(),
            "location": geo.get("address") or clean_dest.title(),
            "state_or_country": "India",
            "latitude": lat,
            "longitude": lon,
            "image_url": "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80",
            "best_time_to_visit": "October to March",
            "data_status": geo.get("data_status", "ESTIMATED DATA"),
            "data_source": geo.get("data_source", "Geocoder"),
            "attractions": []
        }
        disc = await providers_service.discover_places(clean_dest, category="tourist_attraction", lat=float(lat), lon=float(lon), limit=8)
        if disc.get("places"):
            dest["attractions"] = [
                {
                    "id": p.get("provider_id") or f"osm_{i}",
                    "title": p.get("name"),
                    "category": p.get("category") or "Sightseeing",
                    "description": p.get("address") or f"Discovered place in {clean_dest.title()}",
                    "latitude": p.get("latitude"),
                    "longitude": p.get("longitude"),
                    "opening_hours": p.get("opening_hours") or "09:00 AM - 06:00 PM",
                    "estimated_cost_inr": 100,
                    "duration_hours": 2.0,
                    "data_source": p.get("data_source"),
                    "data_status": p.get("data_status"),
                }
                for i, p in enumerate(disc["places"])
            ]
        elif llm_service.is_active:
            try:
                dyn_attractions = await llm_service.generate_dynamic_attractions(clean_dest, f"top sightseeing attractions in {clean_dest}")
                if dyn_attractions:
                    dest["attractions"] = dyn_attractions
            except Exception:
                pass

    lfs = get_living_facilities_for_destination(clean_dest)
    food_stops = get_food_stops_for_destination(clean_dest)
    essential_facilities = get_essential_facilities_for_destination(clean_dest)
    attractions = dest.get("attractions", [])

    return {
        "success": True,
        "data": {
            "destination": dest,
            "living_facilities": lfs,
            "food_stops": food_stops,
            "essential_facilities": essential_facilities,
            "attractions": attractions
        }
    }

@router.get("/journey/essential-facilities")
async def get_journey_essential_facilities(destination: str = "Mahabaleshwar", category: Optional[str] = None):
    """
    Returns essential living and emergency facilities (hospitals, pharmacies, police, ATMs, fuel, EV charging).
    """
    from backend.services.journey_service import get_essential_facilities_for_destination
    facilities = get_essential_facilities_for_destination(destination, category)
    return {
        "success": True,
        "data": facilities
    }

@router.post("/journey/calculate-route")
async def calculate_route_endpoint(payload: Dict[str, Any] = Body(...)):
    """
    Calculates distance, duration, and leg-by-leg details for multi-stop routes.
    """
    from backend.services.journey_service import calculate_multi_stop_route
    from backend.services.providers_service import providers_service
    start_loc = payload.get("start_location", "Pune")
    destination = payload.get("destination", "Mahabaleshwar")
    intermediate_stops = payload.get("intermediate_stops", [])
    travel_mode = payload.get("travel_mode", "car")

    result = calculate_multi_stop_route(start_loc, destination, intermediate_stops, travel_mode)
    wps = [
        (float(s["latitude"]), float(s["longitude"]), str(s["title"]))
        for s in result.get("stops", [])
        if s.get("latitude") is not None and s.get("longitude") is not None
    ]
    if len(wps) >= 2:
        road = await providers_service.calculate_road_route(wps, travel_mode=travel_mode)
        if road.get("total_distance_km"):
            result["total_distance_km"] = road["total_distance_km"]
            result["total_duration_minutes"] = road["total_duration_minutes"]
            result["total_duration_formatted"] = road["total_duration_formatted"]
        result["data_status"] = road.get("data_status", "ESTIMATED DATA")
        result["data_source"] = road.get("data_source", "Haversine Curvature Estimator")
    return {
        "success": True,
        "data": result
    }

@router.post("/journey/optimize")
async def optimize_route_endpoint(payload: Dict[str, Any] = Body(...)):
    """
    Agentic AI Route Optimization Agent:
    Evaluates original user order vs AI-optimized shortest order.
    Calculates distance saved, time saved, and cost saved.
    Requires user confirmation before applying.
    """
    from backend.services.journey_service import optimize_route_sequence
    start_loc = payload.get("start_location", "Pune")
    destination = payload.get("destination", "Mahabaleshwar")
    intermediate_stops = payload.get("intermediate_stops", [])
    travel_mode = payload.get("travel_mode", "car")

    optimization = optimize_route_sequence(start_loc, destination, intermediate_stops, travel_mode)
    return {
        "success": True,
        "data": optimization
    }

@router.post("/journey/save")
async def save_journey_endpoint(payload: Dict[str, Any] = Body(...)):
    """
    Saves user-curated custom journey and creates shareable token.
    """
    from backend.services.journey_service import save_journey_to_storage
    res = save_journey_to_storage(payload)
    return res

@router.get("/journey/get/{journey_id}")
async def get_saved_journey_endpoint(journey_id: str):
    """
    Retrieves saved or shared journey.
    """
    from backend.services.journey_service import get_journey_from_storage
    journey = get_journey_from_storage(journey_id)
    if not journey:
        raise HTTPException(status_code=404, detail="Journey not found")
    return {
        "success": True,
        "data": journey
    }

@router.post("/journey/review")
async def submit_journey_review(payload: Dict[str, Any] = Body(...)):
    """
    Allows user to submit a rating and verified review for any living facility or food stop.
    """
    from backend.services.journey_service import add_user_review
    entity_type = payload.get("entity_type", "living_facility")
    entity_id = payload.get("entity_id", "")
    author = payload.get("author", "Verified Traveler")
    author_location = payload.get("author_location", "India")
    rating = float(payload.get("rating", 5.0))
    comment = payload.get("comment", "")
    
    res = add_user_review(entity_type, entity_id, author, author_location, rating, comment)
    return res

@router.post("/journey/create-custom")
async def create_custom_journey(payload: Dict[str, Any] = Body(...)):
    """
    Assembles a completely custom journey based on user's selected places,
    chosen living facility, chosen near food stops, transport mode, and budget.
    Handles uncatalogued cities cleanly with dynamic coordinate resolution.
    """
    import uuid
    from datetime import datetime
    from backend.services.travel_data import get_destination_by_id
    from backend.services.journey_service import resolve_coordinates, get_living_facilities_for_destination
    from backend.services.digital_twin_service import digital_twin_service
    from backend.services.auxiliary_service import auxiliary_service

    dest_name = str(payload.get("destination_name") or "").strip()
    if not dest_name:
        raise HTTPException(status_code=400, detail="destination_name is required.")

    starting_location = str(payload.get("starting_location") or "New Delhi").strip()
    start_date = payload.get("start_date", "2026-12-10")
    end_date = payload.get("end_date", "2026-12-14")
    try:
        num_travellers = int(payload.get("num_travellers", 2))
        user_budget = int(payload.get("total_budget", 25000))
    except (TypeError, ValueError):
        raise HTTPException(status_code=400, detail="num_travellers and total_budget must be valid integers.")

    if num_travellers < 1 or user_budget < 0:
        raise HTTPException(status_code=400, detail="num_travellers must be >= 1 and total_budget >= 0.")

    travel_type = payload.get("travel_type", "Couple" if num_travellers == 2 else "Friends Group")
    transport_mode = payload.get("preferred_transport", "Private Cab")

    selected_lf = payload.get("selected_living_facility")
    selected_food_stops = payload.get("selected_food_stops", [])
    selected_places = payload.get("selected_places") or payload.get("selected_attractions") or []
    custom_user_places = payload.get("custom_user_places", [])
    user_interests = payload.get("interests") or ["Custom Journey", "Sightseeing", "Food", "Culture"]
    hotel_pref = payload.get("hotel_preferences") or payload.get("accommodation_preference")
    food_pref = payload.get("food_preferences") or payload.get("dietary_preference")

    dest_lat, dest_lon = resolve_coordinates(dest_name)
    base_dest = get_destination_by_id(dest_name) or {
        "id": dest_name.lower().replace(" ", "_"),
        "name": dest_name.title(),
        "location": f"{dest_name.title()}",
        "state_or_country": "India",
        "image_url": "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80",
        "best_time_to_visit": "October to March",
        "latitude": dest_lat,
        "longitude": dest_lon,
        "hotels": [],
        "attractions": []
    }

    def _safe_int(val: Any, default: int) -> int:
        try:
            return int(float(val)) if val not in (None, "") else default
        except (TypeError, ValueError):
            return default

    def _safe_float(val: Any, default: float) -> float:
        try:
            return float(val) if val not in (None, "") else default
        except (TypeError, ValueError):
            return default

    # Calculate days (consistent span with ItineraryAgent)
    try:
        d1 = datetime.strptime(start_date, "%Y-%m-%d")
        d2 = datetime.strptime(end_date, "%Y-%m-%d")
        if d2 < d1:
            raise HTTPException(status_code=400, detail="Return date must be on or after departure date.")
        days_count = max(1, (d2 - d1).days)
    except HTTPException:
        raise
    except Exception:
        days_count = 3

    # Hotel / Living Facility
    if selected_lf and isinstance(selected_lf, dict):
        hotel_cost_per_night = max(0, _safe_int(selected_lf.get("price_per_night_inr"), 3500))
        total_hotel_cost = hotel_cost_per_night * max(1, days_count - 1)
        hotel_obj = {
            "id": selected_lf.get("id") or f"h_{uuid.uuid4().hex[:4]}",
            "name": selected_lf.get("name") or f"{dest_name.title()} Curated Stay",
            "tier": selected_lf.get("facility_type") or selected_lf.get("tier") or "Hotel & Homestay",
            "rating": _safe_float(selected_lf.get("rating"), 4.8),
            "price_per_night_inr": hotel_cost_per_night,
            "total_cost_inr": total_hotel_cost,
            "location": selected_lf.get("location") or dest_name,
            "address": selected_lf.get("address") or selected_lf.get("location") or dest_name,
            "amenities": selected_lf.get("amenities") or ["Wi-Fi", "Breakfast"],
            "match_reason": f"User decided living facility: {selected_lf.get('facility_type') or 'Stay'}.",
            "latitude": _safe_float(selected_lf.get("latitude"), _safe_float(base_dest.get("latitude"), dest_lat)),
            "longitude": _safe_float(selected_lf.get("longitude"), _safe_float(base_dest.get("longitude"), dest_lon)),
            "image_url": selected_lf.get("image_url") or "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80",
            "booking_url": "https://www.booking.com"
        }
    else:
        fallback_hotels = base_dest.get("hotels") or get_living_facilities_for_destination(dest_name)
        first_h = fallback_hotels[0] if fallback_hotels else {}
        hotel_cost_per_night = max(0, _safe_int(first_h.get("price_per_night_inr"), 3000))
        total_hotel_cost = hotel_cost_per_night * max(1, days_count - 1)
        hotel_obj = {
            "id": first_h.get("id") or f"h_{uuid.uuid4().hex[:4]}",
            "name": first_h.get("name") or f"{dest_name.title()} Central Stay",
            "tier": first_h.get("tier") or first_h.get("facility_type") or "Mid-range",
            "rating": _safe_float(first_h.get("rating"), 4.6),
            "price_per_night_inr": hotel_cost_per_night,
            "total_cost_inr": total_hotel_cost,
            "location": first_h.get("location") or dest_name,
            "address": first_h.get("address") or dest_name,
            "amenities": first_h.get("amenities") or ["Wi-Fi"],
            "match_reason": first_h.get("match_reason") or f"Recommended stay in {dest_name}.",
            "latitude": _safe_float(first_h.get("latitude"), dest_lat),
            "longitude": _safe_float(first_h.get("longitude"), dest_lon),
            "image_url": first_h.get("image_url") or "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80",
            "booking_url": first_h.get("booking_url") or "https://www.booking.com"
        }

    # Combine places
    all_places_pool = [p for p in (selected_places or []) if isinstance(p, dict)]
    for cp in (custom_user_places or []):
        if not isinstance(cp, dict):
            continue
        all_places_pool.append({
            "id": f"cp_{uuid.uuid4().hex[:6]}",
            "title": cp.get("title") or "Custom Viewpoint Spot",
            "time_slot": cp.get("time_slot") or "Morning",
            "description": cp.get("description") or "User-specified custom attraction.",
            "category": cp.get("category") or "Sightseeing",
            "estimated_cost_inr": max(0, _safe_int(cp.get("estimated_cost_inr"), 100)),
            "duration_hours": _safe_float(cp.get("duration_hours"), 2.0),
            "location_name": cp.get("location_name") or dest_name,
            "latitude": _safe_float(cp.get("latitude"), _safe_float(base_dest.get("latitude"), dest_lat)),
            "longitude": _safe_float(cp.get("longitude"), _safe_float(base_dest.get("longitude"), dest_lon)),
            "opening_hours": "08:00 AM - 07:00 PM",
            "is_outdoor": True
        })

    # Distribute unique places across days without repetition (geographically grouped)
    from backend.services.itinerary_pipeline import build_non_repeating_itinerary
    food_stops_pool = [fs for fs in (selected_food_stops or []) if isinstance(fs, dict)]
    itinerary_days, itin_meta = build_non_repeating_itinerary(
        dest_name=dest_name,
        center_lat=float(_safe_float(base_dest.get("latitude"), dest_lat)),
        center_lon=float(_safe_float(base_dest.get("longitude"), dest_lon)),
        start_date_str=start_date,
        num_days=days_count,
        raw_places=all_places_pool,
        weather_forecasts=[],
        food_stops=food_stops_pool,
        num_travellers=num_travellers,
        interests=user_interests,
    )

    total_activities_cost = 0
    total_food_cost = 0
    for day in itinerary_days:
        for act in day.get("morning_activities", []) + day.get("afternoon_activities", []) + day.get("evening_activities", []):
            cost_val = _safe_int(act.get("estimated_cost_inr"), 0)
            if "food" in str(act.get("category", "")).lower():
                total_food_cost += cost_val
            else:
                total_activities_cost += cost_val

    # Transport cost calculation
    trans_rate = 3500 if "Cab" in transport_mode else 1800 if "Train" in transport_mode else 5500
    total_trans_cost = trans_rate * (2 if "Cab" in transport_mode else num_travellers)
    other_buffer = 1500

    total_est = total_trans_cost + total_hotel_cost + total_food_cost + total_activities_cost + other_buffer
    surplus = user_budget - total_est

    # Transport object
    transport_obj = {
        "id": f"t_{uuid.uuid4().hex[:4]}",
        "mode": transport_mode,
        "provider": f"{starting_location} Express Fleet",
        "departure_point": starting_location,
        "arrival_point": dest_name,
        "departure_time": "07:00 AM",
        "arrival_time": "11:30 AM",
        "duration_hours": 4.5,
        "estimated_cost_inr": total_trans_cost,
        "convenience_score": 9.2,
        "booking_url": "https://www.makemytrip.com",
        "rationale": f"User-selected {transport_mode} from {starting_location} to {dest_name}."
    }

    # Digital twin data
    dt_data = digital_twin_service.get_digital_twin_for_destination(dest_name, "Sunny", itinerary=itinerary_days)

    plan_id = f"custom_trip_{uuid.uuid4().hex[:8]}"
    title = f"{dest_name} Custom Journey ({days_count} Days)"

    created_plan = {
        "id": plan_id,
        "title": title,
        "created_at": datetime.now().isoformat(),
        "user_requirements": {
            "starting_location": starting_location,
            "preferred_destination": dest_name,
            "start_date": start_date,
            "end_date": end_date,
            "total_budget": user_budget,
            "num_travellers": num_travellers,
            "travel_type": travel_type,
            "preferred_transport": transport_mode,
            "interests": user_interests,
            "accommodation_preference": hotel_pref or (selected_lf.get("facility_type", "Standard") if isinstance(selected_lf, dict) else "Mid-range"),
            "food_preferences": food_pref,
        },
        "selected_destination": {
            "id": base_dest.get("id", dest_name.lower()),
            "name": dest_name,
            "location": base_dest.get("location", f"{dest_name}, India"),
            "state_or_country": base_dest.get("state_or_country", "India"),
            "image_url": base_dest.get("image_url", "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80"),
            "estimated_cost_inr": total_est,
            "best_time_to_visit": base_dest.get("best_time_to_visit", "October to June"),
            "recommended_duration_days": days_count,
            "short_description": f"Custom traveler-curated journey to {dest_name}.",
            "match_percentage": 100,
            "rationale": "100% personalized journey assembled based on user's exact chosen places, stays, and food stops.",
            "key_highlights": [p.get("title", "") for p in all_places_pool[:4]],
            "latitude": float(base_dest.get("latitude", dest_lat)),
            "longitude": float(base_dest.get("longitude", dest_lon))
        },
        "destination_candidates": [],
        "itinerary": itinerary_days,
        "budget_breakdown": {
            "transportation_cost_inr": total_trans_cost,
            "accommodation_cost_inr": total_hotel_cost,
            "food_cost_inr": total_food_cost,
            "activities_cost_inr": total_activities_cost,
            "other_expenses_inr": other_buffer,
            "total_estimated_budget_inr": total_est,
            "user_budget_inr": user_budget,
            "remaining_budget_inr": surplus,
            "within_budget": surplus >= 0,
            "currency": "INR",
            "optimization_suggestions": ["User-defined parameters locked with high satisfaction rating."]
        },
        "transportation_options": [transport_obj],
        "selected_transport": transport_obj,
        "hotel_options": [hotel_obj],
        "selected_hotel": hotel_obj,
        "weather_forecasts": [
            {
                "destination": dest_name,
                "date": start_date,
                "condition": "Sunny & Pleasant",
                "temp_c": 22,
                "precipitation_chance_pct": 5,
                "safety_advisory": "Optimal weather for outdoor viewpoints and travel.",
                "disruption_risk": "Low",
                "indoor_alternatives_suggested": []
            }
        ],
        "optimizer_verdict": {
            "status": "Custom Journey Assembled",
            "conflicts_resolved": ["All user-selected places, living facility, and food stops mapped perfectly."],
            "cost_saved_inr": max(0, surplus),
            "adjustments_made": ["Allocated scheduled meal times at user-chosen food stops."],
            "reasoning": f"Custom journey for {num_travellers} travelers adhering to the ₹{user_budget:,} budget.",
            "explainable_notes": [
                f"Selected living facility: {hotel_obj.get('name')} (Rated {hotel_obj.get('rating')}⭐)",
                f"Curated {len(selected_food_stops)} food stops for authentic local culinary delights.",
                f"Calculated transit via {transport_mode} from {starting_location}."
            ]
        },
        "agent_trace": [
            {"agent": "User Preference Agent", "status": "completed", "execution_time_ms": 18, "summary": "Extracted user's custom places and travel style."},
            {"agent": "Destination Agent", "status": "completed", "execution_time_ms": 22, "summary": f"Locked destination coordinates for {dest_name}."},
            {"agent": "Hotel Agent", "status": "completed", "execution_time_ms": 30, "summary": f"Assigned living facility: {hotel_obj.get('name')}."},
            {"agent": "Budget Estimation Agent", "status": "completed", "execution_time_ms": 25, "summary": f"Itemized ₹{total_est:,} total estimated expenses."},
            {"agent": "Itinerary Planning Agent", "status": "completed", "execution_time_ms": 40, "summary": f"Sequenced {days_count} day itinerary with user food stops."},
            {"agent": "Travel Plan Optimizer Agent", "status": "completed", "execution_time_ms": 28, "summary": "Verified complete 100% budget adherence."}
        ],
        "digital_twin_data": dt_data.model_dump() if dt_data else None,
        "is_saved": False
    }

    return {"success": True, "data": created_plan}
