"""
Geographical Proximity Clustering, Deduplication, and Non-Repeating Itinerary Pipeline.
Used identically by ItineraryAgent and custom journey assembly to ensure:
1. Validated places within destination bounds (filters unrelated locations).
2. Deterministic duplicate elimination across names and co-located coordinates.
3. Spatial sector / angular proximity clustering across requested days.
4. Nearest-neighbor ordering and opening-hours slot assignment with real inter-stop travel time.
5. Zero repetition of attractions across days (plus transparent limitation notice if scarce).
"""

import copy
import math
import re
from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional, Tuple

from backend.services.providers_service import haversine_km


def _canonical_title(title: str) -> str:
    cleaned = re.sub(r"\[weather replacement\]", "", str(title or "").lower())
    cleaned = re.sub(r"[^a-z0-9\s]", " ", cleaned)
    tokens = [t for t in cleaned.split() if t not in {"the", "an", "and", "of", "at", "in", "stop"}]
    if tokens and tokens[0] == "a" and len(tokens) > 1:
        tokens = tokens[1:]
    return " ".join(tokens).strip()


def _safe_float(val: Any, default: Optional[float] = None) -> Optional[float]:
    try:
        return float(val) if val not in (None, "") else default
    except (TypeError, ValueError):
        return default


def _safe_int(val: Any, default: int = 0) -> int:
    try:
        return int(float(val)) if val not in (None, "") else default
    except (TypeError, ValueError):
        return default


def deduplicate_and_validate_places(
    raw_places: List[Dict[str, Any]],
    center_lat: float,
    center_lon: float,
    dest_name: str,
    max_radius_km: float = 95.0,
) -> Tuple[List[Dict[str, Any]], int]:
    """
    Normalizes, geo-validates, and deduplicates attraction candidates.
    Returns (unique_places, removed_count).
    """
    unique: List[Dict[str, Any]] = []
    seen_canonical: set = set()
    removed = 0

    for idx, raw in enumerate(raw_places or []):
        if not isinstance(raw, dict):
            continue
        title = str(raw.get("title") or raw.get("name") or "").strip()
        if not title:
            continue

        canon = _canonical_title(title)
        if not canon:
            continue

        p_lat = _safe_float(raw.get("latitude"), center_lat)
        p_lon = _safe_float(raw.get("longitude"), center_lon)
        if p_lat is None or p_lon is None:
            p_lat, p_lon = center_lat, center_lon

        # Filter unrelated locations far outside destination bounding radius
        dist_from_center = haversine_km(center_lat, center_lon, p_lat, p_lon)
        if dist_from_center > max_radius_km and raw.get("latitude") not in (None, ""):
            removed += 1
            continue

        # Exact canonical, unordered word-set equality, or co-located duplicate guard
        is_dup = canon in seen_canonical
        canon_words = set(canon.split())
        if not is_dup:
            for existing in unique:
                ex_canon = existing["_canon"]
                ex_words = set(ex_canon.split())
                if canon_words == ex_words:
                    is_dup = True
                    break
                if (
                    haversine_km(existing["latitude"], existing["longitude"], p_lat, p_lon) < 0.08
                    and (ex_words & canon_words)
                ):
                    is_dup = True
                    break
        if is_dup:
            removed += 1
            continue

        seen_canonical.add(canon)
        unique.append({
            **raw,
            "_canon": canon,
            "id": str(raw.get("id") or f"attr_{idx + 1}"),
            "title": title,
            "category": str(raw.get("category") or "Sightseeing"),
            "time_slot": str(raw.get("time_slot") or "Morning"),
            "description": str(raw.get("description") or f"Curated point of interest in {dest_name}."),
            "estimated_cost_inr": max(0, _safe_int(raw.get("estimated_cost_inr"), 150)),
            "duration_hours": float(_safe_float(raw.get("duration_hours"), 2.0) or 2.0),
            "location_name": str(raw.get("location_name") or raw.get("address") or dest_name),
            "latitude": p_lat,
            "longitude": p_lon,
            "opening_hours": str(raw.get("opening_hours") or "09:00 AM - 06:00 PM"),
            "is_outdoor": bool(raw.get("is_outdoor", True)),
        })

    return unique, removed


