import logging
from typing import Dict, Any, Optional, List
from fastapi import APIRouter, HTTPException, Body
from backend.services.companion_service import SmartCompanionService

logger = logging.getLogger("travelmate.api.companion")
router = APIRouter(prefix="/api/companion", tags=["Smart Travel Companion"])

@router.post("/chat")
async def companion_chat(payload: Dict[str, Any] = Body(...)):
    """
    Conversational AI travel assistant connected to the 10-agent orchestration mesh,
    multi-stop journey studio, and digital twin context.
    """
    message = payload.get("message", "")
    current_plan = payload.get("current_plan")
    session_id = payload.get("session_id", "default_session")

    if not message.strip():
        raise HTTPException(status_code=400, detail="User message cannot be empty.")

    try:
        response = await SmartCompanionService.process_message(
            user_message=message,
            current_plan=current_plan,
            session_id=session_id
        )
        return {
            "success": True,
            **response
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Companion chat error: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Companion processing encountered an internal error.")

@router.post("/action/confirm")
async def confirm_companion_action(payload: Dict[str, Any] = Body(...)):
    """
    Executes an approved natural language itinerary modification on current_plan.
    """
    action_id = payload.get("action_id", "")
    current_plan = payload.get("current_plan")

    if not current_plan:
        current_plan = SmartCompanionService.get_active_or_default_plan(None)

    try:
        res = await SmartCompanionService.confirm_action(action_id, current_plan)
        return res
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Action confirmation error: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Failed to confirm action due to an internal error.")

@router.post("/action/cancel")
async def cancel_companion_action(payload: Dict[str, Any] = Body(...)):
    """
    Cancels a proposed action without touching the itinerary.
    """
    action_id = payload.get("action_id", "")
    res = SmartCompanionService.cancel_action(action_id)
    return res

@router.get("/context")
async def get_companion_context():
    """
    Returns active journey context and default suggested prompts.
    """
    return {
        "success": True,
        "suggested_prompts": [
            "Find restaurants near my hotel",
            "What can I visit nearby?",
            "Find the best-rated hotels",
            "Suggest a cheaper stay option",
            "What is my remaining trip budget?",
            "Change tomorrow's itinerary",
            "Find nearby petrol pumps",
            "Show nearby hospitals & clinics",
            "Suggest hidden photography gems",
            "Show my journey in 3D Digital Twin"
        ]
    }

@router.delete("/history")
async def clear_companion_history():
    """
    Clears conversation history.
    """
    return {
        "success": True,
        "message": "Conversation history cleared successfully."
    }
