import uuid
import logging
from datetime import datetime
from typing import Dict, Any, Optional

from langgraph.graph import StateGraph, START, END

from backend.models.state import TravelPlanState
from backend.agents.user_preference_agent import UserPreferenceAgent
from backend.agents.destination_agent import DestinationAgent
from backend.agents.transport_agent import TransportationAgent
from backend.agents.hotel_agent import HotelAgent
from backend.agents.restaurant_agent import RestaurantAgent
from backend.agents.weather_agent import WeatherAgent
from backend.agents.budget_agent import BudgetEstimationAgent
from backend.agents.itinerary_agent import ItineraryAgent
from backend.agents.optimizer_agent import TravelPlanOptimizerAgent
from backend.services.digital_twin_service import digital_twin_service
from backend.services.auxiliary_service import auxiliary_service
from backend.services.smart_tourism_service import SmartTourismService

logger = logging.getLogger("travelmate.orchestration.workflow")

# Wrapper Node functions for LangGraph
async def node_user_preference(state: TravelPlanState) -> Dict[str, Any]:
    return await UserPreferenceAgent.run(state)

async def node_destination(state: TravelPlanState) -> Dict[str, Any]:
    return await DestinationAgent.run(state)

async def node_transport(state: TravelPlanState) -> Dict[str, Any]:
    return await TransportationAgent.run(state)

async def node_hotel(state: TravelPlanState) -> Dict[str, Any]:
    return await HotelAgent.run(state)

async def node_restaurant(state: TravelPlanState) -> Dict[str, Any]:
    return await RestaurantAgent.run(state)

async def node_weather(state: TravelPlanState) -> Dict[str, Any]:
    return await WeatherAgent.run(state)

async def node_budget(state: TravelPlanState) -> Dict[str, Any]:
    return await BudgetEstimationAgent.run(state)

async def node_itinerary(state: TravelPlanState) -> Dict[str, Any]:
    return await ItineraryAgent.run(state)

async def node_optimizer(state: TravelPlanState) -> Dict[str, Any]:
    return await TravelPlanOptimizerAgent.run(state)

def build_travel_planning_graph():
    """
    Constructs the LangGraph StateGraph representing the full multi-agent travel planning pipeline:
    User Input -> Preference Agent -> Destination Agent ->
    Parallel execution of Transport, Hotel, Weather, Budget ->
    Itinerary Agent -> Optimizer Agent -> Final Plan
    """
    workflow = StateGraph(TravelPlanState)

    workflow.add_node("user_preference_agent", node_user_preference)
    workflow.add_node("destination_agent", node_destination)
    workflow.add_node("transport_agent", node_transport)
    workflow.add_node("hotel_agent", node_hotel)
    workflow.add_node("restaurant_agent", node_restaurant)
    workflow.add_node("weather_agent", node_weather)
    workflow.add_node("budget_agent", node_budget)
    workflow.add_node("itinerary_agent", node_itinerary)
    workflow.add_node("optimizer_agent", node_optimizer)

    # Connections
    workflow.add_edge(START, "user_preference_agent")
    workflow.add_edge("user_preference_agent", "destination_agent")
    
    # Destination fans out in parallel to Transport, Hotel, Restaurant, and Weather agents
    workflow.add_edge("destination_agent", "transport_agent")
    workflow.add_edge("destination_agent", "hotel_agent")
    workflow.add_edge("destination_agent", "restaurant_agent")
    workflow.add_edge("destination_agent", "weather_agent")
    workflow.add_edge("transport_agent", "budget_agent")
    workflow.add_edge("hotel_agent", "budget_agent")
    workflow.add_edge("restaurant_agent", "budget_agent")
    workflow.add_edge("weather_agent", "budget_agent")
    workflow.add_edge("budget_agent", "itinerary_agent")
    workflow.add_edge("itinerary_agent", "optimizer_agent")
    workflow.add_edge("optimizer_agent", END)

    return workflow.compile()

# Compile global graph instance
planning_graph = build_travel_planning_graph()

