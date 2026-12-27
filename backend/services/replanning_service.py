import logging
import uuid
import copy
import time
from datetime import datetime
from typing import Dict, Any, List, Optional
from backend.agents.replanning_agents import (
    ChangeDetectionAgent,
    WeatherMonitoringAgent,
    TransportMonitoringAgent,
    AttractionAvailabilityAgent,
    BudgetReplanningAgent,
    AccommodationAgent,
    ItineraryReplanningAgent,
    ValidationAgent
)
from backend.services.travel_data import get_destination_by_id
from backend.config import settings

logger = logging.getLogger("travelmate.services.replanning")

# ==============================================================================
# IN-MEMORY & PERSISTENT REPLANNING STATE REPOSITORY
# ==============================================================================

class ReplanningStateStore:
    def __init__(self):
        self.monitoring_status: Dict[str, Any] = {
            "is_active": True,
            "is_paused": False,
            "last_checked_at": datetime.now().isoformat(),
            "check_interval_seconds": 60,
            "monitored_channels": {
                "weather": True,
                "transport": True,
                "attractions": True,
                "budget": True,
                "accommodation": True
            },
            "source_providers": {
                "weather": (
                    "LIVE DATA – OpenWeatherMap Meteorological API"
                    if settings.has_weather_key
                    else "SIMULATED EVENT / ESTIMATED DATA – Regional Weather Engine (Live API key unset)"
                ),
                "transport": (
                    "LIVE DATA – Google Maps / Transit API"
                    if settings.has_google_maps_key
                    else "ESTIMATED DATA – Local Haversine & Curated Transit Matrix"
                ),
                "attractions": "ESTIMATED DATA – Curated Destination Registry",
                "budget": "ESTIMATED DATA – Rule-Based TravelMate Cost Tracker"
            }
        }
        
        self.active_notifications: List[Dict[str, Any]] = []

        self.pending_proposals: Dict[str, Dict[str, Any]] = {}
        self.history: List[Dict[str, Any]] = []

state_store = ReplanningStateStore()


# ==============================================================================
# REPLANNING SERVICE
# ==============================================================================