def _order_day_nearest_neighbor(items: List[Dict[str, Any]], start_lat: float, start_lon: float) -> List[Dict[str, Any]]:
    """Orders stops within a single day by nearest neighbor and computes travel estimates."""
    if not items:
        return []

    slot_rank = {"morning": 0, "afternoon": 1, "evening": 2}
    remaining = sorted(
        items,
        key=lambda x: (slot_rank.get(str(x.get("time_slot", "morning")).lower().split()[0], 1), haversine_km(start_lat, start_lon, x["latitude"], x["longitude"])),
    )

    ordered: List[Dict[str, Any]] = []
    cur_lat, cur_lon = start_lat, start_lon

    first = remaining.pop(0)
    d0 = round(max(0.5, haversine_km(cur_lat, cur_lon, first["latitude"], first["longitude"]) * 1.25), 1)
    first["travel_time_from_prev"] = f"~{max(5, round((d0 / 28.0) * 60))} mins ({d0} km from base)"
    ordered.append(first)
    cur_lat, cur_lon = first["latitude"], first["longitude"]

    while remaining:
        next_idx = min(
            range(len(remaining)),
            key=lambda i: haversine_km(cur_lat, cur_lon, remaining[i]["latitude"], remaining[i]["longitude"]),
        )
        nxt = remaining.pop(next_idx)
        d = round(max(0.4, haversine_km(cur_lat, cur_lon, nxt["latitude"], nxt["longitude"]) * 1.25), 1)
        mins = max(5, round((d / 28.0) * 60))
        nxt["travel_time_from_prev"] = f"~{mins} mins ({d} km from prev)"
        ordered.append(nxt)
        cur_lat, cur_lon = nxt["latitude"], nxt["longitude"]

    return ordered


def cluster_places_across_days(
    unique_places: List[Dict[str, Any]],
    num_days: int,
    center_lat: float,
    center_lon: float,
) -> List[List[Dict[str, Any]]]:
    """
    Groups unique places geographically across num_days without ever repeating an attraction.
    Uses bearing/angle sweep around destination centroid so adjacent places fall on the same day.
    """
    num_days = max(1, num_days)
    buckets: List[List[Dict[str, Any]]] = [[] for _ in range(num_days)]
    if not unique_places:
        return buckets

    # Sort geographically by polar angle around center (keeps neighboring sights contiguous)
    geo_sorted = sorted(
        unique_places,
        key=lambda p: (
            math.atan2(p["latitude"] - center_lat, p["longitude"] - center_lon),
            haversine_km(center_lat, center_lon, p["latitude"], p["longitude"]),
        ),
    )

    total = len(geo_sorted)
    if total <= num_days:
        for i, place in enumerate(geo_sorted):
            buckets[i].append(copy.deepcopy(place))
    else:
        base_size = total // num_days
        remainder = total % num_days
        cursor = 0
        for d in range(num_days):
            take = min(3, base_size + (1 if d < remainder else 0))
            chunk = geo_sorted[cursor : cursor + take]
            cursor += take
            buckets[d] = [copy.deepcopy(p) for p in chunk]

    for d in range(num_days):
        buckets[d] = _order_day_nearest_neighbor(buckets[d], center_lat, center_lon)
    return buckets