async def execute_full_planning(user_inputs: Dict[str, Any], raw_prompt: Optional[str] = None) -> Dict[str, Any]:
    """
    Executes the full LangGraph travel planning pipeline.
    """
    initial_state: TravelPlanState = {
        "raw_prompt": raw_prompt,
        "user_requirements": user_inputs,
        "agent_trace": [],
        "destination_candidates": [],
        "selected_destination": {},
        "transportation_options": [],
        "selected_transport": None,
        "hotel_options": [],
        "selected_hotel": None,
        "restaurant_options": [],
        "selected_restaurants": [],
        "weather_forecasts": [],
        "budget_breakdown": {},
        "itinerary": [],
        "optimizer_verdict": {},
    }

    logger.info("Starting LangGraph multi-agent execution...")
    final_state = await planning_graph.ainvoke(initial_state)

    dest_obj = final_state.get("selected_destination", {})
    dest_name = dest_obj.get("name", "Travel")
    dest_id = dest_obj.get("id") or (dest_name.lower().replace(" ", "_") if dest_name else "destination")
    plan_id = f"plan_{uuid.uuid4().hex[:10]}"
    
    # 4 Modules & 12 Features Data Synthesis
    forecasts = final_state.get("weather_forecasts", [])
    primary_weather = forecasts[0].get("condition", "Sunny") if forecasts else "Sunny"
    dt_data = digital_twin_service.get_digital_twin_for_destination(
        dest_id,
        primary_weather,
        itinerary=final_state.get("itinerary", [])
    )

    u_reqs = final_state.get("user_requirements", user_inputs)
    try:
        t_budget = max(0, int(float(u_reqs.get("total_budget") if u_reqs.get("total_budget") not in (None, "") else 20000)))
    except (TypeError, ValueError):
        t_budget = 20000
    try:
        num_pax = max(1, int(float(u_reqs.get("num_travellers") or 2)))
    except (TypeError, ValueError):
        num_pax = 2
    members = [m.get("name") for m in u_reqs.get("group_members", [])] if u_reqs.get("group_members") else None
    
    sel_t = final_state.get("selected_transport") or {}
    sel_h = final_state.get("selected_hotel") or {}
    try:
        t_cost = max(0, int(float(sel_t.get("estimated_cost_inr") if sel_t.get("estimated_cost_inr") not in (None, "") else 4500)))
    except (TypeError, ValueError):
        t_cost = 4500
    try:
        h_cost = max(0, int(float(sel_h.get("total_cost_inr") if sel_h.get("total_cost_inr") not in (None, "") else 7200)))
    except (TypeError, ValueError):
        h_cost = 7200

    hotel_obj = final_state.get("selected_hotel")
    hotel_display = hotel_obj.get("name") if hotel_obj else None
    expense_data = auxiliary_service.calculate_expense_split(
        total_budget=t_budget,
        group_members=members,
        transport_cost=t_cost,
        hotel_cost=h_cost,
        destination_name=dest_name,
        hotel_name=hotel_display
    )
    safety_data = auxiliary_service.get_safety_assistant_data(dest_name)
    consensus_data = auxiliary_service.get_group_consensus_data(u_reqs.get("interests", []), num_pax, members)

    # Smart Tourism 2.0 Ecosystem Synthesis
    transit_mode = final_state.get("selected_transport", {}).get("mode", "Bus") if final_state.get("selected_transport") else "Bus"
    b_total = final_state.get("budget_breakdown", {}).get("total_estimated_budget_inr", 0)
    risk_data = SmartTourismService.get_travel_risk_prediction(dest_name, transit_mode)
    crowd_data = SmartTourismService.get_crowd_intelligence(dest_name)
    env_data = SmartTourismService.get_environmental_monitor(dest_name, num_pax)
    quality_audit = SmartTourismService.evaluate_trip_quality(final_state.get("itinerary", []), b_total, t_budget)
    culture_food = SmartTourismService.get_culture_and_food_guide(dest_name)
    access_data = SmartTourismService.get_accessibility_assessment(dest_name)
    confidence_data = SmartTourismService.get_confidence_score(dest_name)

    travel_plan = {
        "id": plan_id,
        "title": f"{dest_name} Exploration Journey",
        "created_at": datetime.utcnow().isoformat(),
        "user_requirements": u_reqs,
        "selected_destination": final_state.get("selected_destination"),
        "destination_candidates": final_state.get("destination_candidates", []),
        "itinerary": final_state.get("itinerary", []),
        "budget_breakdown": final_state.get("budget_breakdown", {}),
        "transportation_options": final_state.get("transportation_options", []),
        "selected_transport": final_state.get("selected_transport"),
        "hotel_options": final_state.get("hotel_options", []),
        "selected_hotel": final_state.get("selected_hotel"),
        "restaurant_options": final_state.get("restaurant_options", []),
        "selected_restaurants": final_state.get("selected_restaurants", []),
        "weather_forecasts": final_state.get("weather_forecasts", []),
        "optimizer_verdict": final_state.get("optimizer_verdict", {}),
        "agent_trace": final_state.get("agent_trace", []),
        "digital_twin_data": dt_data.model_dump(),
        "expense_split": expense_data.model_dump(),
        "safety_data": safety_data.model_dump(),
        "group_consensus": consensus_data.model_dump(),
        "travel_risk_data": risk_data.model_dump(),
        "crowd_intelligence": crowd_data.model_dump(),
        "environmental_data": env_data.model_dump(),
        "quality_audit": quality_audit.model_dump(),
        "culture_food": culture_food.model_dump(),
        "accessibility_data": access_data.model_dump(),
        "confidence_score": confidence_data.model_dump(),
        "is_saved": False
    }

    return travel_plan

