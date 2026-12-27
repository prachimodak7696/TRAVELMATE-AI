from backend.api.trips import router as trips_router
from backend.api.assistant import router as assistant_router
from backend.api.saved_trips import router as saved_trips_router
from backend.api.health import router as health_router

__all__ = ["trips_router", "assistant_router", "saved_trips_router", "health_router"]
