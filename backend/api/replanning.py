import logging
from typing import Dict, Any, Optional
from fastapi import APIRouter, HTTPException, Body
from backend.services.replanning_service import DynamicReplanningService

logger = logging.getLogger("travelmate.api.replanning")
router = APIRouter(prefix="/api/replanning", tags=["Dynamic Real-Time Replanning"])

@router.get("/status")
async def get_replanning_status():
    """Returns the continuous journey monitoring status and active data channels."""
    status = DynamicReplanningService.get_monitoring_status()
    return {"success": True, "data": status}

@router.post("/monitoring/start")
async def start_monitoring(payload: Optional[Dict[str, Any]] = Body(None)):
    """Starts or resumes continuous journey monitoring."""
    channels = payload.get("channels") if payload else None
    status = DynamicReplanningService.set_monitoring_state(is_active=True, is_paused=False, channels=channels)
    return {"success": True, "message": "Continuous journey monitoring activated.", "data": status}

@router.post("/monitoring/pause")
async def pause_monitoring():
    """Pauses journey monitoring without clearing settings."""
    status = DynamicReplanningService.set_monitoring_state(is_active=True, is_paused=True)
    return {"success": True, "message": "Continuous journey monitoring paused.", "data": status}

@router.get("/notifications")
async def get_replanning_notifications():
    """Retrieves all active real-time journey notifications."""
    notifs = DynamicReplanningService.get_notifications()
    return {"success": True, "data": notifs}

@router.post("/notifications/dismiss")
async def dismiss_notification(payload: Dict[str, Any] = Body(...)):
    """Dismisses a specific journey notification."""
    notif_id = payload.get("notification_id", "")
    res = DynamicReplanningService.dismiss_notification(notif_id)
    return {"success": res}

@router.post("/analyze")
async def analyze_replanning_event(payload: Dict[str, Any] = Body(...)):
    """
    Intelligent Impact Analysis:
    Calculates affected destination, activity, extra distance, time, and budget impact.
    """
    event = payload.get("event", {})
    current_plan = payload.get("current_plan", {})
    if not current_plan:
        raise HTTPException(status_code=400, detail="Missing current_plan")

    from backend.agents.replanning_agents import ChangeDetectionAgent
    cd_res = await ChangeDetectionAgent.run(event, current_plan)
    return {"success": True, "data": cd_res}

@router.post("/propose")
async def create_replanning_proposal_endpoint(payload: Dict[str, Any] = Body(...)):
    """
    Multi-Agent Collaboration:
    Runs the 8 specialized agents to inspect event, prepare alternatives,
    re-sequence the itinerary, and produce an approval-ready proposal.
    """
    event = payload.get("event", {})
    current_plan = payload.get("current_plan", {})
    if not current_plan:
        raise HTTPException(status_code=400, detail="Missing current_plan")

    proposal = await DynamicReplanningService.create_replanning_proposal(event, current_plan)
    return {"success": True, "data": proposal}

@router.post("/approve")
async def approve_proposal_endpoint(payload: Dict[str, Any] = Body(...)):
    """
    Smart Replanning Approval System:
    User explicitly approves proposed changes. Archives previous version to history
    and updates the active journey.
    """
    proposal_id = payload.get("proposal_id", "")
    current_plan = payload.get("current_plan", {})
    if not current_plan:
        raise HTTPException(status_code=400, detail="Missing current_plan")

    res = DynamicReplanningService.approve_proposal(proposal_id, current_plan)
    return res

@router.post("/reject")
async def reject_proposal_endpoint(payload: Dict[str, Any] = Body(...)):
    """
    User rejects proposed changes. Itinerary is preserved completely without modification.
    """
    proposal_id = payload.get("proposal_id", "")
    reason = payload.get("reason", "User chose to keep original itinerary")
    res = DynamicReplanningService.reject_proposal(proposal_id, reason)
    return res

@router.get("/history")
async def get_replanning_history():
    """Retrieves journey version history with previous snapshots, timestamps, and reasons."""
    history = DynamicReplanningService.get_history()
    return {"success": True, "data": history}

