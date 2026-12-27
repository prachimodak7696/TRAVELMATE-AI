import time
import logging
from typing import Dict, Any, List
from datetime import datetime
from backend.models.state import TravelPlanState
from backend.services.travel_data import get_destination_by_id
from backend.services.llm_service import llm_service

logger = logging.getLogger("travelmate.agent.hotel")

class HotelAgent:
    name: str = "Hotel Recommendation Agent"

    @classmethod
    async def run(cls, state: TravelPlanState) -> Dict[str, Any]:
        start_time = time.time()
        logger.info("Executing Hotel Recommendation Agent...")

        user_reqs = state.get("user_requirements", {})
        dest = state.get("selected_destination", {})
        dest_id = dest.get("id", "goa")
        
        pref_tier = str(user_reqs.get("accommodation_preference") or "Mid-range")
        try:
            num_travellers = max(1, int(float(user_reqs.get("num_travellers") or 2)))
        except (TypeError, ValueError):
            num_travellers = 2
        try:
            total_budget = max(0, int(float(user_reqs.get("total_budget") if user_reqs.get("total_budget") not in (None, "") else 25000)))
        except (TypeError, ValueError):
            total_budget = 25000

        # For friends / group backpackers, optimize room sharing (2 rooms for 4-5 friends)
        if user_reqs.get("travel_type") == "Friends" or num_travellers >= 4:
            rooms_needed = max(1, (num_travellers + 2) // 3)
        else:
            rooms_needed = max(1, (num_travellers + 1) // 2)

        # For tight budgets (e.g. <= 22000 for groups), auto-prioritize Budget stays to avoid deficit
        if total_budget <= 22000 and "budget" in str(user_reqs.get("raw_prompt", "")).lower():
            pref_tier = "Budget"
        elif total_budget <= 22000 and pref_tier == "Mid-range":
            pref_tier = "Budget"

        start_str = user_reqs.get("start_date", "2026-12-01")
        end_str = user_reqs.get("end_date", "2026-12-05")
        try:
            d1 = datetime.fromisoformat(start_str)
            d2 = datetime.fromisoformat(end_str)
            days_span = max(1, (d2 - d1).days)
            # A 3-day trip requires 2 hotel nights
            nights = max(1, days_span - 1 if days_span >= 3 else days_span)
        except Exception:
            nights = 2

        dest_data = get_destination_by_id(dest_id) or dest or {}
        dest_display_name = dest.get("name") or dest_data.get("name") or dest_id.replace("_", " ").title()
        raw_hotels = dest_data.get("hotels", []) or dest.get("hotels", [])

        # If destination has no static hotels, dynamically generate authentic accommodations
        if not raw_hotels and llm_service.is_active:
            dyn_stays = await llm_service.generate_dynamic_stays(dest_display_name)
            if dyn_stays:
                raw_hotels = dyn_stays

        # Fallback to curated/synthesized living facilities if LLM returned none or failed
        if not raw_hotels:
            from backend.services.journey_service import get_living_facilities_for_destination
            raw_hotels = get_living_facilities_for_destination(dest_display_name)

        hotel_options: List[Dict[str, Any]] = []
        for idx, h in enumerate(raw_hotels):
            if not isinstance(h, dict):
                continue
            try:
                raw_price = h.get("price_per_night_inr")
                price_per_night = max(500, int(float(raw_price))) if raw_price not in (None, "") else 3200
            except (TypeError, ValueError):
                price_per_night = 3200
            try:
                rating = float(h.get("rating") if h.get("rating") not in (None, "") else 4.4)
            except (TypeError, ValueError):
                rating = 4.4

            tier = str(h.get("tier") or h.get("facility_type") or "Mid-range").strip() or "Mid-range"
            total_cost = price_per_night * nights * rooms_needed
            hotel_options.append({
                **h,
                "id": str(h.get("id") or f"hotel_{idx + 1}"),
                "name": str(h.get("name") or f"{dest_display_name} Stay {idx + 1}"),
                "tier": tier,
                "rating": rating,
                "price_per_night_inr": price_per_night,
                "total_cost_inr": total_cost,
                "nights_count": nights,
                "rooms_count": rooms_needed,
                "is_simulated": True
            })

        selected_hotel = None
        decision_source = "Rule Engine"

        # 1. Try LLM decision-making
        llm_decision = await llm_service.decide_hotel(user_reqs, dest_display_name, hotel_options)
        if llm_decision and llm_decision.get("selected_hotel_id"):
            chosen_id = str(llm_decision["selected_hotel_id"]).lower()
            for h in hotel_options:
                if h.get("id", "").lower() == chosen_id or chosen_id in h.get("id", "").lower():
                    selected_hotel = dict(h)
                    if llm_decision.get("decision_rationale"):
                        selected_hotel["rationale"] = llm_decision["decision_rationale"]
                    decision_source = "Groq Real-Time LLM"
                    break

        # 2. Heuristic fallback by preferred tier
        if not selected_hotel:
            pref_lower = str(pref_tier or "mid-range").lower()
            for h in hotel_options:
                h_tier = str(h.get("tier") or "").lower()
                if h_tier == pref_lower or pref_lower.split("/")[0].strip() in h_tier:
                    selected_hotel = dict(h)
                    break

        if not selected_hotel and hotel_options:
            selected_hotel = dict(hotel_options[min(1, len(hotel_options) - 1)])

        # 3. Guaranteed safe fallback if no options were available at all
        if not selected_hotel:
            fallback_price = 2800
            selected_hotel = {
                "id": f"hotel_fallback_{dest_id}",
                "name": f"{dest_display_name} Central Heritage Stay",
                "tier": str(pref_tier or "Mid-range"),
                "rating": 4.3,
                "price_per_night_inr": fallback_price,
                "total_cost_inr": fallback_price * nights * rooms_needed,
                "nights_count": nights,
                "rooms_count": rooms_needed,
                "location": dest_display_name,
                "amenities": ["Wi-Fi", "Breakfast", "24/7 Front Desk"],
                "is_simulated": True
            }
            hotel_options = [selected_hotel]

        duration = round((time.time() - start_time) * 1000, 2)
        trace_item = {
            "agent": cls.name,
            "status": "Completed",
            "execution_time_ms": duration,
            "summary": (
                f"Selected {selected_hotel.get('tier', 'Mid-range')} hotel "
                f"'{selected_hotel.get('name', 'Curated Stay')}' "
                f"({nights} nights, {rooms_needed} room(s)) for "
                f"₹{int(selected_hotel.get('total_cost_inr', 0)):,} via {decision_source}."
            )
        }

        return {
            "hotel_options": hotel_options,
            "selected_hotel": selected_hotel,
            "agent_trace": [trace_item]
        }