def _merge_selective_result(state: TravelPlanState, res: Dict[str, Any]) -> None:
    """Merges a node result into selective replanning state while preserving accumulated agent_trace."""
    existing_trace = list(state.get("agent_trace", []))
    new_trace = res.get("agent_trace", [])
    state.update(res)
    if new_trace:
        state["agent_trace"] = existing_trace + list(new_trace)
    else:
        state["agent_trace"] = existing_trace


async def execute_selective_replanning(
    current_plan: Dict[str, Any],
    modification_type: str,
    modified_params: Dict[str, Any]
) -> Dict[str, Any]:
    """
    Feature 1: Dynamic Replanning.
    Executes selective agent re-runs based on modification_type.
    """
    logger.info(f"Executing selective dynamic replanning for trigger: {modification_type}")
    
    # Base state
    state: TravelPlanState = {
        "user_requirements": {**current_plan.get("user_requirements", {}), **modified_params},
        "selected_destination": current_plan.get("selected_destination", {}),
        "destination_candidates": current_plan.get("destination_candidates", []),
        "selected_transport": current_plan.get("selected_transport"),
        "transportation_options": current_plan.get("transportation_options", []),
        "selected_hotel": current_plan.get("selected_hotel"),
        "hotel_options": current_plan.get("hotel_options", []),
        "weather_forecasts": current_plan.get("weather_forecasts", []),
        "budget_breakdown": current_plan.get("budget_breakdown", {}),
        "itinerary": current_plan.get("itinerary", []),
        "optimizer_verdict": current_plan.get("optimizer_verdict", {}),
        "agent_trace": [
            {
                "agent": "Dynamic Replanning Trigger",
                "status": "Initiated",
                "execution_time_ms": 0,
                "summary": f"Selective replanning triggered by modification in: {modification_type}."
            }
        ],
        "replan_trigger": modification_type,
        "modified_parameters": modified_params
    }

    if modification_type == "budget":
        _merge_selective_result(state, await node_hotel(state))
        _merge_selective_result(state, await node_transport(state))
        _merge_selective_result(state, await node_budget(state))
        _merge_selective_result(state, await node_optimizer(state))

    elif modification_type == "weather":
        _merge_selective_result(state, await node_weather(state))
        _merge_selective_result(state, await node_itinerary(state))
        _merge_selective_result(state, await node_optimizer(state))

    elif modification_type == "destination":
        state["user_requirements"]["preferred_destination"] = modified_params.get("destination_name")
        _merge_selective_result(state, await node_destination(state))
        _merge_selective_result(state, await node_transport(state))
        _merge_selective_result(state, await node_hotel(state))
        _merge_selective_result(state, await node_weather(state))
        _merge_selective_result(state, await node_budget(state))
        _merge_selective_result(state, await node_itinerary(state))
        _merge_selective_result(state, await node_optimizer(state))

    elif modification_type in ["dates", "duration"]:
        _merge_selective_result(state, await node_hotel(state))
        _merge_selective_result(state, await node_transport(state))
        _merge_selective_result(state, await node_weather(state))
        _merge_selective_result(state, await node_budget(state))
        _merge_selective_result(state, await node_itinerary(state))
        _merge_selective_result(state, await node_optimizer(state))

    elif modification_type == "activities":
        if "itinerary" in modified_params:
            state["itinerary"] = modified_params["itinerary"]
        _merge_selective_result(state, await node_budget(state))
        _merge_selective_result(state, await node_optimizer(state))

    else:
        _merge_selective_result(state, await node_budget(state))
        _merge_selective_result(state, await node_optimizer(state))

    # Return updated travel plan
    dest_obj = state.get("selected_destination", {})
    dest_name = dest_obj.get("name", "Travel")
    dest_id = dest_obj.get("id") or (dest_name.lower().replace(" ", "_") if dest_name else "destination")
    forecasts = state.get("weather_forecasts", [])
    primary_weather = forecasts[0].get("condition", "Sunny") if forecasts else "Sunny"
    dt_data = digital_twin_service.get_digital_twin_for_destination(
        dest_id,
        primary_weather,
        itinerary=state.get("itinerary", [])
    )

    u_reqs = state.get("user_requirements", {})
    t_budget = u_reqs.get("total_budget", 20000)
    num_pax = u_reqs.get("num_travellers", 5)
    members = [m.get("name") for m in u_reqs.get("group_members", [])] if u_reqs.get("group_members") else None
    
    t_cost = state.get("selected_transport", {}).get("estimated_cost_inr", 4500) if state.get("selected_transport") else 4500
    h_cost = state.get("selected_hotel", {}).get("total_cost_inr", 7200) if state.get("selected_hotel") else 7200

    hotel_obj = state.get("selected_hotel")
    hotel_display = hotel_obj.get("name") if hotel_obj else None
    expense_data = auxiliary_service.calculate_expense_split(
        total_budget=t_budget,
        group_members=members,
        transport_cost=t_cost,
        hotel_cost=h_cost,
        destination_name=dest_name,
        hotel_name=hotel_display
    )
    safety_data = auxiliary_service.get_safety_assistant_data(dest_name)
    consensus_data = auxiliary_service.get_group_consensus_data(u_reqs.get("interests", []), num_pax, members)

    # Smart Tourism 2.0 Ecosystem Synthesis
    transit_mode = state.get("selected_transport", {}).get("mode", "Bus") if state.get("selected_transport") else "Bus"
    b_total = state.get("budget_breakdown", {}).get("total_estimated_budget_inr", 0)
    risk_data = SmartTourismService.get_travel_risk_prediction(dest_name, transit_mode)
    crowd_data = SmartTourismService.get_crowd_intelligence(dest_name)
    env_data = SmartTourismService.get_environmental_monitor(dest_name, num_pax)
    quality_audit = SmartTourismService.evaluate_trip_quality(state.get("itinerary", []), b_total, t_budget)
    culture_food = SmartTourismService.get_culture_and_food_guide(dest_name)
    access_data = SmartTourismService.get_accessibility_assessment(dest_name)
    confidence_data = SmartTourismService.get_confidence_score(dest_name)

    updated_plan = {
        **current_plan,
        "user_requirements": state["user_requirements"],
        "selected_destination": state["selected_destination"],
        "selected_transport": state["selected_transport"],
        "transportation_options": state["transportation_options"],
        "selected_hotel": state["selected_hotel"],
        "hotel_options": state["hotel_options"],
        "weather_forecasts": state["weather_forecasts"],
        "budget_breakdown": state["budget_breakdown"],
        "itinerary": state["itinerary"],
        "optimizer_verdict": state["optimizer_verdict"],
        "agent_trace": state["agent_trace"],
        "digital_twin_data": dt_data.model_dump(),
        "expense_split": expense_data.model_dump(),
        "safety_data": safety_data.model_dump(),
        "group_consensus": consensus_data.model_dump(),
        "travel_risk_data": risk_data.model_dump(),
        "crowd_intelligence": crowd_data.model_dump(),
        "environmental_data": env_data.model_dump(),
        "quality_audit": quality_audit.model_dump(),
        "culture_food": culture_food.model_dump(),
        "accessibility_data": access_data.model_dump(),
        "confidence_score": confidence_data.model_dump()
    }

    return updated_plan
