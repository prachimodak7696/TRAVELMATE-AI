import operator
from typing import TypedDict, List, Dict, Any, Optional, Annotated

class TravelPlanState(TypedDict, total=False):
    # User Inputs & Inferred Requirements
    raw_prompt: Optional[str]
    user_requirements: Dict[str, Any]
    
    # Destination phase
    destination_candidates: List[Dict[str, Any]]
    selected_destination: Dict[str, Any]
    
    # Parallel agent outputs
    budget_breakdown: Dict[str, Any]
    transportation_options: List[Dict[str, Any]]
    selected_transport: Optional[Dict[str, Any]]
    hotel_options: List[Dict[str, Any]]
    selected_hotel: Optional[Dict[str, Any]]
    restaurant_options: List[Dict[str, Any]]
    selected_restaurants: List[Dict[str, Any]]
    weather_forecasts: List[Dict[str, Any]]
    
    # Sequential synthesis phase
    itinerary: List[Dict[str, Any]]
    optimizer_verdict: Dict[str, Any]
    
    # Replanning flags & triggers
    replan_trigger: Optional[str]
    modified_parameters: Optional[Dict[str, Any]]
    
    # Traceability & Agent Logging (accumulates via operator.add reducer)
    agent_trace: Annotated[List[Dict[str, Any]], operator.add]
    error: Optional[str]
