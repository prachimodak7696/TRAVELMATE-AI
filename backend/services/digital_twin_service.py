"""
Digital Twin Service for TRAVELMATE AI.
Generates structured 3D spatial models, terrain elevations, 3D waypoints,
and multi-day route trajectories for destination exploration.
Flagship destination: Mahabaleshwar, Maharashtra.
"""

import sys
import os
import math
from typing import Dict, Any, List, Optional

# Ensure project root is in sys.path regardless of execution entrypoint
_project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
if _project_root not in sys.path:
    sys.path.insert(0, _project_root)

from backend.models.trip import (
    DigitalTwinData,
    DigitalTwinWaypoint,
    DigitalTwinRoute
)

MAHABALESHWAR_WAYPOINTS = [
    {
        "id": "dt_lingmala",
        "name": "Lingmala Waterfall & Valley",
        "category": "Waterfalls",
        "x": 18.5,
        "y": 1.4,
        "z": 2.2,
        "latitude": 17.9250,
        "longitude": 73.6820,
        "elevation_m": 1280,
        "landmark_type": "waterfall",
        "description": "Dramatic 600-foot multi-tier plunge surrounded by dense misty flora and Rainbow Falls view.",
        "photo_url": "https://images.unsplash.com/photo-1546587348-d12660c30c50?auto=format&fit=crop&w=800&q=80",
        "weather_impact": "Flow peaks post-monsoon; mist spray creates vivid morning rainbows.",
        "day_number": 1
    },
    {
        "id": "dt_venna_lake",
        "name": "Venna Lake",
        "category": "Adventure",
        "x": 6.2,
        "y": 1.2,
        "z": -1.5,
        "latitude": 17.9220,
        "longitude": 73.6660,
        "elevation_m": 1340,
        "landmark_type": "lake",
        "description": "Serene 28-acre mountain reservoir flanked by tall eucalyptus trees, offering rowboats and lakeside strawberry kiosks.",
        "photo_url": "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80",
        "weather_impact": "Calm water reflections on clear days; evening temperature drops rapidly.",
        "day_number": 1
    },
    {
        "id": "dt_wilson_point",
        "name": "Wilson Point (Sunrise Peak)",
        "category": "Photography",
        "x": 9.5,
        "y": 3.6,
        "z": -2.4,
        "latitude": 17.9210,
        "longitude": 73.6700,
        "elevation_m": 1439,
        "landmark_type": "viewpoint",
        "description": "Highest summit in Mahabaleshwar (1,439m) with 3 watchtowers delivering 360-degree Sahyadri horizon views.",
        "photo_url": "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=800&q=80",
        "weather_impact": "Morning cloud inversions make the summit feel like an island floating on fog.",
        "day_number": 1
    },
    {
        "id": "dt_pratapgad",
        "name": "Pratapgad Fort Citadel",
        "category": "Historical Places",
        "x": -52.0,
        "y": 5.2,
        "z": 8.5,
        "latitude": 17.9317,
        "longitude": 73.5786,
        "elevation_m": 1080,
        "landmark_type": "fortress",
        "description": "Formidable 17th-century mountain bastion built by Chhatrapati Shivaji Maharaj overlooking the Konkan coastal plains.",
        "photo_url": "https://images.unsplash.com/photo-1589308078059-be1415eab4c3?auto=format&fit=crop&w=800&q=80",
        "weather_impact": "Steep stone steps can be slippery under light rains; wear high-traction footwear.",
        "day_number": 2
    },
    {
        "id": "dt_arthurs_seat",
        "name": "Arthur's Seat (Queen of Points)",
        "category": "Mountains",
        "x": -15.4,
        "y": 5.8,
        "z": 46.0,
        "latitude": 17.9860,
        "longitude": 73.6370,
        "elevation_m": 1340,
        "landmark_type": "viewpoint",
        "description": "Perched 600m above the Savitri River basin; famous for upward air currents where light objects thrown float back up.",
        "photo_url": "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80",
        "weather_impact": "High-altitude winds; fog can roll in rapidly in the afternoon.",
        "day_number": 2
    },
    {
        "id": "dt_kates_point",
        "name": "Elephant's Head & Kate's Point",
        "category": "Photography",
        "x": 34.0,
        "y": 2.9,
        "z": 9.2,
        "latitude": 17.9350,
        "longitude": 73.7010,
        "elevation_m": 1290,
        "landmark_type": "viewpoint",
        "description": "Naturally sculpted rock projection shaped like an elephant trunk overlooking the azure Dhom Dam reservoir.",
        "photo_url": "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=800&q=80",
        "weather_impact": "Golden hour lighting between 4:30 PM and 6:00 PM is superlative for group portraits.",
        "day_number": 2
    },
    {
        "id": "dt_mapro_garden",
        "name": "Mapro Garden Strawberry Estate",
        "category": "Food",
        "x": 62.0,
        "y": 1.1,
        "z": -4.2,
        "latitude": 17.9180,
        "longitude": 73.7380,
        "elevation_m": 1250,
        "landmark_type": "orchard",
        "description": "Lush strawberry orchards, open-air pizza ovens, and chocolate confectionery factory tour. Rainproof dining lounges.",
        "photo_url": "https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=800&q=80",
        "weather_impact": "All-weather indoor dining and sheltered berry processing tours.",
        "day_number": 3
    },
    {
        "id": "dt_connaught_peak",
        "name": "Connaught Peak",
        "category": "Adventure",
        "x": 2.1,
        "y": 4.1,
        "z": 12.0,
        "latitude": 17.9380,
        "longitude": 73.6610,
        "elevation_m": 1400,
        "landmark_type": "viewpoint",
        "description": "Sahyadri pinnacle offering simultaneous sightlines of Venna Lake and the historic forts of Torna and Kamalgad.",
        "photo_url": "https://images.unsplash.com/photo-1517824806704-9040b037703b?auto=format&fit=crop&w=800&q=80",
        "weather_impact": "Moderate uphill trek through shaded oak and pine forest cover.",
        "day_number": 3
    },
    {
        "id": "dt_zostel_stay",
        "name": "Basecamp (Zostel Valley / Resort)",
        "category": "Resort",
        "x": 17.2,
        "y": 1.5,
        "z": 1.6,
        "latitude": 17.9248,
        "longitude": 73.6812,
        "elevation_m": 1300,
        "landmark_type": "resort",
        "description": "Group lodging hub with panoramic Sahyadri balcony, evening bonfire pit, and common recreation hub.",
        "photo_url": "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80",
        "weather_impact": "Protected valley microclimate with cozy fire pit warming.",
        "day_number": 1
    }
]