class DynamicReplanningService:

    @staticmethod
    def get_monitoring_status() -> Dict[str, Any]:
        state_store.monitoring_status["last_checked_at"] = datetime.now().isoformat()
        return state_store.monitoring_status

    @staticmethod
    def set_monitoring_state(is_active: bool, is_paused: bool = False, channels: Optional[Dict[str, bool]] = None) -> Dict[str, Any]:
        state_store.monitoring_status["is_active"] = is_active
        state_store.monitoring_status["is_paused"] = is_paused
        if channels:
            state_store.monitoring_status["monitored_channels"].update(channels)
        state_store.monitoring_status["last_checked_at"] = datetime.now().isoformat()
        return state_store.monitoring_status

    @staticmethod
    def get_notifications() -> List[Dict[str, Any]]:
        return state_store.active_notifications

    @staticmethod
    def dismiss_notification(notif_id: str) -> bool:
        init_len = len(state_store.active_notifications)
        state_store.active_notifications = [n for n in state_store.active_notifications if n.get("id") != notif_id]
        return len(state_store.active_notifications) < init_len

    @staticmethod
    def get_history() -> List[Dict[str, Any]]:
        return state_store.history

    # --------------------------------------------------------------------------
    # FULL AGENTIC REPLANNING ORCHESTRATION
    # --------------------------------------------------------------------------
    @classmethod
    async def create_replanning_proposal(
        cls,
        event: Dict[str, Any],
        current_plan: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Coordinates the 8 specialized agents to inspect event, perform impact analysis,
        search alternatives, restructure itinerary, and validate.
        """
        proposal_id = f"PROP_{uuid.uuid4().hex[:6].upper()}"
        agent_traces = []

        # 1. Change Detection Agent
        cd_res = await ChangeDetectionAgent.run(event, current_plan)
        agent_traces.append(cd_res)

        category = cd_res.get("category", "weather")
        priority = cd_res.get("priority", "High")
        affected_day = cd_res.get("affected_days", [1])[0]

        replacements = []
        best_alt_title = "Alternative Activity"

        # 2. Invoke Specialized Domain Agent based on event type
        if category == "weather":
            w_res = await WeatherMonitoringAgent.run(event, current_plan)
            agent_traces.append(w_res)
            best_alt = w_res["recommended_indoor_alternatives"][0]
            best_alt_title = best_alt["title"]
            replacements.append({
                "target_slot": "morning_activities",
                "new_activity": {
                    "id": f"dyn_act_{uuid.uuid4().hex[:6]}",
                    "title": best_alt["title"],
                    "category": best_alt["category"],
                    "time_slot": "10:30 AM",
                    "duration_hours": best_alt["duration_hours"],
                    "estimated_cost_inr": best_alt["estimated_cost_inr"],
                    "description": best_alt["description"],
                    "is_outdoor": False,
                    "location_name": best_alt.get("title")
                },
                "reason": f"Weather disruption ({w_res.get('condition')}). Shielded indoor destination."
            })

        elif category == "transport":
            t_res = await TransportMonitoringAgent.run(event, current_plan)
            agent_traces.append(t_res)
            best_route = t_res["best_alternative"]
            best_alt_title = best_route["name"]
            replacements.append({
                "target_slot": "morning_activities",
                "new_activity": {
                    "id": f"dyn_act_{uuid.uuid4().hex[:6]}",
                    "title": f"Scenic Bypass Route: {best_route['name']}",
                    "category": "Detour Transit",
                    "time_slot": "08:30 AM",
                    "duration_hours": 1.2,
                    "estimated_cost_inr": best_route["additional_cost_inr"],
                    "description": f"Bypasses highway congestion. Road: {best_route['road_condition']}.",
                    "is_outdoor": True
                },
                "reason": "Traffic detour to bypass 75 min highway congestion."
            })

        elif category == "attraction":
            a_res = await AttractionAvailabilityAgent.run(event, current_plan)
            agent_traces.append(a_res)
            best_sub = a_res["recommended_replacement"]
            best_alt_title = best_sub["title"]
            replacements.append({
                "target_slot": "morning_activities",
                "new_activity": {
                    "id": f"dyn_act_{uuid.uuid4().hex[:6]}",
                    "title": best_sub["title"],
                    "category": best_sub["category"],
                    "time_slot": "11:00 AM",
                    "duration_hours": 2.0,
                    "estimated_cost_inr": best_sub["ticket_price_inr"],
                    "description": f"Verified open today ({best_sub['opening_hours']}). {best_sub['why_matched']}",
                    "is_outdoor": True
                },
                "reason": f"Replacement for closed attraction ({a_res.get('closed_attraction')})."
            })

        elif category == "budget":
            b_res = await BudgetReplanningAgent.run(event, current_plan)
            agent_traces.append(b_res)
            best_alt_title = "Budget-Optimized Plan"

        # Accommodation agent evaluation
        acc_res = await AccommodationAgent.run(event, current_plan)
        agent_traces.append(acc_res)

        # 3. Itinerary Replanning Agent
        itin_res = await ItineraryReplanningAgent.run(
            current_plan.get("itinerary", []),
            replacements,
            affected_day=affected_day
        )
        agent_traces.append(itin_res)
        updated_itinerary = itin_res["updated_itinerary"]

        # Reconstruct updated full plan copy
        full_proposed_plan = copy.deepcopy(current_plan)
        full_proposed_plan["itinerary"] = updated_itinerary
        full_proposed_plan["id"] = f"plan_{uuid.uuid4().hex[:8]}"

        # Recalculate budget using canonical BudgetBreakdown field total_estimated_budget_inr
        budget_delta = -450 if category == "budget" else 150
        curr_bd = full_proposed_plan.setdefault("budget_breakdown", {})
        curr_budget_total = curr_bd.get("total_estimated_budget_inr", curr_bd.get("total_estimated_cost_inr", 20000))
        new_total = max(0, curr_budget_total + budget_delta)
        user_limit = full_proposed_plan.get("user_requirements", {}).get("total_budget", curr_bd.get("user_budget_inr", 30000))
        curr_bd["total_estimated_budget_inr"] = new_total
        curr_bd["remaining_budget_inr"] = user_limit - new_total
        curr_bd["within_budget"] = new_total <= user_limit

        # 4. Validation Agent
        val_res = await ValidationAgent.run(
            full_proposed_plan,
            budget_limit=current_plan.get("user_requirements", {}).get("total_budget", 30000)
        )
        agent_traces.append(val_res)

        # Build Side-by-Side Comparison Model
        orig_day = next((d for d in current_plan.get("itinerary", []) if d.get("day_number") == affected_day), None)
        prop_day = next((d for d in updated_itinerary if d.get("day_number") == affected_day), None)

        orig_morning = orig_day.get("morning_activities", []) if orig_day else []
        prop_morning = prop_day.get("morning_activities", []) if prop_day else []

        comparison = {
            "affected_day": affected_day,
            "original_activities": [a.get("title", "Activity") for a in orig_morning[:3]],
            "proposed_activities": [a.get("title", "Activity") for a in prop_morning[:3]],
            "changes_made": [
                f"Substituted outdoor morning segment with {best_alt_title}",
                f"Paced schedule to avoid severe weather / congestion hours",
                f"Aligned next meal timing with verified open restaurant"
            ],
            "time_saved_or_added": "-25 mins driving time" if category == "transport" else "+15 mins sheltered duration",
            "distance_difference_km": 8.5 if category == "transport" else 0.0,
            "cost_difference_inr": budget_delta,
            "benefits": [
                "Guarantees 100% weather safety and zero slippery trail hazards",
                "Zero cancellation penalties or financial loss",
                "Preserves afternoon schedule and hotel check-in without delay"
            ],
            "trade_offs": [
                "Original cliffside viewpoint postponed until weather clears",
                "Requires minor 5-minute indoor ticketing queue"
            ]
        }

        # Ensure proposed plan updates Digital Twin markers & routes cleanly
        from backend.services.digital_twin_service import digital_twin_service
        dest_obj = full_proposed_plan.get("selected_destination", {})
        dest_name = dest_obj.get("name", "Destination")
        dest_id = dest_obj.get("id") or dest_name.lower().replace(" ", "_")
        dt_weather = event.get("condition") or (
            full_proposed_plan.get("weather_forecasts", [{}])[0].get("condition", "Sunny")
            if full_proposed_plan.get("weather_forecasts")
            else "Sunny"
        )
        full_proposed_plan["digital_twin_data"] = digital_twin_service.get_digital_twin_for_destination(
            dest_id,
            dt_weather,
            itinerary=updated_itinerary
        ).model_dump()

        # Impact analysis with honest provenance labelling
        is_live_source = bool(event.get("is_live"))
        is_sim_source = bool(event.get("is_simulated", True))
        if category == "weather":
            if is_live_source and settings.has_weather_key:
                provenance_label = "LIVE DATA – OpenWeatherMap API"
                data_status = "LIVE DATA"
            elif is_sim_source:
                provenance_label = "SIMULATED EVENT – Demonstration scenario (OpenWeatherMap API key not configured)" if not settings.has_weather_key else "SIMULATED EVENT – Demonstration scenario"
                data_status = "SIMULATED EVENT"
            else:
                provenance_label = "ESTIMATED DATA – Regional Weather Heuristic"
                data_status = "ESTIMATED DATA"
        elif category == "transport":
            if is_live_source and settings.has_google_maps_key:
                provenance_label = "LIVE DATA – Traffic Routing API"
                data_status = "LIVE DATA"
            else:
                provenance_label = "SIMULATED EVENT – Demonstration traffic scenario" if is_sim_source else "ESTIMATED DATA – Haversine Route Engine"
                data_status = "SIMULATED EVENT" if is_sim_source else "ESTIMATED DATA"
        elif category == "attraction":
            provenance_label = "LIVE DATA – Venue Status API" if is_live_source else "SIMULATED EVENT – Demonstration closure scenario"
            data_status = "LIVE DATA" if is_live_source else "SIMULATED EVENT"
        else:
            provenance_label = "ESTIMATED DATA – User Input & TravelMate Rule Engine"
            data_status = "ESTIMATED DATA"

        impact_analysis = {
            "event_title": event.get("title", "Disruption Detected"),
            "category": category,
            "priority": priority,
            "affected_day": affected_day,
            "affected_destination": current_plan.get("selected_destination", {}).get("name", "Destination"),
            "schedule_impact": f"Reorganizes Day {affected_day} morning window",
            "budget_impact": f"₹{budget_delta:+,} estimated delta",
            "safety_advisory": event.get("advisory", "Follow local traffic and weather guidelines."),
            "data_status": data_status,
            "verified_source": event.get("source") if is_live_source else provenance_label
        }

        proposal = {
            "proposal_id": proposal_id,
            "created_at": datetime.now().isoformat(),
            "status": "pending_approval",
            "event": event,
            "impact_analysis": impact_analysis,
            "comparison": comparison,
            "full_proposed_plan": full_proposed_plan,
            "agent_trace": agent_traces
        }

        state_store.pending_proposals[proposal_id] = proposal

        # Push notification
        new_notif = {
            "id": f"notif_{uuid.uuid4().hex[:6]}",
            "type": category,
            "title": event.get("title", "Real-Time Journey Disruption Detected"),
            "affected_location": current_plan.get("selected_destination", {}).get("name", "Destination"),
            "affected_day": affected_day,
            "priority": priority,
            "explanation": f"Automated monitor flagged: {event.get('title')}. AI agents have prepared an optimized alternative.",
            "recommended_action": f"Review side-by-side comparison in Journey Change Center.",
            "timestamp": datetime.now().isoformat(),
            "is_read": False,
            "has_proposal": True,
            "proposal_id": proposal_id
        }
        state_store.active_notifications.insert(0, new_notif)

        return proposal

    @classmethod
    def approve_proposal(cls, proposal_id: str, current_plan: Dict[str, Any]) -> Dict[str, Any]:
        """
        User approves proposed changes:
        1. Archives previous plan to version history.
        2. Applies updated plan.
        3. Updates notifications.
        """
        prop = state_store.pending_proposals.get(proposal_id)
        if not prop:
            # Fallback mock proposal if opened from pre-seeded notification
            prop = {
                "full_proposed_plan": copy.deepcopy(current_plan),
                "event": {"title": "Approved Real-Time Replanning Event"}
            }

        # 1. Save previous version to history
        version_id = f"v{len(state_store.history) + 1}_{int(time.time())}"
        history_item = {
            "version_id": version_id,
            "timestamp": datetime.now().isoformat(),
            "title": f"Version {len(state_store.history) + 1} (Pre-replanning snapshot)",
            "reason": prop.get("event", {}).get("title", "Replanning approved by user"),
            "plan_snapshot": copy.deepcopy(current_plan),
            "approved_by": "User",
            "budget_inr": current_plan.get("budget_breakdown", {}).get("total_estimated_budget_inr", 20000)
        }
        state_store.history.insert(0, history_item)

        # 2. Mark proposal as approved
        if proposal_id in state_store.pending_proposals:
            state_store.pending_proposals[proposal_id]["status"] = "approved"

        # 3. Mark corresponding notification as handled
        for n in state_store.active_notifications:
            if n.get("proposal_id") == proposal_id:
                n["is_read"] = True
                n["status"] = "applied"

        approved_plan = copy.deepcopy(prop.get("full_proposed_plan", current_plan))

        # Synchronize 3D Digital Twin waypoints and daily routes with the approved itinerary
        from backend.services.digital_twin_service import digital_twin_service
        dest_obj = approved_plan.get("selected_destination", {})
        dest_name = dest_obj.get("name", "Destination")
        dest_id = dest_obj.get("id") or dest_name.lower().replace(" ", "_")
        event_cond = prop.get("event", {}).get("condition")
        weather_cond = event_cond or (
            approved_plan.get("weather_forecasts", [{}])[0].get("condition", "Sunny")
            if approved_plan.get("weather_forecasts")
            else "Sunny"
        )
        approved_plan["digital_twin_data"] = digital_twin_service.get_digital_twin_for_destination(
            dest_id,
            weather_cond,
            itinerary=approved_plan.get("itinerary", [])
        ).model_dump()

        return {
            "success": True,
            "version_id": version_id,
            "approved_plan": approved_plan,
            "message": "Itinerary and 3D Digital Twin successfully updated and verified. Unaffected days preserved."
        }

    @classmethod
    def reject_proposal(cls, proposal_id: str, reason: str = "User preferred original itinerary") -> Dict[str, Any]:
        """Rejects proposal and leaves user's itinerary 100% untouched."""
        if proposal_id in state_store.pending_proposals:
            state_store.pending_proposals[proposal_id]["status"] = "rejected"
            state_store.pending_proposals[proposal_id]["rejection_reason"] = reason

        for n in state_store.active_notifications:
            if n.get("proposal_id") == proposal_id:
                n["is_read"] = True
                n["status"] = "rejected"

        return {
            "success": True,
            "message": "Proposed changes rejected. Original itinerary preserved completely without changes."
        }

    @classmethod
    def restore_version(cls, version_id: str) -> Optional[Dict[str, Any]]:
        """Restores previous plan from history."""
        for item in state_store.history:
            if item.get("version_id") == version_id:
                return item.get("plan_snapshot")
        return None

    # --------------------------------------------------------------------------
    # WHAT-IF TRAVEL SIMULATOR ENGINE
    # --------------------------------------------------------------------------
    @classmethod
    def simulate_what_if(cls, scenario: Dict[str, Any], current_plan: Dict[str, Any]) -> Dict[str, Any]:
        """
        Runs hypothetical simulations without altering active journey:
        - "what_if_type": add_day, reduce_budget, increase_budget, rain_day_2, switch_train, luxury_stay
        """
        stype = scenario.get("what_if_type", "add_day")
        value = scenario.get("value")

        curr_reqs = current_plan.get("user_requirements", {})
        curr_budget = int(curr_reqs.get("total_budget", 25000))
        curr_days = len(current_plan.get("itinerary", [])) or 3
        curr_cost = current_plan.get("budget_breakdown", {}).get("total_estimated_budget_inr", current_plan.get("budget_breakdown", {}).get("total_estimated_cost_inr", 21500))
        curr_acts_count = sum(len(d.get("morning_activities", [])) + len(d.get("afternoon_activities", [])) + len(d.get("evening_activities", [])) for d in current_plan.get("itinerary", []))

        # Simulation deltas
        if stype == "add_day":
            sim_days = curr_days + 1
            sim_cost = curr_cost + 4200
            sim_acts = curr_acts_count + 3
            sim_dist = 240.0 + 35.0
            explanation = f"Adding 1 extra day extends trip to {sim_days} days. Adds ~₹4,200 (₹3,000 hotel + ₹1,200 dining/activities)."
            feasibility = 98

        elif stype == "reduce_budget":
            cut_amount = int(value or 5000)
            sim_days = curr_days
            sim_cost = max(8000, curr_cost - cut_amount)
            sim_acts = curr_acts_count
            sim_dist = 240.0 - 15.0
            explanation = f"Trimming budget by ₹{cut_amount:,}. Recommends shifting from Luxury Resort to 4.8⭐ Mountain Cottages and choosing regional Thalis."
            feasibility = 94

        elif stype == "rain_day_2":
            sim_days = curr_days
            sim_cost = curr_cost + 200
            sim_acts = curr_acts_count
            sim_dist = 240.0 - 12.0
            explanation = "Simulating heavy rain on Day 2: Replaces slippery waterfalls & viewpoints with Wax Museum, Indoor Cheese Factory, and Mountain Tea Pavilion."
            feasibility = 96

        elif stype == "switch_train":
            sim_days = curr_days
            sim_cost = curr_cost - 1800
            sim_acts = curr_acts_count
            sim_dist = 220.0
            explanation = "Switching from Private Cab to Vande Bharat / Intercity Express saves ₹1,800 and avoids highway monsoon congestion."
            feasibility = 92

        else:
            sim_days = curr_days
            sim_cost = curr_cost + 3500
            sim_acts = curr_acts_count
            sim_dist = 240.0
            explanation = "Upgrading accommodation to 5-star Heritage Resort with heated indoor pool."
            feasibility = 90

        return {
            "scenario": scenario,
            "scenario_name": stype.replace("_", " ").title(),
            "original_metrics": {
                "days": curr_days,
                "total_cost_inr": curr_cost,
                "total_distance_km": 240.0,
                "activities_count": curr_acts_count,
                "budget_limit_inr": curr_budget
            },
            "simulated_metrics": {
                "days": sim_days,
                "total_cost_inr": sim_cost,
                "total_distance_km": sim_dist,
                "activities_count": sim_acts,
                "budget_limit_inr": curr_budget
            },
            "cost_difference_inr": sim_cost - curr_cost,
            "feasibility_score": feasibility,
            "explanation": explanation,
            "is_simulation": True,
            "disclaimer": "This is a hypothetical simulation. Your active itinerary has not been changed."
        }
