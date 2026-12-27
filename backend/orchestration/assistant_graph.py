import json
import logging
from typing import Dict, Any, Tuple, Optional
from datetime import datetime, timedelta
from backend.services.llm_service import llm_service
from backend.orchestration.workflow import execute_selective_replanning
from backend.services.travel_data import DESTINATIONS_DATA

logger = logging.getLogger("travelmate.assistant")

class AssistantOrchestrator:
    @classmethod
    async def process_chat(
        cls,
        user_message: str,
        current_plan: Optional[Dict[str, Any]] = None
    ) -> Tuple[str, Optional[Dict[str, Any]]]:
        """
        Processes conversational requests with context-awareness of the active trip plan.
        Can execute dynamic trip modifications and return both the natural language reply
        and the updated plan.
        """
        msg_lower = user_message.lower()
        updated_plan = None
        reply = ""
        current_plan = current_plan or {}

        dest_name = current_plan.get("selected_destination", {}).get("name", "your destination")
        budget_info = current_plan.get("budget_breakdown", {})
        current_budget = budget_info.get("user_budget_inr", 25000)

        # 1. Intent: Reduce budget / Cheaper trip
        if any(w in msg_lower for w in ["reduce budget", "cheaper", "lower cost", "cut expenses", "save money", "budget to"]):
            new_budget = max(5000, int(current_budget * 0.75))
            if "to " in msg_lower:
                import re
                m = re.search(r"to\s+(?:rs\.?|inr|₹)?\s*(\d{4,7})", msg_lower)
                if m:
                    new_budget = int(m.group(1))

            updated_plan = await execute_selective_replanning(
                current_plan,
                "budget",
                {"total_budget": new_budget}
            )
            reply = (
                f"I've adjusted your target budget from ₹{current_budget:,} down to ₹{new_budget:,}. "
                f"The Budget Estimation and Optimizer Agents recalculated your accommodation and transport "
                f"to ensure your trip remains within limit without sacrificing safety or core experiences."
            )

        # 2. Intent: Change hotel / Different accommodation
        elif any(w in msg_lower for w in ["change hotel", "different hotel", "switch hotel", "upgrade hotel", "cheaper hotel"]):
            hotel_options = current_plan.get("hotel_options", [])
            current_hotel = current_plan.get("selected_hotel", {})
            
            # Find an alternative hotel
            next_hotel = None
            for h in hotel_options:
                if h.get("id") != current_hotel.get("id"):
                    next_hotel = h
                    break
            
            if next_hotel:
                updated_plan = dict(current_plan)
                updated_plan["selected_hotel"] = next_hotel
                # Recalculate budget
                updated_plan = await execute_selective_replanning(
                    updated_plan,
                    "budget",
                    {}
                )
                reply = (
                    f"I've updated your accommodation to **{next_hotel['name']}** ({next_hotel['tier']} tier, rated {next_hotel['rating']}★). "
                    f"Price per night: ₹{next_hotel['price_per_night_inr']:,}. Total stay cost adjusted to ₹{next_hotel['total_cost_inr']:,}."
                )
            else:
                reply = f"You are currently booked at **{current_hotel.get('name', 'selected hotel')}**. No alternative hotels available in this category for {dest_name}."

        # 3. Intent: Replace outdoor with indoor / Rain contingency
        elif any(w in msg_lower for w in ["indoor", "rain", "bad weather", "replace outdoor", "museum"]):
            updated_plan = await execute_selective_replanning(
                current_plan,
                "weather",
                {"weather_override": "Rain Showers"}
            )
            reply = (
                f"I have activated the Weather and Safety Agent replanning protocol! "
                f"Outdoor beach visits and open-air treks have been replaced with covered cultural landmarks, "
                f"indoor museums, and traditional culinary workshops."
            )

        # 4. Intent: Add more adventure activities
        elif any(w in msg_lower for w in ["more adventure", "adventure activities", "thrill", "water sports", "trek"]):
            itinerary = list(current_plan.get("itinerary", []))
            if itinerary:
                adventure_act = {
                    "id": f"act_adv_{datetime.utcnow().timestamp()}",
                    "title": f"Extreme Ziplining & High Rope Adventure Course in {dest_name}",
                    "time_slot": "Afternoon",
                    "description": "Exhilarating aerial forest canopy zipline with certified safety gear and scenic gorge views.",
                    "category": "Adventure",
                    "estimated_cost_inr": 1200,
                    "duration_hours": 2.5,
                    "location_name": f"{dest_name} Adventure Park",
                    "latitude": current_plan.get("selected_destination", {}).get("latitude", 15.29),
                    "longitude": current_plan.get("selected_destination", {}).get("longitude", 74.12),
                    "opening_hours": "09:00 AM - 05:30 PM",
                    "is_outdoor": True,
                    "rain_alternative": "Indoor Rock Climbing & VR Escape Room",
                    "travel_time_from_prev": "15 mins"
                }
                itinerary[0]["afternoon_activities"].insert(0, adventure_act)
                updated_plan = await execute_selective_replanning(
                    current_plan,
                    "activities",
                    {"itinerary": itinerary}
                )
                reply = (
                    f"Added an exciting adventure activity: **{adventure_act['title']}** to Day 1 afternoon! "
                    f"The Itinerary and Budget agents updated your daily schedule and total activity expenses."
                )

        # 5. Intent: Add one more day to trip
        elif any(w in msg_lower for w in ["add one more day", "add a day", "extend trip", "one more day", "extra day"]):
            user_reqs = dict(current_plan.get("user_requirements", {}))
            end_date_str = user_reqs.get("end_date", "2026-12-05")
            try:
                new_end_date = (datetime.fromisoformat(end_date_str) + timedelta(days=1)).strftime("%Y-%m-%d")
            except Exception:
                new_end_date = "2026-12-06"
            
            user_reqs["end_date"] = new_end_date
            updated_plan = await execute_selective_replanning(
                current_plan,
                "dates",
                {"end_date": new_end_date}
            )
            num_days = len(updated_plan.get("itinerary", []))
            reply = (
                f"I've extended your journey to **{num_days} days** (new return date: {new_end_date}). "
                f"The Hotel, Weather, and Itinerary agents have generated Day {num_days}'s complete schedule "
                f"and updated hotel stay calculations."
            )

        # 6. Intent: Suggest a different or cheaper destination
        elif any(w in msg_lower for w in ["suggest a cheaper destination", "different destination", "change destination", "another place"]):
            current_id = current_plan.get("selected_destination", {}).get("id", "")
            alt_dest = next((d for d in DESTINATIONS_DATA if d["id"] != current_id), DESTINATIONS_DATA[1])
            
            updated_plan = await execute_selective_replanning(
                current_plan,
                "destination",
                {"destination_name": alt_dest["name"]}
            )
            reply = (
                f"I've switched your destination to **{alt_dest['name']}**! "
                f"All 8 agents have collaborated to rebuild your transportation routes, hotel recommendations, "
                f"weather forecast, day-wise schedule, and estimated budget (approx. ₹{alt_dest['estimated_cost_inr']:,})."
            )

        # 7. Intent: Attractions near hotel
        elif any(w in msg_lower for w in ["near hotel", "around hotel", "attractions near", "close to"]):
            hotel_name = current_plan.get("selected_hotel", {}).get("name", "your hotel")
            dyn_acts = await llm_service.generate_dynamic_attractions(dest_name, user_message)
            if dyn_acts:
                bullet_pts = "\n".join([f"{idx+1}. **{a['title']}**: {a.get('description', 'Scenic local experience.')}" for idx, a in enumerate(dyn_acts[:3])])
                reply = (
                    f"Here are top attractions within short transit of **{hotel_name}** in {dest_name}:\n"
                    f"{bullet_pts}\n\n"
                    f"Would you like me to substitute any of these into your itinerary?"
                )
            else:
                reply = (
                    f"Here are top attractions near **{hotel_name}** in {dest_name}:\n"
                    f"1. **{dest_name} Sunset Promenade & Deck**: Scenic walking trail with local artisanal food stalls.\n"
                    f"2. **{dest_name} Cultural Heritage Center**: Historic landmarks and traditional evening performances.\n"
                    f"3. **{dest_name} Local Artisan Bazaar**: Regional handicrafts, authentic fabrics, and spices.\n"
                    f"Would you like me to substitute any of these into your schedule?"
                )

        # 8. General Travel Assistance query
        else:
            # Call LLM if available or give structured assistance
            sys_prompt = f"You are TRAVELMATE AI, an intelligent agentic travel assistant. The traveler is currently planning a trip to {dest_name}."
            llm_text = await llm_service.generate_text(sys_prompt, user_message)
            if llm_text:
                reply = llm_text
            else:
                reply = (
                    f"I'm here to assist with your **{dest_name}** trip! I can help you modify your budget, "
                    f"switch to indoor activities if it rains, add adventure sports, find cheaper hotels, "
                    f"or extend your trip by an extra day. What would you like to adjust?"
                )

        return reply, updated_plan

assistant_orchestrator = AssistantOrchestrator()
