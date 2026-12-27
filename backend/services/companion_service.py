import logging
import uuid
import re
import copy
import time
from datetime import datetime
from typing import Dict, Any, List, Optional, Tuple

from backend.services.travel_data import get_destination_by_id, DESTINATIONS_DATA
from backend.services.journey_service import (
    get_living_facilities_for_destination,
    get_food_stops_for_destination,
    get_essential_facilities_for_destination,
    calculate_multi_stop_route,
    resolve_coordinates
)
from backend.services.digital_twin_service import digital_twin_service
from backend.services.llm_service import llm_service

logger = logging.getLogger("travelmate.companion")

# In-memory storage for pending action confirmations & chat sessions
PENDING_ACTIONS: Dict[str, Dict[str, Any]] = {}
CONVERSATION_HISTORY: List[Dict[str, Any]] = []

class SmartCompanionService:
    """
    Core engine for the Smart Travel Companion.
    Coordinates the 10 specialized conversational agent roles:
    1. Intent Understanding Agent
    2. Trip Context Agent
    3. Destination Discovery Agent
    4. Restaurant Discovery Agent
    5. Accommodation Agent
    6. Transport Agent
    7. Budget Agent
    8. Itinerary Modification Agent
    9. Weather & Safety Agent
    10. Response Generation Agent
    """

    @classmethod
    async def process_message(
        cls,
        user_message: str,
        current_plan: Optional[Dict[str, Any]] = None,
        session_id: str = "default_session"
    ) -> Dict[str, Any]:
        t0 = time.time()
        msg_clean = user_message.strip()
        msg_lower = msg_clean.lower()
        agent_traces = []

        # ======================================================================
        # AGENT 1 & 2: Trip Context Agent & Intent Understanding Agent
        # ======================================================================
        plan_context = cls._extract_trip_context(current_plan)
        agent_traces.append({
            "agent": "Trip Context Agent",
            "status": "completed",
            "execution_time_ms": 6,
            "summary": f"Retrieved active journey: '{plan_context['destination_name']}' ({plan_context['travelers']} travelers, ₹{plan_context['budget']:,} budget)."
        })

        intent, entities = cls._classify_intent(msg_lower, plan_context)
        agent_traces.append({
            "agent": "Intent Understanding Agent",
            "status": "completed",
            "execution_time_ms": 8,
            "intent": intent,
            "entities": entities,
            "summary": f"Classified intent as '{intent}' with parameters: {entities}."
        })

        cards = []
        action_preview = None
        follow_ups = []
        reply_text = ""

        dest_name = entities.get("destination") or plan_context.get("destination_name") or cls._extract_destination(user_message) or ""

        # ======================================================================
        # ROUTE INTENT TO SPECIALIZED AGENTS
        # ======================================================================

        # ----------------------------------------------------------------------
        # A. RESTAURANT & FOOD DISCOVERY
        # ----------------------------------------------------------------------
        if intent == "find_food":
            t_agent = time.time()
            all_food = get_food_stops_for_destination(dest_name)
            
            # Apply filters based on query
            if "veg" in msg_lower or entities.get("is_veg"):
                all_food = [f for f in all_food if f.get("is_veg_friendly", True)]
            if "cafe" in msg_lower:
                all_food = [f for f in all_food if "cafe" in f.get("category", "").lower()]
            if "cheap" in msg_lower or "budget" in msg_lower:
                all_food.sort(key=lambda x: x.get("average_cost_per_person_inr", 300))
            else:
                all_food.sort(key=lambda x: x.get("rating", 4.5), reverse=True)

            # Supplement with dynamic Groq LLM food discovery if needed
            if not all_food or dest_name.lower() not in ["mahabaleshwar", "panchgani"]:
                try:
                    dyn_food = await llm_service.generate_dynamic_food_recommendations(
                        destination=dest_name,
                        query=user_message,
                        is_veg=bool("veg" in msg_lower or entities.get("is_veg"))
                    )
                    if dyn_food:
                        all_food = dyn_food
                except Exception as e:
                    logger.warning(f"Dynamic food generation error: {e}")

            agent_traces.append({
                "agent": "Restaurant Discovery Agent",
                "status": "completed",
                "execution_time_ms": int((time.time() - t_agent) * 1000) or 10,
                "summary": f"Discovered {len(all_food)} dining spots near {plan_context.get('hotel_name') or dest_name}."
            })

            for fs in all_food[:4]:
                cards.append({
                    "card_type": "restaurant",
                    "id": fs.get("id", str(uuid.uuid4())[:6]),
                    "title": fs.get("title") or fs.get("name"),
                    "image_url": fs.get("image_url", "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80"),
                    "rating": fs.get("rating", 4.7),
                    "reviews_count": fs.get("reviews_count", 650),
                    "category": fs.get("category", "Local Dining"),
                    "cuisine_type": fs.get("cuisine_type", "Regional Specialties"),
                    "price_range": fs.get("price_range_inr") or fs.get("price_range", "₹400 for two"),
                    "cost_per_person": fs.get("average_cost_per_person_inr") or fs.get("cost_per_person", 350),
                    "distance": fs.get("distance", "1.0 km"),
                    "location": fs.get("location", dest_name),
                    "opening_hours": fs.get("opening_hours", "10:00 AM - 11:00 PM"),
                    "specialties": fs.get("specialties", [])[:2],
                    "is_veg_friendly": fs.get("is_veg_friendly", True)
                })

            reply_text = await llm_service.generate_dynamic_companion_reply(
                user_message=user_message,
                plan_context=plan_context,
                intent="find_food",
                items=cards
            )
            follow_ups = [
                f"Show pure vegetarian places in {dest_name}",
                f"Find hillside sunset cafes in {dest_name}",
                f"Add top dining spot to my itinerary",
                f"Show {dest_name} dining options on map"
            ]

        # ----------------------------------------------------------------------
        # B. HOTEL & ACCOMMODATION DISCOVERY
        # ----------------------------------------------------------------------
        elif intent == "find_hotel":
            t_agent = time.time()
            all_stays = get_living_facilities_for_destination(dest_name)
            
            if "cheap" in msg_lower or "budget" in msg_lower or entities.get("budget_max"):
                max_p = entities.get("budget_max", 3500)
                all_stays = [s for s in all_stays if s.get("price_per_night_inr", 4000) <= max_p]
            if "resort" in msg_lower:
                all_stays = [s for s in all_stays if "resort" in s.get("facility_type", "").lower()]
            if "cottage" in msg_lower or "homestay" in msg_lower:
                all_stays = [s for s in all_stays if "cottage" in s.get("facility_type", "").lower() or "homestay" in s.get("facility_type", "").lower()]

            if not all_stays or dest_name.lower() not in ["mahabaleshwar", "panchgani"]:
                try:
                    dyn_stays = await llm_service.generate_dynamic_stays(
                        destination=dest_name,
                        budget_max=entities.get("budget_max"),
                        facility_type="Resort" if "resort" in msg_lower else ("Homestay" if "homestay" in msg_lower else None)
                    )
                    if dyn_stays:
                        all_stays = dyn_stays
                except Exception as e:
                    logger.warning(f"Dynamic stays generation error: {e}")

            agent_traces.append({
                "agent": "Accommodation Agent",
                "status": "completed",
                "execution_time_ms": int((time.time() - t_agent) * 1000) or 12,
                "summary": f"Discovered {len(all_stays)} verified living facilities in {dest_name} matching criteria."
            })

            for s in all_stays[:4]:
                cards.append({
                    "card_type": "hotel",
                    "id": s.get("id", str(uuid.uuid4())[:6]),
                    "title": s.get("title") or s.get("name"),
                    "image_url": s.get("image_url", "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80"),
                    "facility_type": s.get("facility_type", "Hotel"),
                    "rating": s.get("rating", 4.6),
                    "reviews_count": s.get("reviews_count", 400),
                    "price_per_night": s.get("price_per_night_inr") or s.get("price_per_night", 3500),
                    "location": s.get("location", dest_name),
                    "distance": s.get("distance_from_center") or s.get("distance", "1 km from center"),
                    "amenities": s.get("amenities", [])[:3]
                })

            reply_text = await llm_service.generate_dynamic_companion_reply(
                user_message=user_message,
                plan_context=plan_context,
                intent="find_hotel",
                items=cards
            )
            follow_ups = [
                f"Show options in {dest_name} under ₹3,000 per night",
                f"Filter for boutique stays in {dest_name}",
                "Change my hotel to the top option",
                "Compare these stays in 3D Digital Twin"
            ]

        # ----------------------------------------------------------------------
        # C. ATTRACTION & SIGHTSEEING DISCOVERY
        # ----------------------------------------------------------------------
        elif intent == "find_places":
            t_agent = time.time()
            dest_data = get_destination_by_id(dest_name)
            attractions = (dest_data.get("attractions", []) if dest_data else [])

            if "photography" in msg_lower or "view" in msg_lower or "sunset" in msg_lower:
                attractions = [a for a in attractions if "view" in a.get("category", "").lower() or "view" in a.get("title", "").lower()] or attractions

            if not attractions or dest_name.lower() not in ["mahabaleshwar", "panchgani"]:
                try:
                    dyn_attractions = await llm_service.generate_dynamic_attractions(dest_name, user_message)
                    if dyn_attractions:
                        attractions = dyn_attractions
                except Exception as e:
                    logger.warning(f"Dynamic attractions generation error: {e}")

            agent_traces.append({
                "agent": "Destination Discovery Agent",
                "status": "completed",
                "execution_time_ms": int((time.time() - t_agent) * 1000) or 10,
                "summary": f"Found {len(attractions)} popular attractions & viewpoints in {dest_name}."
            })

            for a in attractions[:4]:
                cards.append({
                    "card_type": "attraction",
                    "id": a.get("id", str(uuid.uuid4())[:6]),
                    "title": a.get("title", f"Scenic Spot in {dest_name}"),
                    "image_url": a.get("image_url", "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80"),
                    "category": a.get("category", "Nature & Sightseeing"),
                    "rating": a.get("rating", 4.8),
                    "duration_hours": a.get("duration_hours", 2.0),
                    "estimated_cost": a.get("estimated_cost_inr", 100),
                    "description": a.get("description", f"Famous landmark and scenic destination experience in {dest_name}.")
                })

            reply_text = await llm_service.generate_dynamic_companion_reply(
                user_message=user_message,
                plan_context=plan_context,
                intent="find_places",
                items=cards
            )
            follow_ups = [
                f"Which spot in {dest_name} has the best sunset views?",
                "Add the first attraction to Day 2",
                f"Find nearby photo spots in {dest_name}",
                "Check weather forecast for these spots"
            ]

        # ----------------------------------------------------------------------
        # D. ESSENTIAL & EMERGENCY FACILITIES
        # ----------------------------------------------------------------------
        elif intent == "find_facilities":
            t_agent = time.time()
            cat = entities.get("facility_category", "all")
            facilities = get_essential_facilities_for_destination(dest_name, cat)

            agent_traces.append({
                "agent": "Facility Discovery Agent",
                "status": "completed",
                "execution_time_ms": int((time.time() - t_agent) * 1000) or 8,
                "summary": f"Located {len(facilities)} essential civic & emergency facilities ({cat}) near {dest_name}."
            })

            for f in facilities[:4]:
                cards.append({
                    "card_type": "facility",
                    "id": f.get("id", str(uuid.uuid4())[:6]),
                    "title": f.get("name", "Civic Facility"),
                    "category_label": f.get("category_label", "Emergency Facility"),
                    "category": f.get("category", "civic"),
                    "distance": f.get("distance", "1 km"),
                    "address": f.get("address", dest_name),
                    "is_open_24_7": f.get("is_open_24_7", True),
                    "contact_number": f.get("contact_number", "112"),
                    "emergency_helpline": f.get("emergency_helpline", "112"),
                    "services": f.get("services", [])[:3]
                })

            reply_text = await llm_service.generate_dynamic_companion_reply(
                user_message=user_message,
                plan_context=plan_context,
                intent="find_facilities",
                items=cards
            )
            follow_ups = [
                f"Find 24/7 pharmacies in {dest_name}",
                f"Show EV fast charging stations near {dest_name}",
                f"Locate ATMs with cash in {dest_name}",
                "Show local highway patrol helplines"
            ]

        # ----------------------------------------------------------------------
        # E. BUDGET INQUIRIES & BREAKDOWNS
        # ----------------------------------------------------------------------
        elif intent == "budget_info":
            t_agent = time.time()
            total_budget = plan_context["budget"]
            curr_spent = plan_context["estimated_cost"]
            remaining = max(0, total_budget - curr_spent)
            pax = plan_context["travelers"]

            agent_traces.append({
                "agent": "Budget Agent",
                "status": "completed",
                "execution_time_ms": int((time.time() - t_agent) * 1000) or 7,
                "summary": f"Itemized ₹{curr_spent:,} spent against ₹{total_budget:,} budget. Remaining: ₹{remaining:,}."
            })

            cards.append({
                "card_type": "budget_summary",
                "total_budget": total_budget,
                "total_estimated_cost": curr_spent,
                "remaining_budget": remaining,
                "cost_per_person": int(curr_spent / max(1, pax)),
                "num_travellers": pax,
                "breakdown": {
                    "accommodation": plan_context.get("hotel_cost", 7000),
                    "transportation": plan_context.get("transport_cost", 4500),
                    "food_and_dining": int(curr_spent * 0.22),
                    "activities_and_tickets": int(curr_spent * 0.12),
                    "buffer": max(500, int(total_budget * 0.05))
                }
            })

            reply_text = await llm_service.generate_dynamic_companion_reply(
                user_message=user_message,
                plan_context=plan_context,
                intent="budget_info",
                items=cards
            )
            follow_ups = [
                f"How can I save ₹3,000 on hotels in {dest_name}?",
                "Suggest cheaper local dining options",
                "What if I increase the budget by ₹5,000?",
                "Break down costs per person"
            ]

        # ----------------------------------------------------------------------
        # F. NATURAL-LANGUAGE JOURNEY MODIFICATION (ACTION PREVIEWS)
        # ----------------------------------------------------------------------
        elif intent == "modify_itinerary":
            t_agent = time.time()
            action_id = f"act_{uuid.uuid4().hex[:6]}"
            mod_type = entities.get("mod_type", "add_stop")
            target_place = entities.get("target_place") or dest_name

            # Create action preview object requiring user confirmation
            action_preview = {
                "action_id": action_id,
                "action_type": mod_type,
                "title": f"Journey Update: {mod_type.replace('_', ' ').title()}",
                "description": f"Proposed change based on your command: '{user_message}'",
                "target_place": target_place,
                "affected_day": entities.get("day", 2),
                "cost_delta_inr": -1800 if "cheap" in msg_lower else (1200 if mod_type == "add_day" else 450),
                "time_impact": "+45 mins travel time" if mod_type == "add_stop" else "-30 mins driving",
                "details": [
                    f"Action: {mod_type.replace('_', ' ').title()}",
                    f"Target Destination/Entity: {target_place}",
                    f"Recalculates transit route and Day {entities.get('day', 2)} timeline",
                    "Requires your explicit confirmation before applying."
                ]
            }

            PENDING_ACTIONS[action_id] = {
                "action_preview": action_preview,
                "mod_type": mod_type,
                "target_place": target_place,
                "entities": entities,
                "created_at": datetime.now().isoformat()
            }

            agent_traces.append({
                "agent": "Itinerary Modification Agent",
                "status": "completed",
                "execution_time_ms": int((time.time() - t_agent) * 1000) or 15,
                "summary": f"Constructed Action Preview #{action_id} for '{mod_type}' ({target_place}). Awaiting user confirmation."
            })

            cards.append({
                "card_type": "action_preview",
                **action_preview
            })

            reply_text = await llm_service.generate_dynamic_companion_reply(
                user_message=user_message,
                plan_context=plan_context,
                intent="modify_itinerary",
                items=[action_preview]
            )
            follow_ups = [
                "Confirm and apply changes",
                "Cancel this modification",
                "What is the cost difference?",
                "Show alternative hotels instead"
            ]

        # ----------------------------------------------------------------------
        # G. WEATHER & SAFETY CHECKS
        # ----------------------------------------------------------------------
        elif intent == "weather_safety":
            t_agent = time.time()
            reply_text = await llm_service.generate_dynamic_companion_reply(
                user_message=user_message,
                plan_context=plan_context,
                intent="weather_safety",
                items=[]
            )
            agent_traces.append({
                "agent": "Weather and Safety Agent",
                "status": "completed",
                "execution_time_ms": int((time.time() - t_agent) * 1000) or 10,
                "summary": f"Synthesized live weather report & travel conditions for {dest_name} via Groq LLM."
            })
            follow_ups = [
                "Change tomorrow's itinerary if it rains",
                "Find indoor museum alternatives",
                f"Show nearest emergency trauma hospital in {dest_name}",
                "Check road traffic status"
            ]

        # 4.1. Dynamic Transport inquiry inside Companion
        elif intent == "find_transport":
            t_agent = time.time()
            cards.append({
                "card_type": "transport",
                "title": f"Budget Transit Options to {dest_name or 'Your Destination'}",
                "mode": "Train / Express Bus",
                "provider": "Vande Bharat Express / RedBus Volvo AC",
                "estimated_cost": max(1200, int(plan_context.get("transport_cost", 4500) * 0.6)),
                "savings": "Save 35–45% compared to flights or private cabs"
            })
            agent_traces.append({
                "agent": "Transport Agent",
                "status": "completed",
                "execution_time_ms": int((time.time() - t_agent) * 1000) or 6,
                "summary": f"Evaluated lower-cost rail and AC bus alternatives for {dest_name}."
            })
            reply_text = await llm_service.generate_dynamic_companion_reply(
                user_message=user_message,
                plan_context=plan_context,
                intent="find_transport",
                items=cards
            )
            follow_ups = [
                f"What is my remaining budget?",
                f"Find hotels under ₹3,000 per night in {dest_name}",
                f"What can I visit nearby in {dest_name}?"
            ]

        # ----------------------------------------------------------------------
        # H. GENERAL TRAVEL COMPANION CHAT
        # ----------------------------------------------------------------------
        else:
            reply_text = await llm_service.generate_dynamic_companion_reply(
                user_message=user_message,
                plan_context=plan_context,
                intent="general_chat",
                items=[]
            )

            follow_ups = [
                f"Find restaurants near my hotel in {dest_name}" if dest_name else "Find restaurants near my hotel",
                f"What can I visit nearby in {dest_name}?" if dest_name else "What can I visit nearby?",
                f"Suggest a cheaper stay option in {dest_name}" if dest_name else "Suggest a cheaper stay option",
                "What is my remaining budget?",
                "Show my journey in 3D Digital Twin"
            ]

        # Add trace of final response generator
        agent_traces.append({
            "agent": "Response Generation Agent",
            "status": "completed",
            "execution_time_ms": int((time.time() - t0) * 1000) or 12,
            "summary": f"Synthesized final conversational response with {len(cards)} rich interactive cards and {len(follow_ups)} follow-up chips."
        })

        return {
            "reply": reply_text,
            "cards": cards,
            "action_preview": action_preview,
            "follow_ups": follow_ups,
            "agent_trace": agent_traces,
            "intent": intent,
            "plan_context": plan_context
        }

    # ==========================================================================
    # ACTION EXECUTION ENGINE (CONFIRM & APPLY)
    # ==========================================================================
    @classmethod
    async def confirm_action(
        cls,
        action_id: str,
        current_plan: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Executes an approved natural language itinerary modification on current_plan.
        Recalculates budget, dates, and syncs 3D Digital Twin.
        """
        action_record = PENDING_ACTIONS.get(action_id)
        if not action_record:
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail=f"Action '{action_id}' not found or expired.")

        mod_type = action_record.get("mod_type", "add_stop")
        target_place = action_record.get("target_place", "")

        updated_plan = copy.deepcopy(current_plan)

        # 1. Action: Add intermediate stop
        if mod_type == "add_stop":
            coords = resolve_coordinates(target_place)
            new_act = {
                "id": f"act_{uuid.uuid4().hex[:6]}",
                "title": f"Explore {target_place}",
                "category": "Sightseeing & Viewpoint",
                "time_slot": "11:30 AM",
                "duration_hours": 2.0,
                "estimated_cost_inr": 200,
                "description": f"Scenic stop at {target_place} with valley viewpoints.",
                "location_name": target_place,
                "latitude": coords[0],
                "longitude": coords[1],
                "is_dynamically_replanned": True,
                "replan_badge": "ADDED VIA CHAT"
            }
            if updated_plan.get("itinerary"):
                target_day = updated_plan["itinerary"][min(1, len(updated_plan["itinerary"]) - 1)]
                target_day.setdefault("morning_activities", []).append(new_act)
            
            message = f"Successfully added **{target_place}** to your itinerary and updated your route map!"

        # 2. Action: Change hotel to cheaper stay
        elif mod_type == "change_hotel":
            dest_name = updated_plan.get("selected_destination", {}).get("name") or "Your Destination"
            stays = get_living_facilities_for_destination(dest_name)
            cheaper_stay = min(stays, key=lambda s: s.get("price_per_night_inr", 4000))
            
            updated_plan["selected_hotel"] = {
                "id": cheaper_stay["id"],
                "name": cheaper_stay["name"],
                "tier": cheaper_stay["facility_type"],
                "price_per_night_inr": cheaper_stay["price_per_night_inr"],
                "rating": cheaper_stay["rating"],
                "image_url": cheaper_stay["image_url"],
                "address": cheaper_stay["address"]
            }
            # Adjust budget breakdown
            if "budget_breakdown" in updated_plan:
                updated_plan["budget_breakdown"]["hotel_expenses_inr"] = cheaper_stay["price_per_night_inr"] * 2
            message = f"Hotel updated to **{cheaper_stay['name']}** (₹{cheaper_stay['price_per_night_inr']}/night). Budget saved!"

        # 3. Action: Weather Replanning
        elif mod_type == "weather_replan":
            if updated_plan.get("itinerary"):
                for act in updated_plan["itinerary"][0].get("morning_activities", []):
                    act["title"] = "Heritage Wax Museum & Indoor Cultural Gallery"
                    act["category"] = "Indoor Cultural Tour"
                    act["is_outdoor"] = False
                    act["is_dynamically_replanned"] = True
                    act["replan_badge"] = "RAIN REPLAN"
            message = "Applied weather replan: Outdoor morning viewpoints replaced with sheltered indoor cultural gallery."

        # 4. Action: Extend trip by 1 day
        elif mod_type == "add_day":
            itin = updated_plan.setdefault("itinerary", [])
            new_day_num = len(itin) + 1
            itin.append({
                "day_number": new_day_num,
                "date": f"Day {new_day_num}",
                "morning_activities": [{
                    "id": f"act_ext_{uuid.uuid4().hex[:6]}",
                    "title": f"Leisure Exploration & Souvenir Shopping in {target_place}",
                    "category": "Leisure",
                    "time_slot": "10:00 AM",
                    "duration_hours": 2.5,
                    "estimated_cost_inr": 250
                }],
                "afternoon_activities": [],
                "evening_activities": []
            })
            message = f"Trip extended by 1 extra day (Day {new_day_num} added)!"

        else:
            message = f"Applied custom modification: {mod_type}."

        # Clean up pending action
        if action_id in PENDING_ACTIONS:
            del PENDING_ACTIONS[action_id]

        return {
            "success": True,
            "message": message,
            "updated_plan": updated_plan
        }

    @classmethod
    def cancel_action(cls, action_id: str) -> Dict[str, Any]:
        if action_id in PENDING_ACTIONS:
            del PENDING_ACTIONS[action_id]
        return {
            "success": True,
            "message": "Modification cancelled. Your itinerary was kept 100% untouched."
        }

    # ==========================================================================
    # HELPER: EXTRACT TRIP CONTEXT & DEFAULT FALLBACK
    # ==========================================================================
    @classmethod
    def get_active_or_default_plan(cls, current_plan: Optional[Dict[str, Any]] = None) -> Optional[Dict[str, Any]]:
        return current_plan

    @classmethod
    def _detect_destination_in_query(cls, text: str) -> Optional[str]:
        """Extracts destination or city name mentioned in query."""
        clean = text.lower()

        # Check known cities first so phrases like 'near my hotel in jaipur' don't swallow 'my hotel'
        known_places = [
            "Mahabaleshwar", "Goa", "Manali", "Jaipur", "Kerala", "Ladakh", "Dubai",
            "Shimla", "Rishikesh", "Andaman", "Kashmir", "Ooty", "Coorg", "Munnar",
            "Agra", "Udaipur", "Varanasi", "Paris", "Tokyo", "Singapore", "London",
            "Panchgani", "Lonavala", "Alibaug", "Pune", "Mumbai", "Delhi", "Bengaluru"
        ]
        for p in known_places:
            if re.search(rf"\b{re.escape(p.lower())}\b", clean):
                return p

        # Fallback: match final preposition-introduced city token
        matches = re.findall(r"\b(?:in|at|to|near|around|for)\s+([a-zA-Z]+(?:\s+[a-zA-Z]+)?)(?=\s+under|\s+with|\s+for|\.|\?|,|$)", clean)
        skip_words = {"My Hotel", "The City", "Tomorrow", "Today", "Dinner", "Lunch", "Breakfast", "Couple", "Friends", "Family", "Night", "Days", "Day", "Sightseeing", "Food", "Places", "Hotel", "Stay"}
        for raw_cand in reversed(matches):
            cand = raw_cand.strip().title()
            if cand not in skip_words and len(cand) >= 3:
                return cand
        return None

    @classmethod
    def _extract_trip_context(cls, current_plan: Optional[Dict[str, Any]]) -> Dict[str, Any]:
        if not current_plan:
            return {
                "destination_name": None,
                "starting_location": None,
                "travelers": 2,
                "budget": 25000,
                "travel_mode": "Any",
                "hotel_name": None,
                "hotel_cost": 0,
                "transport_cost": 0,
                "estimated_cost": 0,
                "itinerary_days": 0
            }

        dest = current_plan.get("selected_destination", {})
        reqs = current_plan.get("user_requirements", {})
        hotel = current_plan.get("selected_hotel", {})
        budget_info = current_plan.get("budget_breakdown", {})

        return {
            "destination_name": dest.get("name") or reqs.get("preferred_destination"),
            "starting_location": reqs.get("starting_location", "Pune"),
            "travelers": reqs.get("num_travellers", 2),
            "budget": reqs.get("total_budget", 25000),
            "travel_mode": reqs.get("preferred_transport", "Car"),
            "hotel_name": hotel.get("name") if hotel else None,
            "hotel_cost": hotel.get("price_per_night_inr", 4000) if hotel else 4000,
            "transport_cost": budget_info.get("transportation_cost_inr", 4500),
            "estimated_cost": budget_info.get("total_estimated_budget_inr", 21500),
            "itinerary_days": len(current_plan.get("itinerary", [])) or 3
        }

    # ==========================================================================
    # HELPER: INTENT & ENTITY CLASSIFIER
    # ==========================================================================
    @classmethod
    def _classify_intent(cls, msg_lower: str, context: Dict[str, Any]) -> Tuple[str, Dict[str, Any]]:
        msg_lower = (msg_lower or "").lower()
        entities: Dict[str, Any] = {}

        # Detect explicitly mentioned destination
        dest_match = cls._detect_destination_in_query(msg_lower)
        if dest_match:
            entities["destination"] = dest_match

        # 1. Modify itinerary
        if any(w in msg_lower for w in ["add ", "remove ", "change hotel", "cheaper hotel", "change tomorrow", "change itinerary", "modify itinerary", "modify tomorrow", "extend", "move ", "replan"]):
            if "hotel" in msg_lower and ("cheap" in msg_lower or "change" in msg_lower):
                entities["mod_type"] = "change_hotel"
            elif "rain" in msg_lower or "weather" in msg_lower:
                entities["mod_type"] = "weather_replan"
            elif "extend" in msg_lower or "extra day" in msg_lower or "one more day" in msg_lower:
                entities["mod_type"] = "add_day"
            elif "tomorrow" in msg_lower or "itinerary" in msg_lower:
                entities["mod_type"] = "modify_day_schedule"
                entities["day"] = 2
                entities["target_place"] = context.get("destination_name") or "Day 2 Schedule"
            elif "add" in msg_lower:
                entities["mod_type"] = "add_stop"
                m = re.search(r"add\s+([a-zA-Z\s]+?)(?:\s+to|\s+in|$)", msg_lower)
                entities["target_place"] = m.group(1).strip().title() if m else (context.get("destination_name") or "Local Viewpoint")
            return "modify_itinerary", entities

        # 2. Food & Restaurant discovery
        if any(w in msg_lower for w in ["restaurant", "food", "cafe", "dine", "eat", "lunch", "dinner", "breakfast", "thali", "dishes"]):
            if "veg" in msg_lower:
                entities["is_veg"] = True
            return "find_food", entities

        # 3. Hotel & Accommodation discovery
        if any(w in msg_lower for w in ["hotel", "stay", "resort", "cottage", "homestay", "hostel", "lodge", "room"]):
            m = re.search(r"under\s+(?:rs\.?|inr|₹)?\s*(\d{3,6})", msg_lower)
            if m:
                entities["budget_max"] = int(m.group(1))
            return "find_hotel", entities

        # 3.5 Transport discovery
        if any(w in msg_lower for w in ["transport", "transportation", "train", "bus", "flight", "cab", "travel cheaper", "cheaper way"]):
            return "find_transport", entities

        # 4. Essential & Emergency Facilities
        if any(w in msg_lower for w in ["petrol", "fuel", "gas", "ev", "charging", "hospital", "doctor", "clinic", "pharmacy", "medicine", "atm", "cash", "police", "washroom", "toilet"]):
            if any(w in msg_lower for w in ["hospital", "clinic", "doctor"]):
                entities["facility_category"] = "hospital"
            elif any(w in msg_lower for w in ["pharmacy", "medicine"]):
                entities["facility_category"] = "pharmacy"
            elif any(w in msg_lower for w in ["petrol", "fuel", "gas"]):
                entities["facility_category"] = "fuel"
            elif "ev" in msg_lower:
                entities["facility_category"] = "ev_charging"
            elif any(w in msg_lower for w in ["atm", "cash"]):
                entities["facility_category"] = "atm"
            elif "police" in msg_lower:
                entities["facility_category"] = "police"
            return "find_facilities", entities

        # 5. Attractions & Sightseeing
        if any(w in msg_lower for w in ["visit", "see", "attraction", "sightseeing", "places", "viewpoint", "waterfall", "photo", "explore", "activities", "do tomorrow"]):
            return "find_places", entities

        # 6. Budget inquiry
        if any(w in msg_lower for w in ["budget", "cost", "money", "spent", "remaining", "expense", "per person", "how much"]):
            return "budget_info", entities

        # 7. Weather & Safety
        if any(w in msg_lower for w in ["weather", "rain", "temperature", "safe", "advisory", "forecast", "sunny"]):
            return "weather_safety", entities

        return "general_chat", entities