@router.post("/restore/{version_id}")
async def restore_version_endpoint(version_id: str):
    """Restores a previous approved itinerary snapshot from history."""
    restored = DynamicReplanningService.restore_version(version_id)
    if not restored:
        raise HTTPException(status_code=404, detail="Version not found")
    return {"success": True, "data": restored}

@router.post("/what-if")
async def run_what_if_simulation(payload: Dict[str, Any] = Body(...)):
    """
    Smart What-If Simulation:
    Runs hypothetical changes (+1 day, budget cut, rain on Day 2, train vs car)
    without altering the active saved journey.
    """
    scenario = payload.get("scenario", {})
    current_plan = payload.get("current_plan", {})
    if not current_plan:
        raise HTTPException(status_code=400, detail="Missing current_plan")

    sim_res = DynamicReplanningService.simulate_what_if(scenario, current_plan)
    return {"success": True, "data": sim_res}

@router.post("/simulate-event")
async def simulate_event_trigger(payload: Dict[str, Any] = Body(...)):
    """
    Triggers a live or clearly labeled simulated real-time event
    (Weather Storm, Highway Closure, Fort Maintenance, Budget Trim)
    and executes the multi-agent replanning mesh immediately.
    """
    event_type = payload.get("event_type", "weather")
    current_plan = payload.get("current_plan", {})
    if not current_plan:
        raise HTTPException(status_code=400, detail="Missing current_plan")

    dest_name = current_plan.get("selected_destination", {}).get("name", "Destination")

    if event_type == "weather":
        event = {
            "title": f"Thunderstorm & Torrential Rainfall Warning in {dest_name}",
            "category": "weather",
            "condition": "Severe Monsoonal Downpour (72mm/hr)",
            "severity": "high",
            "affected_day": 1,
            "is_simulated": True,
            "is_live": False,
            "advisory": "Exposed outdoor viewpoints, rocky trails, and cliff railings are hazardous.",
            "source": "SIMULATED EVENT – Demonstration scenario (no live weather alert feed)"
        }
    elif event_type == "transport":
        event = {
            "title": "Mountain Ghat Road Landslide & Road Closure",
            "category": "transport",
            "disruption_type": "Landslide Clearance on Primary Mountain Expressway",
            "route_name": "NH48 Mountain Expressway",
            "severity": "critical",
            "affected_day": 1,
            "estimated_delay_mins": 75,
            "is_simulated": True,
            "is_live": False,
            "advisory": "Highway traffic halted. Light vehicles redirected via Valley Scenic Bypass.",
            "source": "SIMULATED EVENT – Demonstration traffic disruption scenario"
        }
    elif event_type == "attraction":
        event = {
            "title": f"{dest_name} Heritage Fort Rampart Restoration Closure",
            "category": "attraction",
            "attraction_name": f"{dest_name} Heritage Fort",
            "closure_reason": "Emergency Masonry Conservation & Structural Restoration",
            "severity": "high",
            "affected_day": 1,
            "is_simulated": True,
            "is_live": False,
            "advisory": "Fort gates temporarily closed for 48 hours for archaeological repairs.",
            "source": "SIMULATED EVENT – Demonstration venue closure scenario"
        }
    elif event_type == "budget":
        curr_b = current_plan.get("user_requirements", {}).get("total_budget", 25000)
        event = {
            "title": "Budget Optimization Request (Trim ₹5,000)",
            "category": "budget",
            "target_budget": max(8000, curr_b - 5000),
            "severity": "medium",
            "affected_day": 1,
            "is_simulated": False,
            "is_live": False,
            "advisory": "User requested non-disruptive savings while maintaining overall trip quality.",
            "source": "ESTIMATED DATA – User Dynamic Input & TravelMate Rule Engine"
        }
    else:
        event = {
            "title": "General Itinerary Optimization Advisory",
            "category": "preference",
            "severity": "low",
            "affected_day": 1,
            "is_simulated": True,
            "is_live": False,
            "advisory": "AI identified schedule pacing improvements.",
            "source": "SIMULATED EVENT – TravelMate AI Demonstration Orchestrator"
        }

    proposal = await DynamicReplanningService.create_replanning_proposal(event, current_plan)
    return {"success": True, "event": event, "proposal": proposal}
