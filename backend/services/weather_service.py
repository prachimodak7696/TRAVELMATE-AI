import sys
import os
import logging
import random
from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta, timezone

# Ensure project root is in sys.path regardless of execution entrypoint
_project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
if _project_root not in sys.path:
    sys.path.insert(0, _project_root)

import httpx
from backend.config import settings

logger = logging.getLogger("travelmate.weather")

class WeatherService:
    @staticmethod
    async def get_forecast(
        destination_name: str = "Mahabaleshwar",
        start_date_str: Optional[str] = None,
        duration_days: int = 3
    ) -> List[Dict[str, Any]]:
        """
        Fetches live weather if OPENWEATHER_API_KEY is available,
        otherwise generates highly realistic, season-accurate forecasts with travel advisories.
        """
        destination_name = destination_name or "Mahabaleshwar"
        duration_days = max(1, int(duration_days or 3))

        # 1. Live Weather API Attempt
        if settings.has_weather_key:
            try:
                async with httpx.AsyncClient(timeout=4.0) as client:
                    resp = await client.get(
                        "https://api.openweathermap.org/data/2.5/forecast",
                        params={
                            "q": destination_name,
                            "appid": settings.OPENWEATHER_API_KEY,
                            "units": "metric"
                        }
                    )
                    if resp.status_code == 200:
                        data = resp.json()
                        forecasts = []
                        daily_slices = data.get("list", [])[:duration_days]
                        
                        try:
                            start_dt = datetime.fromisoformat(start_date_str) if start_date_str else datetime.utcnow()
                        except Exception:
                            start_dt = datetime.utcnow()

                        for idx, item in enumerate(daily_slices):
                            main = item.get("main", {})
                            weather = item.get("weather", [{}])[0]
                            condition = weather.get("main", "Clear")
                            temp = int(main.get("temp", 24))
                            pop = int(item.get("pop", 0) * 100)
                            
                            is_disruptive = condition.lower() in ["rain", "thunderstorm", "snow"] or pop > 60
                            disruption_risk = "High" if is_disruptive else "Low"
                            advisory = (
                                "Favorable travel conditions."
                                if not is_disruptive
                                else "Precipitation expected; keep umbrellas ready and prioritize indoor alternatives."
                            )
                            
                            forecasts.append({
                                "destination": destination_name,
                                "date": (start_dt + timedelta(days=idx)).strftime("%Y-%m-%d"),
                                "condition": condition,
                                "temp_c": temp,
                                "precipitation_chance_pct": pop,
                                "safety_advisory": advisory,
                                "disruption_risk": disruption_risk,
                                "indoor_alternatives_suggested": [
                                    "Art & Heritage Museums",
                                    "Indoor Craft Workshops & Local Spice Emporiums",
                                    "Covered Culinary Tasting Trails"
                                ] if is_disruptive else [],
                                "is_simulated": False,
                                "data_status": "LIVE DATA",
                                "data_source": "OpenWeatherMap API",
                            })
                        if forecasts:
                            return forecasts
            except Exception as e:
                logger.warning(f"Live weather API lookup failed ({e}), using realistic forecast engine.")

        # 2. Dynamic Weather Synthesis via Groq LLM
        from backend.services.llm_service import llm_service
        try:
            start_dt = datetime.fromisoformat(start_date_str) if start_date_str else datetime.now(timezone.utc)
        except Exception:
            start_dt = datetime.now(timezone.utc)

        if llm_service.is_active:
            try:
                sys_p = (
                    f"Predict realistic seasonal weather for '{destination_name}'.\n"
                    "Return JSON with format:\n"
                    "{\n"
                    "  \"forecasts\": [\n"
                    "    {\n"
                    "      \"condition\": \"Sunny / Partly Cloudy / Snow / Coastal Breeze\",\n"
                    "      \"temp_c\": 22,\n"
                    "      \"precipitation_chance_pct\": 10,\n"
                    "      \"safety_advisory\": \"Weather guidance for traveler\",\n"
                    "      \"disruption_risk\": \"Low\"\n"
                    "    }\n"
                    "  ]\n"
                    "}"
                )
                res = await llm_service.generate_json(sys_p, f"Forecast for {destination_name} for {duration_days} days", max_tokens=500)
                if res and isinstance(res, dict) and "forecasts" in res and res["forecasts"]:
                    weather_list = []
                    for idx, f in enumerate(res["forecasts"][:duration_days]):
                        if not isinstance(f, dict):
                            continue
                        weather_list.append({
                            "destination": destination_name,
                            "date": (start_dt + timedelta(days=idx)).strftime("%Y-%m-%d"),
                            "condition": f.get("condition", "Sunny"),
                            "temp_c": f.get("temp_c", 22),
                            "precipitation_chance_pct": f.get("precipitation_chance_pct", 10),
                            "safety_advisory": f.get("safety_advisory", f"Favorable conditions in {destination_name}."),
                            "disruption_risk": f.get("disruption_risk", "Low"),
                            "indoor_alternatives_suggested": [],
                            "is_simulated": True,
                            "data_status": "ESTIMATED DATA",
                            "data_source": "Groq Seasonal Weather Estimation (OpenWeather key unset)",
                        })
                    if weather_list:
                        while len(weather_list) < duration_days:
                            idx = len(weather_list)
                            base = dict(weather_list[idx % len(weather_list)])
                            base["date"] = (start_dt + timedelta(days=idx)).strftime("%Y-%m-%d")
                            weather_list.append(base)
                        return weather_list
            except Exception as e:
                logger.warning(f"Groq weather prediction error: {e}")

        # 3. Intelligent Regional Fallback Engine
        dest_lower = destination_name.lower()
        base_temp = 24
        base_condition = "Pleasant & Partly Cloudy"
        advisory = f"Favorable travel weather expected in {destination_name}. Pack breathable layers and sun protection."

        if any(w in dest_lower for w in ["maha", "panchgani", "lonavala", "khandala", "satara"]):
            # Sahyadri Western Ghats High-Altitude Profile
            base_temp = random.randint(18, 23)
            base_condition = random.choice(["Pleasant Mountain Mist", "Clear Sahyadri Sun", "Crisp Plateau Breeze"])
            advisory = "Pleasant Sahyadri hill-station climate (18°C–23°C). Morning radiation fog at Arthur's Seat and Wilson Point clears by 10:00 AM."
        elif any(w in dest_lower for w in ["manali", "shimla", "ladakh", "kashmir", "leh"]):
            base_temp = random.randint(8, 16)
            base_condition = random.choice(["Chilly & Clear", "Partly Cloudy", "Crisp Alpine"])
            advisory = "Mountain weather can change rapidly. Carry warm thermal layers, fleece jackets, and lip balm."
        elif any(w in dest_lower for w in ["goa", "kerala", "andaman", "gokarna"]):
            base_temp = random.randint(27, 32)
            base_condition = "Pleasant Coastal Sun"
            advisory = "Comfortable tropical breeze. Stay hydrated, carry sunscreen (SPF 50+), and wear breathable apparel."
        elif any(w in dest_lower for w in ["jaipur", "rajasthan", "dubai", "udaipur", "jaisalmer"]):
            base_temp = random.randint(24, 30)
            base_condition = "Warm & Sunny"
            advisory = "Dry sunshine. Wear UV sunglasses and a light wide-brim hat during midday sightseeing."

        forecasts = []
        try:
            start_dt = datetime.fromisoformat(start_date_str) if start_date_str else datetime.now(timezone.utc)
        except Exception:
            start_dt = datetime.now(timezone.utc)

        for day_idx in range(duration_days):
            current_date = (start_dt + timedelta(days=day_idx)).strftime("%Y-%m-%d")
            day_condition = base_condition
            day_temp = base_temp + random.randint(-1, 2)
            day_pop = random.randint(5, 15)
            day_risk = "Low"
            day_advisory = advisory
            day_alts = []

            # Simulate passing cloud or light mist in mountain destinations on Day 2
            if day_idx == 1 and any(w in dest_lower for w in ["maha", "panchgani"]):
                day_condition = "Morning Valley Mist"
                day_pop = 20
                day_advisory = "Early morning mist over Arthur's Seat and Venna Lake; optimal panoramic photos after 10:00 AM."

            forecasts.append({
                "destination": destination_name,
                "date": current_date,
                "condition": day_condition,
                "temp_c": day_temp,
                "precipitation_chance_pct": day_pop,
                "safety_advisory": day_advisory,
                "disruption_risk": day_risk,
                "indoor_alternatives_suggested": day_alts,
                "is_simulated": True
            })

        return forecasts

if __name__ == "__main__":
    import asyncio
    print("Executing WeatherService self-test...")
    async def run_test():
        res = await WeatherService.get_forecast("Mahabaleshwar", "2026-12-01", 3)
        print(f"Generated {len(res)} forecast days for {res[0]['destination']}:")
        for f in res:
            print(f"  [{f['date']}] {f['condition']} | {f['temp_c']}°C | Pop: {f['precipitation_chance_pct']}% | Risk: {f['disruption_risk']}")
            print(f"       Advisory: {f['safety_advisory']}")
    asyncio.run(run_test())
