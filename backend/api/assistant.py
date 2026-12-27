from fastapi import APIRouter, HTTPException, Body
from typing import Dict, Any
from backend.orchestration.assistant_graph import assistant_orchestrator

router = APIRouter(prefix="/api/assistant", tags=["AI Travel Assistant"])

@router.post("/chat")
async def chat_with_assistant(payload: Dict[str, Any] = Body(...)):
    """
    Conversational AI travel assistant with context-aware trip mutation.
    """
    message = payload.get("message")
    current_plan = payload.get("current_plan")

    if not message or not str(message).strip():
        raise HTTPException(status_code=400, detail="User message is required.")

    try:
        reply_text, updated_plan = await assistant_orchestrator.process_chat(
            user_message=message,
            current_plan=current_plan or {}
        )
        return {
            "success": True,
            "reply": reply_text,
            "plan_updated": updated_plan is not None,
            "updated_plan": updated_plan
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail="Assistant processing failed. Please try again.")
