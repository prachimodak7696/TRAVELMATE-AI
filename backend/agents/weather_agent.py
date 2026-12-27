import time
import logging
from typing import Dict, Any, List
from datetime import datetime
from backend.models.state import TravelPlanState
from backend.services.weather_service import WeatherService

logger = logging.getLogger("travelmate.agent.weather")

class WeatherAgent:
    name: str = "Weather and Safety Agent"

    @classmethod
    async def run(cls, state: TravelPlanState) -> Dict[str, Any]:
        start_time = time.time()
        logger.info("Executing Weather and Safety Agent...")

        user_reqs = state.get("user_requirements", {})
        dest = state.get("selected_destination", {})
        dest_name = dest.get("name", "Goa")
        
        start_str = user_reqs.get("start_date", "2026-12-01")
        end_str = user_reqs.get("end_date", "2026-12-05")
        try:
            d1 = datetime.fromisoformat(start_str)
            d2 = datetime.fromisoformat(end_str)
            days = max(1, (d2 - d1).days)
        except Exception:
            days = 4

        forecasts = await WeatherService.get_forecast(dest_name, start_str, days)

        disruptions = [f for f in forecasts if f.get("disruption_risk") in ["Moderate", "High"]]
        disruption_summary = f"{len(disruptions)} potential weather advisory day(s) identified." if disruptions else "Optimal clear weather throughout duration."

        duration = round((time.time() - start_time) * 1000, 2)
        first_temp = forecasts[0].get("temp_c", 24) if forecasts else 24
        trace_item = {
            "agent": cls.name,
            "status": "Completed",
            "execution_time_ms": duration,
            "summary": f"{dest_name} forecast analyzed: {first_temp}°C avg, {disruption_summary}"
        }

        return {
            "weather_forecasts": forecasts,
            "agent_trace": [trace_item]
        }
