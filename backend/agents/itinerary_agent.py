import time
import logging
from typing import Dict, Any, List
from datetime import datetime
from backend.models.state import TravelPlanState
from backend.services.travel_data import get_destination_by_id
from backend.services.llm_service import llm_service
from backend.services.providers_service import providers_service
from backend.services.itinerary_pipeline import build_non_repeating_itinerary

logger = logging.getLogger("travelmate.agent.itinerary")


class ItineraryAgent:
    name: str = "Itinerary Planning Agent"

    @classmethod
    async def run(cls, state: TravelPlanState) -> Dict[str, Any]:
        start_time = time.time()
        logger.info("Executing Itinerary Planning Agent...")

        user_reqs = state.get("user_requirements", {})
        dest = state.get("selected_destination", {})
        dest_id = dest.get("id", "goa")

        start_str = user_reqs.get("start_date", "2026-12-01")
        end_str = user_reqs.get("end_date", "2026-12-05")
        try:
            start_dt = datetime.fromisoformat(start_str)
            end_dt = datetime.fromisoformat(end_str)
            num_days = max(1, (end_dt - start_dt).days)
        except Exception:
            num_days = 4

        dest_data = get_destination_by_id(dest_id) or dest or {}
        d_name = str(dest.get("name") or dest_data.get("name") or "Destination")
        from backend.services.journey_service import resolve_coordinates

        fallback_lat, fallback_lon = resolve_coordinates(d_name)
        try:
            d_lat = float(dest.get("latitude") or dest_data.get("latitude") or fallback_lat)
            d_lon = float(dest.get("longitude") or dest_data.get("longitude") or fallback_lon)
        except (TypeError, ValueError):
            d_lat, d_lon = fallback_lat, fallback_lon

        # Priority 1: User-selected attractions if explicitly provided
        user_selected_attractions = (
            user_reqs.get("selected_attractions")
            or user_reqs.get("selected_places")
            or []
        )
        raw_attractions: List[Dict[str, Any]] = []
        if isinstance(user_selected_attractions, list) and user_selected_attractions:
            raw_attractions.extend(
                [a if isinstance(a, dict) else {"title": str(a)} for a in user_selected_attractions]
            )

        # Priority 2: Curated destination attractions
        static_attractions = dest_data.get("attractions", []) or dest.get("attractions", [])
        if static_attractions:
            raw_attractions.extend(static_attractions)

        # Priority 3: Real provider discovery (Google Places / OSM Nominatim) for dynamic/uncatalogued cities
        if len(raw_attractions) < num_days * 2:
            interests = user_reqs.get("interests") or []
            cat = "historical" if any("hist" in str(i).lower() for i in interests) else (
                "nature" if any("nature" in str(i).lower() or "mountain" in str(i).lower() for i in interests) else "tourist_attraction"
            )
            disc = await providers_service.discover_places(
                destination=d_name,
                category=cat,
                lat=d_lat,
                lon=d_lon,
                radius_meters=15000,
                limit=max(6, num_days * 3),
            )
            for p in disc.get("places", []):
                raw_attractions.append({
                    **p,
                    "title": p.get("name"),
                    "estimated_cost_inr": 150,
                    "duration_hours": 2.0,
                    "location_name": p.get("address") or d_name,
                })

        # Priority 4: Groq LLM dynamic attractions (only if still insufficient for requested days)
        if len(raw_attractions) < num_days * 3 and llm_service.is_active:
            existing_titles = [
                str(a.get("title") or a.get("name") or "").strip()
                for a in raw_attractions
                if isinstance(a, dict) and (a.get("title") or a.get("name"))
            ]
            needed = min(12, max(4, num_days * 3 - len(existing_titles)))
            dyn_attractions = await llm_service.generate_dynamic_attractions(
                destination=d_name,
                query=f"distinct top sightseeing attractions for {num_days} days without repeating earlier days",
                total_days=num_days,
                exclude_places=existing_titles,
                interests=user_reqs.get("interests"),
                count=needed,
                center_lat=d_lat,
                center_lon=d_lon,
            )
            if dyn_attractions:
                for a in dyn_attractions:
                    if isinstance(a, dict):
                        raw_attractions.append({
                            **a,
                            "data_source": f"Groq LLM ({llm_service.last_model_used or 'LLM'})",
                            "data_status": "ESTIMATED DATA",
                        })

        # Priority 5: Deterministic regional fallback if both external APIs and LLM returned nothing
        if not raw_attractions:
            raw_attractions = [
                {
                    "id": f"attr_gen_{dest_id}_1",
                    "title": f"{d_name} Heritage & Scenic Landmark",
                    "category": "Sightseeing",
                    "time_slot": "Morning",
                    "duration_hours": 2.0,
                    "estimated_cost_inr": 150,
                    "location_name": f"Central {d_name}",
                    "latitude": d_lat,
                    "longitude": d_lon,
                    "description": f"Morning sightseeing and local heritage orientation in {d_name}.",
                    "is_outdoor": True,
                    "rain_alternative": f"{d_name} Local Cultural Museum",
                    "data_source": "Fallback Regional Synthesizer",
                    "data_status": "ESTIMATED DATA",
                },
                {
                    "id": f"attr_gen_{dest_id}_2",
                    "title": f"{d_name} Culinary & Market Square",
                    "category": "Food",
                    "time_slot": "Afternoon",
                    "duration_hours": 2.0,
                    "estimated_cost_inr": 350,
                    "location_name": f"{d_name} Bazaar",
                    "latitude": round(d_lat + 0.012, 4),
                    "longitude": round(d_lon + 0.012, 4),
                    "description": f"Regional cuisine sampling and local artisan market stroll in {d_name}.",
                    "is_outdoor": False,
                    "data_source": "Fallback Regional Synthesizer",
                    "data_status": "ESTIMATED DATA",
                },
                {
                    "id": f"attr_gen_{dest_id}_3",
                    "title": f"{d_name} Sunset Viewpoint Promenade",
                    "category": "Nature",
                    "time_slot": "Evening",
                    "duration_hours": 1.5,
                    "estimated_cost_inr": 100,
                    "location_name": f"{d_name} Overlook",
                    "latitude": round(d_lat - 0.012, 4),
                    "longitude": round(d_lon + 0.01, 4),
                    "description": f"Relaxed evening panorama and photography at {d_name}.",
                    "is_outdoor": True,
                    "rain_alternative": f"{d_name} Indoor Artisan Lounge",
                    "data_source": "Fallback Regional Synthesizer",
                    "data_status": "ESTIMATED DATA",
                },
            ]

        weather_forecasts = state.get("weather_forecasts", [])
        selected_restaurants = state.get("selected_restaurants") or []
        try:
            num_pax = max(1, int(float(user_reqs.get("num_travellers") or 2)))
        except (TypeError, ValueError):
            num_pax = 2

        days_itinerary, meta = build_non_repeating_itinerary(
            dest_name=d_name,
            center_lat=d_lat,
            center_lon=d_lon,
            start_date_str=start_str,
            num_days=num_days,
            raw_places=raw_attractions,
            weather_forecasts=weather_forecasts,
            food_stops=selected_restaurants,
            num_travellers=num_pax,
            interests=user_reqs.get("interests"),
        )

        duration = round((time.time() - start_time) * 1000, 2)
        notice_suffix = (
            f" Note: {meta['insufficient_attractions_notice']}"
            if meta.get("insufficient_attractions_notice")
            else ""
        )
        trace_item = {
            "agent": cls.name,
            "status": "Completed",
            "execution_time_ms": duration,
            "summary": (
                f"Generated {num_days}-day geo-clustered itinerary with {meta['unique_attractions_count']} "
                f"unique attractions (removed {meta['duplicates_removed']} duplicates).{notice_suffix}"
            ),
        }

        return {
            "itinerary": days_itinerary,
            "agent_trace": [trace_item],
        }
