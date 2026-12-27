import time
import logging
from typing import Dict, Any, List
from backend.models.state import TravelPlanState
from backend.services.providers_service import providers_service
from backend.services.journey_service import get_food_stops_for_destination, resolve_coordinates
from backend.services.llm_service import llm_service

logger = logging.getLogger("travelmate.agent.restaurant")


class RestaurantAgent:
    name: str = "Restaurant Discovery Agent"

    @classmethod
    async def run(cls, state: TravelPlanState) -> Dict[str, Any]:
        start_time = time.time()
        logger.info("Executing Restaurant Discovery Agent...")

        user_reqs = state.get("user_requirements", {})
        dest = state.get("selected_destination", {})
        dest_name = str(dest.get("name") or user_reqs.get("preferred_destination") or "Goa")
        d_lat = dest.get("latitude")
        d_lon = dest.get("longitude")
        if d_lat is None or d_lon is None:
            d_lat, d_lon = resolve_coordinates(dest_name)

        dietary = (
            user_reqs.get("food_preferences")
            or user_reqs.get("dietary_preference")
            or user_reqs.get("additional_requirements")
        )
        dietary_clean = str(dietary).strip() if dietary and ("veg" in str(dietary).lower() or "jain" in str(dietary).lower() or "halal" in str(dietary).lower()) else None

        # 1. Try Live Provider (Google Places or OpenStreetMap Nominatim)
        live_res = await providers_service.discover_restaurants(
            destination=dest_name,
            lat=float(d_lat),
            lon=float(d_lon),
            dietary=dietary_clean,
            radius_meters=10000,
            limit=8,
        )
        restaurants: List[Dict[str, Any]] = live_res.get("restaurants", [])
        data_status = live_res.get("data_status", "UNAVAILABLE")
        data_source = live_res.get("data_source", "None")

        # 2. Fallback to Groq dynamic food recommendations or local curated catalog (never disguised as live)
        if not restaurants and llm_service.is_active:
            dyn_food = await llm_service.generate_dynamic_food_recommendations(
                dest_name,
                dietary_clean or "top local cuisine",
                is_veg=bool(dietary_clean and "veg" in dietary_clean.lower()),
            )
            if dyn_food:
                restaurants = [
                    {
                        **f,
                        "data_source": f"Groq LLM ({llm_service.last_model_used or 'LLM'})",
                        "data_status": "ESTIMATED DATA",
                    }
                    for f in dyn_food
                    if isinstance(f, dict)
                ]
                data_status = "ESTIMATED DATA"
                data_source = "Groq LLM Discovery"

        if not restaurants:
            curated = get_food_stops_for_destination(dest_name)
            restaurants = [
                {**c, "data_source": "Curated Local Catalog", "data_status": "SIMULATED DATA"}
                for c in curated
            ]
            data_status = "SIMULATED DATA"
            data_source = "Curated Local Catalog"

        duration = round((time.time() - start_time) * 1000, 2)
        trace_item = {
            "agent": cls.name,
            "status": "Completed",
            "execution_time_ms": duration,
            "data_status": data_status,
            "summary": (
                f"Discovered {len(restaurants)} dining option(s) in {dest_name} "
                f"via {data_source} [{data_status}]."
            ),
        }

        return {
            "restaurant_options": restaurants,
            "selected_restaurants": restaurants[:4],
            "agent_trace": [trace_item],
        }
