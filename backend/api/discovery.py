"""
REST API Router for Destination Discovery, Nearby Places, Hotels, Restaurants, and Road Routing.
"""

from typing import Any, Dict, List, Optional, Tuple
from fastapi import APIRouter, Body, HTTPException, Query

from backend.services.providers_service import providers_service
from backend.services.llm_service import llm_service

router = APIRouter(prefix="/api", tags=["Discovery & Routing"])


@router.get("/discovery/search")
async def search_destination_places(
    destination: str = Query(..., min_length=1),
    category: str = Query("tourist_attraction"),
    query: Optional[str] = Query(None),
    radius_meters: int = Query(10000, ge=250, le=50000),
    limit: int = Query(12, ge=1, le=30),
):
    """Searches places around a destination using configured live providers (Google Places / OSM)."""
    res = await providers_service.discover_places(
        destination=destination,
        category=category,
        query=query,
        radius_meters=radius_meters,
        limit=limit,
    )
    return {"success": res.get("data_status") != "UNAVAILABLE", "data": res}


@router.get("/discovery/nearby")
async def discover_nearby(
    destination: Optional[str] = Query(None),
    lat: Optional[float] = Query(None, ge=-90.0, le=90.0),
    lon: Optional[float] = Query(None, ge=-180.0, le=180.0),
    category: str = Query("tourist_attraction"),
    query: Optional[str] = Query(None),
    radius_meters: int = Query(5000, ge=250, le=50000),
    limit: int = Query(12, ge=1, le=30),
):
    """Location-aware discovery around destination center, attraction, hotel, or GPS coordinates."""
    if not destination and (lat is None or lon is None):
        raise HTTPException(
            status_code=400,
            detail="Either destination or both lat and lon coordinates are required.",
        )
    res = await providers_service.discover_places(
        destination=destination,
        category=category,
        query=query,
        lat=lat,
        lon=lon,
        radius_meters=radius_meters,
        limit=limit,
    )
    return {"success": res.get("data_status") != "UNAVAILABLE", "data": res}


@router.get("/discovery/hotels")
async def discover_hotels(
    destination: str = Query(..., min_length=1),
    budget_max_per_night: Optional[int] = Query(None, ge=0),
    tier_preference: Optional[str] = Query(None),
    radius_meters: int = Query(12000, ge=500, le=50000),
    limit: int = Query(10, ge=1, le=25),
):
    """Discovers hotels via Amadeus / Google Places / OSM without fabricating prices or availability."""
    res = await providers_service.discover_hotels(
        destination=destination,
        budget_max_per_night=budget_max_per_night,
        tier_preference=tier_preference,
        radius_meters=radius_meters,
        limit=limit,
    )
    return {"success": len(res.get("hotels", [])) > 0, "data": res}


@router.get("/discovery/restaurants")
async def discover_restaurants(
    destination: Optional[str] = Query(None),
    lat: Optional[float] = Query(None, ge=-90.0, le=90.0),
    lon: Optional[float] = Query(None, ge=-180.0, le=180.0),
    dietary: Optional[str] = Query(None),
    radius_meters: int = Query(8000, ge=250, le=50000),
    limit: int = Query(12, ge=1, le=25),
):
    """Discovers restaurants via Google Places / OSM with optional dietary filter and distance."""
    if not destination and (lat is None or lon is None):
        raise HTTPException(
            status_code=400,
            detail="Either destination or both lat and lon coordinates are required.",
        )
    res = await providers_service.discover_restaurants(
        destination=destination,
        lat=lat,
        lon=lon,
        dietary=dietary,
        radius_meters=radius_meters,
        limit=limit,
    )
    return {"success": len(res.get("restaurants", [])) > 0, "data": res}


@router.post("/routing/directions")
async def get_road_directions(payload: Dict[str, Any] = Body(...)):
    """Computes road distances and travel times across ordered waypoints via Google / OSRM / Haversine."""
    raw_wps = payload.get("waypoints") or []
    travel_mode = str(payload.get("travel_mode") or "car")
    if not isinstance(raw_wps, list) or len(raw_wps) < 2:
        raise HTTPException(status_code=400, detail="At least 2 waypoints are required for routing.")

    resolved_wps: List[Tuple[float, float, str]] = []
    for idx, wp in enumerate(raw_wps):
        if isinstance(wp, dict):
            lat = wp.get("latitude") or wp.get("lat")
            lon = wp.get("longitude") or wp.get("lng")
            label = str(wp.get("title") or wp.get("name") or f"Stop {idx + 1}")
            if lat is not None and lon is not None:
                resolved_wps.append((float(lat), float(lon), label))
                continue
            geo = await providers_service.geocode_location(label)
        else:
            label = str(wp)
            geo = await providers_service.geocode_location(label)
        if geo.get("latitude") is None or geo.get("longitude") is None:
            raise HTTPException(status_code=400, detail=f"Could not geocode waypoint '{label}'.")
        resolved_wps.append((float(geo["latitude"]), float(geo["longitude"]), label))

    res = await providers_service.calculate_road_route(resolved_wps, travel_mode=travel_mode)
    return {"success": True, "data": res}


