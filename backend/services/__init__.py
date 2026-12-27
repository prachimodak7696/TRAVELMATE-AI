"""
TRAVELMATE AI Backend Services
"""
from backend.services.travel_data import get_destination_by_id, search_destinations_by_interests
from backend.services.weather_service import WeatherService
from backend.services.llm_service import llm_service
from backend.services.digital_twin_service import digital_twin_service
from backend.services.auxiliary_service import auxiliary_service
from backend.services.smart_tourism_service import SmartTourismService

__all__ = [
    "get_destination_by_id",
    "search_destinations_by_interests",
    "WeatherService",
    "llm_service",
    "digital_twin_service",
    "auxiliary_service",
    "SmartTourismService",
]