def generate_route_interpolation(p1: List[float], p2: List[float], num_steps: int = 6) -> List[List[float]]:
    """Generates smooth curved intermediate 3D coordinates between waypoints."""
    points = []
    for i in range(num_steps + 1):
        t = i / float(num_steps)
        # Bezier-like terrain adherence with slight elevation bump
        x = round(p1[0] + (p2[0] - p1[0]) * t, 2)
        z = round(p1[2] + (p2[2] - p1[2]) * t, 2)
        elevation_curve = math.sin(t * math.pi) * 0.8
        y = round(p1[1] + (p2[1] - p1[1]) * t + elevation_curve, 2)
        points.append([x, y, z])
    return points

class DigitalTwinService:
    @staticmethod
    def get_digital_twin_for_destination(
        dest_id: str = "destination",
        weather_condition: str = "Sunny",
        itinerary: Optional[List[Dict[str, Any]]] = None,
    ) -> DigitalTwinData:
        dest_str = str(dest_id or "destination").lower()
        is_mahabaleshwar = "maha" in dest_str

        # Preset weather effects for 3D engine
        cond = str(weather_condition or "Sunny").lower()
        if "rain" in cond or "shower" in cond:
            weather_preset = "rainy"
        elif "mist" in cond or "fog" in cond or "cloud" in cond:
            weather_preset = "misty"
        elif "sunset" in cond or "evening" in cond:
            weather_preset = "sunset"
        else:
            weather_preset = "sunny"

        if is_mahabaleshwar and not itinerary:
            waypoints = [DigitalTwinWaypoint(**wp) for wp in MAHABALESHWAR_WAYPOINTS]
            
            # Day 1 Route: Basecamp -> Lingmala -> Venna Lake -> Wilson Point
            p_base = [17.2, 1.5, 1.6]
            p_lingmala = [18.5, 1.4, 2.2]
            p_venna = [6.2, 1.2, -1.5]
            p_wilson = [9.5, 3.6, -2.4]

            route_day1_pts = []
            route_day1_pts.extend(generate_route_interpolation(p_base, p_lingmala))
            route_day1_pts.extend(generate_route_interpolation(p_lingmala, p_venna))
            route_day1_pts.extend(generate_route_interpolation(p_venna, p_wilson))

            day1_route = DigitalTwinRoute(
                day_number=1,
                day_theme="Waterfalls, Lake Boating & Sunset Panorama",
                points_3d=route_day1_pts,
                total_distance_km=14.5,
                elevation_gain_m=280,
                waypoints=["Basecamp", "Lingmala Waterfall", "Venna Lake", "Wilson Point"]
            )

            # Day 2 Route: Basecamp -> Pratapgad Fort -> Arthur's Seat -> Elephant's Head
            p_pratap = [-52.0, 5.2, 8.5]
            p_arthur = [-15.4, 5.8, 46.0]
            p_kate = [34.0, 2.9, 9.2]

            route_day2_pts = []
            route_day2_pts.extend(generate_route_interpolation(p_base, p_pratap, 10))
            route_day2_pts.extend(generate_route_interpolation(p_pratap, p_arthur, 10))
            route_day2_pts.extend(generate_route_interpolation(p_arthur, p_kate, 10))

            day2_route = DigitalTwinRoute(
                day_number=2,
                day_theme="Historical Citadel & Dramatic Cliff Abyss",
                points_3d=route_day2_pts,
                total_distance_km=42.0,
                elevation_gain_m=620,
                waypoints=["Basecamp", "Pratapgad Fort", "Arthur's Seat", "Elephant's Head Point"]
            )

            # Day 3 Route: Basecamp -> Mapro Garden -> Connaught Peak -> Town Bazaar
            p_mapro = [62.0, 1.1, -4.2]
            p_connaught = [2.1, 4.1, 12.0]
            p_bazaar = [14.0, 1.3, 0.5]

            route_day3_pts = []
            route_day3_pts.extend(generate_route_interpolation(p_base, p_mapro, 8))
            route_day3_pts.extend(generate_route_interpolation(p_mapro, p_connaught, 8))
            route_day3_pts.extend(generate_route_interpolation(p_connaught, p_bazaar, 6))

            day3_route = DigitalTwinRoute(
                day_number=3,
                day_theme="Strawberry Estates, Peak Trails & Local Culture",
                points_3d=route_day3_pts,
                total_distance_km=21.0,
                elevation_gain_m=340,
                waypoints=["Basecamp", "Mapro Garden", "Connaught Peak", "Mahabaleshwar Bazaar"]
            )

            return DigitalTwinData(
                destination_id="mahabaleshwar",
                destination_name="Mahabaleshwar Digital Twin",
                center_latitude=17.9237,
                center_longitude=73.6586,
                base_elevation_m=1080,
                peak_elevation_m=1439,
                weather_preset=weather_preset,
                waypoints=waypoints,
                daily_routes=[day1_route, day2_route, day3_route],
                terrain_features=[
                    "Western Ghats Sahyadri mountain escarpments",
                    "Deep Savitri river canyon gorges",
                    "Dense evergreen semi-tropical forest canopy",
                    "High-altitude mountain lakes and cascades"
                ]
            )

        # Dynamic Digital Twin generation for any destination or modified itinerary
        from backend.services.journey_service import resolve_coordinates
        dest_title = (dest_id or "Destination").replace("_", " ").title()
        coords = resolve_coordinates(dest_title)

        def _classify_landmark(cat: str, name: str) -> str:
            text = f"{cat} {name}".lower()
            if any(k in text for k in ["fort", "palace", "heritage", "temple", "monument", "mahal", "museum"]):
                return "fortress"
            if any(k in text for k in ["fall", "cascade", "river", "stream"]):
                return "waterfall"
            if any(k in text for k in ["lake", "beach", "bay", "sea", "coast", "island"]):
                return "lake"
            if any(k in text for k in ["garden", "farm", "park", "market", "food", "cafe", "restaurant"]):
                return "orchard"
            if any(k in text for k in ["hotel", "resort", "stay", "check-in", "basecamp"]):
                return "resort"
            return "viewpoint"

        gen_waypoints: List[DigitalTwinWaypoint] = []
        daily_routes: List[DigitalTwinRoute] = []

        if itinerary and isinstance(itinerary, list):
            for day_idx, day in enumerate(itinerary):
                day_num = int(day.get("day_number") or (day_idx + 1)) if isinstance(day, dict) else getattr(day, "day_number", day_idx + 1)
                day_theme = (day.get("theme") if isinstance(day, dict) else getattr(day, "theme", None)) or f"Day {day_num} Exploration"
                slots = ["morning_activities", "afternoon_activities", "evening_activities"]
                day_acts: List[Any] = []
                for slot in slots:
                    items = day.get(slot, []) if isinstance(day, dict) else getattr(day, slot, [])
                    if items:
                        day_acts.extend(items)

                day_pts_3d: List[List[float]] = []
                day_wp_names: List[str] = []

                for act_idx, act in enumerate(day_acts):
                    title = act.get("title") if isinstance(act, dict) else getattr(act, "title", None)
                    title = title or f"Stop {act_idx + 1}"
                    category = (act.get("category") if isinstance(act, dict) else getattr(act, "category", None)) or "Attraction"
                    desc = (act.get("description") if isinstance(act, dict) else getattr(act, "description", None)) or f"Planned itinerary stop in {dest_title}."
                    lat_raw = act.get("latitude") if isinstance(act, dict) else getattr(act, "latitude", None)
                    lon_raw = act.get("longitude") if isinstance(act, dict) else getattr(act, "longitude", None)
                    try:
                        lat = float(lat_raw) if lat_raw not in (None, "") else None
                        lon = float(lon_raw) if lon_raw not in (None, "") else None
                    except (TypeError, ValueError):
                        lat, lon = None, None

                    angle = (day_idx * 1.9 + act_idx * 1.35)
                    radius = 16.0 + (act_idx % 3) * 11.0
                    if lat is not None and lon is not None and abs(lat - coords[0]) > 0.0005:
                        x = max(-58.0, min(58.0, round((lon - coords[1]) * 420.0, 2)))
                        z = max(-58.0, min(58.0, round(-(lat - coords[0]) * 420.0, 2)))
                    else:
                        x = round(math.cos(angle) * radius, 2)
                        z = round(math.sin(angle) * radius, 2)
                        lat = round(coords[0] + (-z / 420.0), 4)
                        lon = round(coords[1] + (x / 420.0), 4)

                    l_type = _classify_landmark(category, title)
                    y = round(1.5 + (act_idx % 4) * 1.1 + (0.6 if l_type in ("viewpoint", "fortress") else 0.0), 2)
                    wp_id = f"dt_d{day_num}_{act_idx + 1}"
                    gen_waypoints.append(
                        DigitalTwinWaypoint(
                            id=wp_id,
                            name=title,
                            category=category,
                            x=x,
                            y=y,
                            z=z,
                            latitude=float(lat),
                            longitude=float(lon),
                            elevation_m=round(80 + y * 95),
                            landmark_type=l_type,
                            description=desc,
                            photo_url="https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80",
                            weather_impact=f"Synchronized for {weather_condition} conditions",
                            day_number=day_num,
                        )
                    )
                    day_wp_names.append(title)
                    cur_pt = [x, y, z]
                    if day_pts_3d:
                        day_pts_3d.extend(generate_route_interpolation(day_pts_3d[-1], cur_pt, 6)[1:])
                    else:
                        day_pts_3d.append(cur_pt)

                if day_pts_3d:
                    if len(day_pts_3d) == 1:
                        p0 = day_pts_3d[0]
                        day_pts_3d.append([round(p0[0] + 6.0, 2), p0[1], round(p0[2] + 4.0, 2)])
                    daily_routes.append(
                        DigitalTwinRoute(
                            day_number=day_num,
                            day_theme=day_theme,
                            points_3d=day_pts_3d,
                            total_distance_km=round(max(6.0, len(day_wp_names) * 7.5), 1),
                            elevation_gain_m=round(90 + len(day_wp_names) * 45),
                            waypoints=day_wp_names,
                        )
                    )

        if not gen_waypoints:
            gen_waypoints = [
                DigitalTwinWaypoint(
                    id="dt_gen_1",
                    name=f"{dest_title} Central Landmark",
                    category="Culture",
                    x=0.0,
                    y=1.0,
                    z=0.0,
                    latitude=coords[0],
                    longitude=coords[1],
                    elevation_m=50,
                    landmark_type="resort",
                    description=f"Central orientation point for {dest_title}.",
                    photo_url="https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=800&q=80",
                    weather_impact="Standard conditions",
                    day_number=1,
                ),
                DigitalTwinWaypoint(
                    id="dt_gen_2",
                    name=f"{dest_title} Scenic Excursion",
                    category="Nature",
                    x=25.0,
                    y=2.5,
                    z=15.0,
                    latitude=round(coords[0] + 0.02, 4),
                    longitude=round(coords[1] + 0.02, 4),
                    elevation_m=120,
                    landmark_type="viewpoint",
                    description="Scenic panorama and photography spot.",
                    photo_url="https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80",
                    weather_impact="Outdoor visibility",
                    day_number=1,
                ),
                DigitalTwinWaypoint(
                    id="dt_gen_3",
                    name=f"{dest_title} Historic Heritage Site",
                    category="Historical Places",
                    x=-20.0,
                    y=1.8,
                    z=30.0,
                    latitude=round(coords[0] - 0.02, 4),
                    longitude=round(coords[1] - 0.015, 4),
                    elevation_m=80,
                    landmark_type="fortress",
                    description="Historic cultural landmark.",
                    photo_url="https://images.unsplash.com/photo-1589308078059-be1415eab4c3?auto=format&fit=crop&w=800&q=80",
                    weather_impact="Covered interior corridors available",
                    day_number=2,
                ),
            ]
            daily_routes = [
                DigitalTwinRoute(
                    day_number=1,
                    day_theme="Orientation & Highlights",
                    points_3d=[[0, 1, 0], [12, 1.8, 7], [25, 2.5, 15], [-20, 1.8, 30]],
                    total_distance_km=18.0,
                    elevation_gain_m=150,
                    waypoints=[wp.name for wp in gen_waypoints],
                )
            ]

        return DigitalTwinData(
            destination_id=dest_id or "destination",
            destination_name=f"{dest_title} 3D Digital Twin",
            center_latitude=coords[0],
            center_longitude=coords[1],
            base_elevation_m=10,
            peak_elevation_m=max(350, max((w.elevation_m for w in gen_waypoints), default=350)),
            weather_preset=weather_preset,
            waypoints=gen_waypoints,
            daily_routes=daily_routes,
            terrain_features=[
                f"Synchronized 3D route topology for {dest_title}",
                f"{len(gen_waypoints)} mapped waypoints across {len(daily_routes)} day trajectory",
            ],
        )

digital_twin_service = DigitalTwinService()

if __name__ == "__main__":
    print("Executing DigitalTwinService self-test...")
    dt = digital_twin_service.get_digital_twin_for_destination("Mahabaleshwar", "Sunny")
    print(f"Digital Twin for: {dt.destination_name}")
    print(f"  Elevation: {dt.base_elevation_m}m - {dt.peak_elevation_m}m MSL")
    print(f"  Waypoints count: {len(dt.waypoints)}")
    print(f"  Daily Routes count: {len(dt.daily_routes)}")