@router.post("/llm/dynamic-places")
async def generate_dynamic_day_places(payload: Dict[str, Any] = Body(...)):
    """
    Uses Groq LLM with variable trip inputs (destination, day_number, total_days,
    exclude_places, interests, budget_per_activity_inr, time_of_day, count) to generate
    fresh, non-repeating sightseeing places for any requested itinerary day.
    """
    destination = str(payload.get("destination") or "").strip()
    if not destination:
        raise HTTPException(status_code=400, detail="Field 'destination' is required.")

    if not llm_service.is_active:
        raise HTTPException(
            status_code=503,
            detail="Groq LLM service is unavailable. Verify GROQ_API_KEY in backend .env.",
        )

    day_number = payload.get("day_number")
    total_days = payload.get("total_days")
    exclude_places = payload.get("exclude_places") or []
    interests = payload.get("interests") or []
    budget_cap = payload.get("budget_per_activity_inr")
    time_of_day = str(payload.get("time_of_day") or "All")
    query = str(payload.get("query") or f"unique sightseeing places in {destination}").strip()
    try:
        count = max(1, min(12, int(payload.get("count") or 3)))
    except (TypeError, ValueError):
        count = 3
    try:
        temperature = max(0.0, min(1.2, float(payload.get("temperature") or 0.65)))
    except (TypeError, ValueError):
        temperature = 0.65

    geo = await providers_service.geocode_location(destination)
    c_lat = geo.get("latitude")
    c_lon = geo.get("longitude")
    if c_lat is None or c_lon is None:
        from backend.services.journey_service import resolve_coordinates
        c_lat, c_lon = resolve_coordinates(destination)

    places = await llm_service.generate_dynamic_attractions(
        destination=destination,
        query=query,
        day_number=int(day_number) if day_number is not None else None,
        total_days=int(total_days) if total_days is not None else None,
        exclude_places=[str(x) for x in exclude_places if str(x).strip()],
        interests=[str(x) for x in interests if str(x).strip()],
        budget_per_activity_inr=int(budget_cap) if budget_cap is not None else None,
        time_of_day=time_of_day,
        count=count,
        center_lat=float(c_lat) if c_lat is not None else None,
        center_lon=float(c_lon) if c_lon is not None else None,
        temperature=temperature,
    )

    if not places and llm_service.last_status in ("UNAVAILABLE", "UNAUTHORIZED"):
        raise HTTPException(
            status_code=503 if llm_service.last_status == "UNAVAILABLE" else 401,
            detail=llm_service.last_error or "Groq dynamic place generation failed.",
        )

    # Ensure every place carries valid destination-anchored coordinates
    from backend.services.providers_service import haversine_km
    for idx, p in enumerate(places):
        try:
            plat = float(p.get("latitude"))
            plon = float(p.get("longitude"))
            if haversine_km(float(c_lat), float(c_lon), plat, plon) > 60.0:
                raise ValueError("out of bounds")
        except (TypeError, ValueError):
            offset = (idx + 1) * 0.011
            p["latitude"] = round(float(c_lat) + (offset if idx % 2 == 0 else -offset), 5)
            p["longitude"] = round(float(c_lon) + (offset * 0.8 if idx % 3 == 0 else -offset * 0.6), 5)

    return {
        "success": True,
        "data": {
            "destination": destination,
            "day_number": day_number,
            "total_days": total_days,
            "excluded_count": len(exclude_places),
            "places": places,
            "model_used": llm_service.last_model_used,
            "latency_ms": llm_service.last_latency_ms,
            "data_source": f"Groq LLM ({llm_service.last_model_used or 'configured'})",
            "data_status": "ESTIMATED DATA",
        },
    }


@router.post("/llm/dynamic-generate")
async def generate_dynamic_variable_endpoint(payload: Dict[str, Any] = Body(...)):
    """
    Flexible Groq dynamic output API driven by caller-supplied variables.
    Produces variable structured JSON outputs based on task + variables.
    """
    task = str(payload.get("task") or "").strip()
    variables = payload.get("variables")
    if not task:
        raise HTTPException(status_code=400, detail="Field 'task' is required.")
    if not isinstance(variables, dict) or not variables:
        raise HTTPException(status_code=400, detail="Field 'variables' must be a non-empty JSON object.")
    if not llm_service.is_active:
        raise HTTPException(
            status_code=503,
            detail="Groq LLM service is unavailable. Verify GROQ_API_KEY in backend .env.",
        )

    output_fields = payload.get("output_fields")
    if output_fields is not None and not isinstance(output_fields, list):
        raise HTTPException(status_code=400, detail="Field 'output_fields' must be a list of strings.")
    try:
        temperature = max(0.0, min(1.2, float(payload.get("temperature") or 0.65)))
    except (TypeError, ValueError):
        temperature = 0.65
    try:
        max_tokens = max(150, min(4000, int(payload.get("max_tokens") or 1800)))
    except (TypeError, ValueError):
        max_tokens = 1800

    output = await llm_service.generate_dynamic_variable_output(
        task=task,
        variables=variables,
        output_fields=[str(f) for f in output_fields] if output_fields else None,
        temperature=temperature,
        max_tokens=max_tokens,
    )
    if output is None:
        raise HTTPException(
            status_code=503 if llm_service.last_status != "UNAUTHORIZED" else 401,
            detail=llm_service.last_error or "Groq dynamic generation returned no output.",
        )

    return {
        "success": True,
        "data": {
            "task": task,
            "variables": variables,
            "output": output,
            "model_used": llm_service.last_model_used,
            "latency_ms": llm_service.last_latency_ms,
            "data_status": "LIVE DATA",
            "data_source": f"Groq LLM ({llm_service.last_model_used or 'configured'})",
        },
    }
