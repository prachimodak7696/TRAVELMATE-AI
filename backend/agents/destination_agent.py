import time
import logging
from typing import Dict, Any, List
from backend.models.state import TravelPlanState
from backend.services.travel_data import (
    search_destinations_by_interests,
    get_destination_by_id,
    register_dynamic_destination,
    DESTINATIONS_DATA
)
from backend.services.llm_service import llm_service

logger = logging.getLogger("travelmate.agent.destination")

class DestinationAgent:
    name: str = "Destination Recommendation Agent"

    @classmethod
    async def run(cls, state: TravelPlanState) -> Dict[str, Any]:
        start_time = time.time()
        logger.info("Executing Destination Recommendation Agent...")

        user_reqs = state.get("user_requirements", {})
        preferred_dest = user_reqs.get("preferred_destination")
        interests = user_reqs.get("interests") or ["Nature", "Culture"]
        try:
            budget = max(0, int(float(user_reqs.get("total_budget") if user_reqs.get("total_budget") not in (None, "") else 25000)))
        except (TypeError, ValueError):
            budget = 25000

        ranked_candidates = search_destinations_by_interests(interests, budget)

        selected_dest = None
        decision_source = "Rule Engine"

        # 1. If user explicitly provided a destination
        if preferred_dest and str(preferred_dest).strip() and str(preferred_dest).lower() not in ["null", "none", "any"]:
            clean_pref = str(preferred_dest).strip()
            dest_obj = get_destination_by_id(clean_pref)

            # If not in local static database, dynamically generate it using Groq!
            if not dest_obj and llm_service.is_active:
                logger.info(f"Generating dynamic destination profile for '{clean_pref}' via Groq...")
                dyn_dest = await llm_service.generate_destination_profile(clean_pref, interests)
                if isinstance(dyn_dest, dict):
                    from backend.services.journey_service import resolve_coordinates
                    lat, lon = resolve_coordinates(clean_pref)
                    try:
                        dyn_lat = float(dyn_dest.get("latitude")) if dyn_dest.get("latitude") not in (None, "") else lat
                        dyn_lon = float(dyn_dest.get("longitude")) if dyn_dest.get("longitude") not in (None, "") else lon
                    except (TypeError, ValueError):
                        dyn_lat, dyn_lon = lat, lon
                    normalized_dyn = {
                        **dyn_dest,
                        "id": str(dyn_dest.get("id") or clean_pref.lower().replace(" ", "_")),
                        "name": str(dyn_dest.get("name") or clean_pref.title()),
                        "location": str(dyn_dest.get("location") or dyn_dest.get("state_or_country") or clean_pref.title()),
                        "state_or_country": str(dyn_dest.get("state_or_country") or clean_pref.title()),
                        "latitude": dyn_lat,
                        "longitude": dyn_lon,
                        "attractions": dyn_dest.get("attractions") if isinstance(dyn_dest.get("attractions"), list) else [],
                        "hotels": dyn_dest.get("hotels") if isinstance(dyn_dest.get("hotels"), list) else [],
                        "tags": dyn_dest.get("tags") if isinstance(dyn_dest.get("tags"), list) else interests,
                    }
                    dest_obj = register_dynamic_destination(normalized_dyn)
                    decision_source = "Groq Real-Time Generation"

            if not dest_obj:
                from backend.services.providers_service import providers_service
                geo = await providers_service.geocode_location(clean_pref)
                lat = float(geo.get("latitude") or 18.5)
                lon = float(geo.get("longitude") or 73.8)
                dest_obj = {
                    "id": clean_pref.lower().replace(" ", "_"),
                    "name": clean_pref.title(),
                    "location": geo.get("address") or clean_pref.title(),
                    "state_or_country": clean_pref.title(),
                    "image_url": "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=1200&q=80",
                    "estimated_cost_inr": budget,
                    "best_time_to_visit": "October to March",
                    "recommended_duration_days": 3,
                    "short_description": f"Curated trip to {clean_pref.title()} tailored for {user_reqs.get('travel_type', 'Travelers')}.",
                    "tags": interests,
                    "latitude": lat,
                    "longitude": lon,
                    "data_status": geo.get("data_status", "ESTIMATED DATA"),
                    "data_source": geo.get("data_source", "Geocoder"),
                    "key_highlights": [f"Explore {clean_pref.title()} sights", "Local food discovery", "Cultural landmarks"],
                    "attractions": [],
                    "hotels": []
                }
                register_dynamic_destination(dest_obj)

            # Generate personalized AI rationale
            if llm_service.is_active:
                rationale = await llm_service.generate_destination_rationale(dest_obj, user_reqs)
                decision_source = "Groq Real-Time LLM"
            else:
                rationale = f"Selected {dest_obj.get('name', clean_pref.title())} based on your travel interests in {', '.join(interests)}."

            selected_dest = {
                **dest_obj,
                "name": str(dest_obj.get("name") or clean_pref.title()),
                "match_percentage": 98,
                "rationale": rationale
            }
        else:
            # 2. Invoke LLM for intelligent decision-making if available
            llm_decision = await llm_service.decide_destination(user_reqs, ranked_candidates)
            if llm_decision and llm_decision.get("selected_destination_id"):
                chosen_id = str(llm_decision["selected_destination_id"]).lower()
                for cand in ranked_candidates:
                    if cand.get("id", "").lower() == chosen_id or chosen_id in cand.get("id", "").lower():
                        selected_dest = dict(cand)
                        selected_dest["match_percentage"] = llm_decision.get("match_percentage", 96)
                        selected_dest["rationale"] = llm_decision.get("rationale", cand.get("rationale", ""))
                        decision_source = "Groq Real-Time LLM"
                        break

            # 3. Fallback to top-ranked candidate if LLM didn't select or is offline
            if not selected_dest and ranked_candidates:
                selected_dest = ranked_candidates[0]

        if not selected_dest:
            selected_dest = dict(DESTINATIONS_DATA[0])
            selected_dest.setdefault("match_percentage", 90)

        duration = round((time.time() - start_time) * 1000, 2)
        trace_item = {
            "agent": cls.name,
            "status": "Completed",
            "execution_time_ms": duration,
            "summary": f"Selected {selected_dest.get('name', 'Destination')} ({selected_dest.get('match_percentage', 95)}% match, decided via {decision_source}) with {len(ranked_candidates)} evaluated candidates."
        }

        return {
            "selected_destination": selected_dest,
            "destination_candidates": ranked_candidates[:4],
            "agent_trace": [trace_item]
        }
