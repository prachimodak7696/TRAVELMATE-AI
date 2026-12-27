from fastapi import APIRouter
from backend.config import settings
from backend.database.mongo import db_manager
from backend.services.llm_service import llm_service

router = APIRouter(tags=["System Health"])

@router.get("/api/health")
async def health_check():
    db_status = db_manager.get_status()
    if settings.has_groq_key:
        llm_provider = f"Groq Real-Time Agentic LLM ({settings.GROQ_MODEL})"
    else:
        llm_provider = "No LLM Key Configured (Please provide GROQ_API_KEY in .env)"
    
    return {
        "status": "healthy",
        "app_name": settings.PROJECT_NAME,
        "tagline": settings.TAGLINE,
        "version": settings.VERSION,
        "database": db_status,
        "llm_provider": llm_provider,
        "weather_service": "Live OpenWeather API" if settings.has_weather_key else "Simulated Precision Weather Engine (Demo Mode)",
        "providers_configured": {
            "groq": settings.has_groq_key,
            "google_maps": settings.has_google_maps_key,
            "amadeus": settings.has_amadeus_key,
            "openweather": settings.has_weather_key,
            "osm_nominatim_osrm": True,
        },
        "demo_mode": not settings.has_llm_key,
        "agents_available": [
            "User Preference Agent",
            "Destination Recommendation Agent",
            "Budget Estimation Agent",
            "Transportation Agent",
            "Hotel Recommendation Agent",
            "Itinerary Planning Agent",
            "Weather and Safety Agent",
            "Travel Plan Optimizer Agent"
        ]
    }


@router.get("/api/llm/status")
async def llm_status():
    """Verifies live Groq API connectivity and supported model IDs without exposing credentials."""
    result = await llm_service.verify_connection()
    return {"success": bool(result.get("reachable")), "data": result}