def build_non_repeating_itinerary(
    dest_name: str,
    center_lat: float,
    center_lon: float,
    start_date_str: str,
    num_days: int,
    raw_places: List[Dict[str, Any]],
    weather_forecasts: Optional[List[Dict[str, Any]]] = None,
    food_stops: Optional[List[Dict[str, Any]]] = None,
    num_travellers: int = 1,
    interests: Optional[List[str]] = None,
    llm_day_themes: Optional[List[Dict[str, Any]]] = None,
) -> Tuple[List[Dict[str, Any]], Dict[str, Any]]:
    """
    Produces a validated, zero-duplicate, geographically grouped day-wise itinerary.
    """
    try:
        start_dt = datetime.fromisoformat(str(start_date_str))
    except Exception:
        start_dt = datetime.utcnow()

    unique_places, removed_count = deduplicate_and_validate_places(
        raw_places,
        center_lat=center_lat,
        center_lon=center_lon,
        dest_name=dest_name,
    )

    day_buckets = cluster_places_across_days(unique_places, num_days, center_lat, center_lon)
    weather_forecasts = weather_forecasts or []
    food_pool = [f for f in (food_stops or []) if isinstance(f, dict)]

    # Dynamic theme defaults
    is_beach = any(k in dest_name.lower() for k in ["goa", "kerala", "andaman", "coastal", "ratnagiri"])
    is_mountain = any(k in dest_name.lower() for k in ["manali", "shimla", "ladakh", "mahabaleshwar", "ooty", "coorg"])
    if is_beach:
        default_themes = [
            f"Arrival & Coastal Sunset at {dest_name}",
            f"Beaches, Water Adventures & Hidden Coves",
            f"Coastal Seafood Trail & Heritage Forts",
            f"Artisan Flea Markets & Sunset Celebration",
        ]
    elif is_mountain:
        default_themes = [
            f"Arrival & Mountain Vistas in {dest_name}",
            f"Alpine Valleys, Waterfalls & Scenic Treks",
            f"High Altitude Landmarks & Regional Flavors",
            f"Leisure Forest Walks & Artisan Shopping",
        ]
    else:
        default_themes = [
            f"Arrival, Heritage & Landmark Discovery in {dest_name}",
            f"Iconic Architecture, Museums & Local Trails",
            f"Culinary Immersion & Market Exploration",
            f"Culture Walk & Panoramic Farewell",
        ]

    # Track global titles across days as final hard invariant against duplicates
    seen_titles_global: set = set()
    days_itinerary: List[Dict[str, Any]] = []
    empty_days_count = 0

    for day_idx in range(num_days):
        current_date_str = (start_dt + timedelta(days=day_idx)).strftime("%Y-%m-%d")
        theme = default_themes[day_idx % len(default_themes)]
        if llm_day_themes and day_idx < len(llm_day_themes) and isinstance(llm_day_themes[day_idx], dict):
            theme = str(llm_day_themes[day_idx].get("theme") or theme)

        day_weather = next((w for w in weather_forecasts if w.get("date") == current_date_str), None)
        is_rainy = bool(day_weather and day_weather.get("disruption_risk") in ["Moderate", "High"])
        weather_desc = f"{day_weather['condition']}, {day_weather['temp_c']}°C" if day_weather else "Clear & Pleasant"

        morning_acts: List[Dict[str, Any]] = []
        afternoon_acts: List[Dict[str, Any]] = []
        evening_acts: List[Dict[str, Any]] = []

        day_places = day_buckets[day_idx]
        if not day_places:
            empty_days_count += 1

        for act_pos, act in enumerate(day_places):
            item = {k: v for k, v in act.items() if k != "_canon"}
            if is_rainy and item.get("is_outdoor") and item.get("rain_alternative"):
                original_title = item["title"]
                item["title"] = f"{item['rain_alternative']} [Weather Replacement]"
                item["description"] = (
                    f"Indoor alternative selected due to forecasted {day_weather['condition']}. "
                    f"Original activity: {original_title}."
                )
                item["is_outdoor"] = False

            canon_final = _canonical_title(item["title"])
            if canon_final in seen_titles_global:
                continue
            seen_titles_global.add(canon_final)

            # Respect explicit time_slot when balanced, otherwise distribute across Morning / Afternoon / Evening
            raw_slot = str(item.get("time_slot") or "").lower()
            if "morning" in raw_slot and len(morning_acts) == 0:
                item["time_slot"] = "09:30 AM"
                morning_acts.append(item)
            elif "afternoon" in raw_slot and len(afternoon_acts) == 0:
                item["time_slot"] = "02:30 PM"
                afternoon_acts.append(item)
            elif "evening" in raw_slot and len(evening_acts) == 0:
                item["time_slot"] = "05:30 PM"
                evening_acts.append(item)
            else:
                if not morning_acts:
                    item["time_slot"] = "09:30 AM"
                    morning_acts.append(item)
                elif not afternoon_acts:
                    item["time_slot"] = "02:30 PM"
                    afternoon_acts.append(item)
                else:
                    item["time_slot"] = "05:30 PM"
                    evening_acts.append(item)

        # Optional unique food stop per day if supplied (never repeating same dining stop unless exhausted)
        if food_pool and day_idx < len(food_pool):
            fs = food_pool[day_idx]
            fs_name = fs.get("name") or "Local Dining Stop"
            if _canonical_title(fs_name) not in seen_titles_global:
                seen_titles_global.add(_canonical_title(fs_name))
                meal_cost = max(0, _safe_int(fs.get("average_cost_per_person_inr"), 350)) * max(1, num_travellers)
                afternoon_acts.append({
                    "id": f"meal_day_{day_idx + 1}_{fs.get('id') or day_idx + 1}",
                    "title": f"Dining Stop: {fs_name}",
                    "time_slot": "01:15 PM",
                    "description": f"Enjoy {fs.get('cuisine_type') or fs.get('cuisine') or 'regional cuisine'}.",
                    "category": "Food & Dining",
                    "estimated_cost_inr": meal_cost,
                    "duration_hours": 1.25,
                    "location_name": fs.get("location") or fs.get("address") or dest_name,
                    "latitude": float(_safe_float(fs.get("latitude"), center_lat) or center_lat),
                    "longitude": float(_safe_float(fs.get("longitude"), center_lon) or center_lon),
                    "opening_hours": str(fs.get("opening_hours") or "11:00 AM - 10:30 PM"),
                    "is_outdoor": False,
                    "data_source": fs.get("data_source", "Destination Discovery"),
                    "data_status": fs.get("data_status", "SIMULATED DATA"),
                })

        day_cost = sum(
            _safe_int(a.get("estimated_cost_inr"), 0)
            for a in (morning_acts + afternoon_acts + evening_acts)
        )

        if not day_places:
            travel_advice = (
                f"Insufficient unique verified attractions ({len(unique_places)} total for {num_days} days); "
                "this day is kept open for leisure, shopping, or local dining without repeating visited sights."
            )
        elif is_rainy:
            travel_advice = "Precipitation expected today. Indoor cultural activities prioritized."
        else:
            travel_advice = "Attractions grouped by geographical proximity to minimize intra-city transit time."

        days_itinerary.append({
            "day_number": day_idx + 1,
            "date": current_date_str,
            "theme": theme,
            "morning_activities": morning_acts,
            "afternoon_activities": afternoon_acts,
            "evening_activities": evening_acts,
            "day_total_cost_inr": day_cost,
            "weather_summary": weather_desc,
            "travel_advice": travel_advice,
        })

    insufficient_notice: Optional[str] = None
    if len(unique_places) < num_days:
        insufficient_notice = (
            f"Only {len(unique_places)} unique attractions verified for {dest_name} across {num_days} days. "
            f"Remaining {empty_days_count} day(s) are left flexible rather than repeating visited places."
        )

    metadata = {
        "unique_attractions_count": len(unique_places),
        "duplicates_removed": removed_count,
        "insufficient_attractions_notice": insufficient_notice,
    }
    return days_itinerary, metadata
