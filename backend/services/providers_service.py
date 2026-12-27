"""
External Provider Integration Service for TRAVELMATE AI.
Supports:
- Destination geocoding (Google Geocoding / OpenStreetMap Nominatim / deterministic rule fallback)
- Destination & location-aware POI search (Google Places API / OpenStreetMap Nominatim)
- Hotel discovery (Amadeus Hotel List & Offers API / Google Places lodging / OSM Nominatim)
- Restaurant discovery with dietary filters (Google Places / OSM Nominatim)
- Road routing & distance matrix (Google Directions API / OpenStreetMap OSRM / Haversine estimator)

Every response explicitly includes honest provenance:
  data_status in {"LIVE DATA", "ESTIMATED DATA", "RULE-BASED DATA", "SIMULATED DATA", "UNAVAILABLE"}
and never fabricates provider ratings, review counts, prices, or availability.
"""

import logging
import math
import time
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple

import httpx

from backend.config import settings

logger = logging.getLogger("travelmate.providers")

OSM_USER_AGENT = "TravelMateAI/2.0 (Educational Travel Planner)"

CATEGORY_TO_GOOGLE_TYPE: Dict[str, str] = {
    "tourist_attraction": "tourist_attraction",
    "attractions": "tourist_attraction",
    "historical": "museum",
    "nature": "park",
    "adventure": "amusement_park",
    "restaurant": "restaurant",
    "restaurants": "restaurant",
    "cafe": "cafe",
    "hotel": "lodging",
    "hotels": "lodging",
    "shopping": "shopping_mall",
    "hospital": "hospital",
    "pharmacy": "pharmacy",
    "police": "police",
    "fuel": "gas_station",
    "atm": "atm",
}

CATEGORY_TO_OSM_QUERIES: Dict[str, List[str]] = {
    "tourist_attraction": ["museum", "fort", "temple", "beach", "viewpoint"],
    "attractions": ["museum", "fort", "temple", "beach", "waterfall"],
    "historical": ["fort", "palace", "museum", "temple", "monument"],
    "nature": ["waterfall", "lake", "park", "beach", "hill"],
    "adventure": ["trek", "boating", "water sports", "trail", "park"],
    "restaurant": ["restaurant", "dining"],
    "restaurants": ["restaurant", "dining"],
    "cafe": ["cafe", "coffee"],
    "hotel": ["hotel", "resort", "guesthouse"],
    "hotels": ["hotel", "resort"],
    "shopping": ["market", "mall", "bazaar"],
    "facility": ["hospital", "pharmacy", "police", "fuel", "atm"],
    "hospital": ["hospital"],
    "pharmacy": ["pharmacy"],
    "police": ["police"],
    "fuel": ["fuel"],
    "atm": ["atm"],
}


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (
        math.sin(dlat / 2.0) ** 2
        + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2.0) ** 2
    )
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(max(0.0, 1.0 - a)))
    return round(r * c, 2)


def _viewbox_for_radius(lat: float, lon: float, radius_meters: int) -> str:
    radius_km = max(0.5, min(80.0, radius_meters / 1000.0))
    dlat = radius_km / 111.0
    cos_lat = max(0.2, abs(math.cos(math.radians(lat))))
    dlon = radius_km / (111.0 * cos_lat)
    return f"{lon - dlon:.5f},{lat + dlat:.5f},{lon + dlon:.5f},{lat - dlat:.5f}"


class TravelProvidersService:
    """Unified, provenance-aware external API service."""

    def __init__(self) -> None:
        self._geocode_cache: Dict[str, Dict[str, Any]] = {}
        self._amadeus_token: Optional[str] = None
        self._amadeus_token_exp: float = 0.0

    # ------------------------------------------------------------------
    # 1. GEOCODING
    # ------------------------------------------------------------------
    async def geocode_location(self, place_name: str) -> Dict[str, Any]:
        clean = (place_name or "").strip()
        if not clean:
            return {
                "found": False,
                "name": "",
                "latitude": None,
                "longitude": None,
                "data_status": "UNAVAILABLE",
                "data_source": "None",
                "error": "Location name is empty.",
                "retrieved_at": _now_iso(),
            }

        cache_key = clean.lower()
        if cache_key in self._geocode_cache:
            return dict(self._geocode_cache[cache_key])

        # Try Google Geocoding if configured
        if settings.has_google_maps_key:
            try:
                async with httpx.AsyncClient(timeout=8.0) as client:
                    resp = await client.get(
                        "https://maps.googleapis.com/maps/api/geocode/json",
                        params={"address": clean, "key": settings.GOOGLE_MAPS_API_KEY},
                    )
                if resp.status_code == 200:
                    payload = resp.json()
                    results = payload.get("results", [])
                    if results:
                        top = results[0]
                        loc = top.get("geometry", {}).get("location", {})
                        out = {
                            "found": True,
                            "name": clean.title(),
                            "address": top.get("formatted_address"),
                            "provider_id": top.get("place_id"),
                            "latitude": float(loc["lat"]),
                            "longitude": float(loc["lng"]),
                            "data_status": "LIVE DATA",
                            "data_source": "Google Geocoding API",
                            "retrieved_at": _now_iso(),
                        }
                        self._geocode_cache[cache_key] = out
                        return dict(out)
            except Exception as e:
                logger.warning(f"Google Geocoding failed for '{clean}': {type(e).__name__}")

        # Try OpenStreetMap Nominatim (live keyless geocoding)
        try:
            async with httpx.AsyncClient(timeout=6.0) as client:
                resp = await client.get(
                    "https://nominatim.openstreetmap.org/search",
                    params={"q": clean, "format": "jsonv2", "limit": 1, "addressdetails": 1},
                    headers={"User-Agent": OSM_USER_AGENT},
                )
            if resp.status_code == 200:
                items = resp.json()
                if isinstance(items, list) and items:
                    top = items[0]
                    out = {
                        "found": True,
                        "name": top.get("name") or clean.title(),
                        "address": top.get("display_name"),
                        "provider_id": f"osm:{top.get('osm_type', 'node')}:{top.get('osm_id', top.get('place_id'))}",
                        "latitude": float(top["lat"]),
                        "longitude": float(top["lon"]),
                        "data_status": "LIVE DATA",
                        "data_source": "OpenStreetMap Nominatim",
                        "retrieved_at": _now_iso(),
                    }
                    self._geocode_cache[cache_key] = out
                    return dict(out)
        except Exception as e:
            logger.warning(f"OSM Nominatim geocoding failed for '{clean}': {type(e).__name__}")

        # Deterministic city coordinates rule fallback
        from backend.services.journey_service import KNOWN_CITY_COORDINATES, resolve_coordinates

        is_known = any(k in cache_key or cache_key in k for k in KNOWN_CITY_COORDINATES)
        lat, lon = resolve_coordinates(clean)
        return {
            "found": True,
            "name": clean.title(),
            "address": clean.title(),
            "provider_id": None,
            "latitude": lat,
            "longitude": lon,
            "data_status": "RULE-BASED DATA" if is_known else "ESTIMATED DATA",
            "data_source": "Curated City Coordinate Table" if is_known else "Deterministic Fallback Coordinates",
            "retrieved_at": _now_iso(),
        }

    # ------------------------------------------------------------------
    # 2. DESTINATION SEARCH & NEARBY DISCOVERY (GOOGLE PLACES + OSM)
    # ------------------------------------------------------------------
    async def _query_google_places(
        self,
        query: str,
        lat: float,
        lon: float,
        radius_meters: int,
        place_type: Optional[str] = None,
        limit: int = 12,
    ) -> Tuple[List[Dict[str, Any]], Optional[str]]:
        if not settings.has_google_maps_key:
            return [], "GOOGLE_MAPS_API_KEY not configured."

        params: Dict[str, Any] = {
            "location": f"{lat},{lon}",
            "radius": min(50000, max(200, radius_meters)),
            "key": settings.GOOGLE_MAPS_API_KEY,
        }
        if place_type:
            params["type"] = place_type
        if query:
            params["keyword"] = query

        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                resp = await client.get(
                    "https://maps.googleapis.com/maps/api/place/nearbysearch/json",
                    params=params,
                )
            if resp.status_code != 200:
                return [], f"Google Places HTTP {resp.status_code}"
            body = resp.json()
            status = body.get("status", "UNKNOWN")
            if status not in ("OK", "ZERO_RESULTS"):
                return [], f"Google Places status: {status}"

            places: List[Dict[str, Any]] = []
            max_km = max(0.5, radius_meters / 1000.0)
            now_ts = _now_iso()
            for item in body.get("results", [])[:limit]:
                loc = item.get("geometry", {}).get("location", {})
                if "lat" not in loc or "lng" not in loc:
                    continue
                p_lat, p_lon = float(loc["lat"]), float(loc["lng"])
                dist_km = haversine_km(lat, lon, p_lat, p_lon)
                if dist_km > max_km * 1.15:
                    continue
                opening_raw = item.get("opening_hours") or {}
                opening_str = (
                    "Open now" if opening_raw.get("open_now") is True else
                    "Closed now" if opening_raw.get("open_now") is False else None
                )
                places.append({
                    "name": item.get("name"),
                    "category": (item.get("types") or ["place"])[0],
                    "address": item.get("vicinity") or item.get("formatted_address"),
                    "latitude": p_lat,
                    "longitude": p_lon,
                    "provider_id": item.get("place_id"),
                    "rating": item.get("rating"),
                    "review_count": item.get("user_ratings_total"),
                    "opening_hours": opening_str,
                    "distance_km": dist_km,
                    "data_source": "Google Places API",
                    "data_status": "LIVE DATA",
                    "retrieved_at": now_ts,
                })
            return places, None
        except Exception as e:
            return [], f"Google Places request error: {type(e).__name__}"

    async def _query_osm_places(
        self,
        queries: List[str],
        lat: float,
        lon: float,
        radius_meters: int,
        category_label: str,
        limit: int = 12,
    ) -> Tuple[List[Dict[str, Any]], Optional[str]]:
        vb = _viewbox_for_radius(lat, lon, radius_meters)
        max_km = max(0.5, radius_meters / 1000.0)
        seen_ids = set()
        seen_names = set()
        places: List[Dict[str, Any]] = []
        now_ts = _now_iso()
        last_err: Optional[str] = None

        async with httpx.AsyncClient(timeout=7.0) as client:
            for q in queries[:3]:
                if len(places) >= limit:
                    break
                try:
                    resp = await client.get(
                        "https://nominatim.openstreetmap.org/search",
                        params={
                            "q": q,
                            "format": "jsonv2",
                            "bounded": 1,
                            "viewbox": vb,
                            "limit": min(15, limit),
                            "extratags": 1,
                            "addressdetails": 1,
                        },
                        headers={"User-Agent": OSM_USER_AGENT},
                    )
                    if resp.status_code != 200:
                        last_err = f"OSM Nominatim HTTP {resp.status_code}"
                        continue
                    items = resp.json()
                    if not isinstance(items, list):
                        continue
                    for item in items:
                        pid = f"osm:{item.get('osm_type', 'node')}:{item.get('osm_id', item.get('place_id'))}"
                        raw_name = (item.get("name") or "").strip()
                        if not raw_name:
                            raw_name = (item.get("display_name") or "").split(",")[0].strip()
                        if not raw_name:
                            continue
                        norm_name = raw_name.lower()
                        if pid in seen_ids or norm_name in seen_names:
                            continue
                        p_lat = float(item["lat"])
                        p_lon = float(item["lon"])
                        dist_km = haversine_km(lat, lon, p_lat, p_lon)
                        if dist_km > max_km:
                            continue
                        seen_ids.add(pid)
                        seen_names.add(norm_name)
                        extratags = item.get("extratags") or {}
                        places.append({
                            "name": raw_name,
                            "category": item.get("type") or category_label,
                            "address": item.get("display_name"),
                            "latitude": p_lat,
                            "longitude": p_lon,
                            "provider_id": pid,
                            "rating": None,  # OSM does not supply verified user ratings
                            "review_count": None,
                            "opening_hours": extratags.get("opening_hours"),
                            "cuisine": extratags.get("cuisine"),
                            "distance_km": dist_km,
                            "data_source": "OpenStreetMap Nominatim",
                            "data_status": "LIVE DATA",
                            "retrieved_at": now_ts,
                        })
                        if len(places) >= limit:
                            break
                except Exception as e:
                    last_err = f"OSM Nominatim error: {type(e).__name__}"

        places.sort(key=lambda x: x["distance_km"])
        return places, last_err

    async def discover_places(
        self,
        destination: Optional[str] = None,
        category: str = "tourist_attraction",
        query: Optional[str] = None,
        lat: Optional[float] = None,
        lon: Optional[float] = None,
        radius_meters: int = 8000,
        limit: int = 12,
    ) -> Dict[str, Any]:
        """
        Location-aware place discovery around destination, attraction, hotel, or GPS coordinates.
        """
        cat_clean = (category or "tourist_attraction").strip().lower()
        radius_meters = max(250, min(50000, int(radius_meters or 8000)))

        anchor_info: Dict[str, Any]
        if lat is not None and lon is not None:
            anchor_info = {
                "name": destination or "Custom Coordinates",
                "latitude": float(lat),
                "longitude": float(lon),
                "data_status": "LIVE DATA",
                "data_source": "Provided Coordinates",
            }
        elif destination and destination.strip():
            anchor_info = await self.geocode_location(destination.strip())
            if not anchor_info.get("found") or anchor_info.get("latitude") is None:
                return {
                    "anchor": anchor_info,
                    "radius_meters": radius_meters,
                    "category": cat_clean,
                    "data_status": "UNAVAILABLE",
                    "data_source": "None",
                    "provider_error": anchor_info.get("error") or "Unable to resolve coordinates.",
                    "places": [],
                    "retrieved_at": _now_iso(),
                }
        else:
            return {
                "anchor": None,
                "radius_meters": radius_meters,
                "category": cat_clean,
                "data_status": "UNAVAILABLE",
                "data_source": "None",
                "provider_error": "Provide destination name or latitude/longitude coordinates.",
                "places": [],
                "retrieved_at": _now_iso(),
            }

        a_lat = float(anchor_info["latitude"])
        a_lon = float(anchor_info["longitude"])
        g_type = CATEGORY_TO_GOOGLE_TYPE.get(cat_clean)

        # 1. Google Places if configured
        if settings.has_google_maps_key:
            g_places, g_err = await self._query_google_places(
                query=query or "",
                lat=a_lat,
                lon=a_lon,
                radius_meters=radius_meters,
                place_type=g_type,
                limit=limit,
            )
            if g_places:
                return {
                    "anchor": anchor_info,
                    "radius_meters": radius_meters,
                    "category": cat_clean,
                    "data_status": "LIVE DATA",
                    "data_source": "Google Places API",
                    "provider_error": None,
                    "places": g_places,
                    "retrieved_at": _now_iso(),
                }
            if g_err and not g_places:
                logger.warning(f"Google Places returned no results/error ({g_err}); checking OSM Nominatim.")

        # 2. Live OpenStreetMap Nominatim bounded search
        osm_queries = [query.strip()] if (query and query.strip()) else CATEGORY_TO_OSM_QUERIES.get(cat_clean, [cat_clean])
        osm_places, osm_err = await self._query_osm_places(
            queries=osm_queries,
            lat=a_lat,
            lon=a_lon,
            radius_meters=radius_meters,
            category_label=cat_clean,
            limit=limit,
        )
        if osm_places:
            return {
                "anchor": anchor_info,
                "radius_meters": radius_meters,
                "category": cat_clean,
                "data_status": "LIVE DATA",
                "data_source": "OpenStreetMap Nominatim",
                "provider_error": None,
                "places": osm_places,
                "retrieved_at": _now_iso(),
            }

        return {
            "anchor": anchor_info,
            "radius_meters": radius_meters,
            "category": cat_clean,
            "data_status": "UNAVAILABLE",
            "data_source": "Google Places (unconfigured)" if not settings.has_google_maps_key else "Google Places & OSM Nominatim",
            "provider_error": osm_err or "No live places returned within requested search radius.",
            "places": [],
            "retrieved_at": _now_iso(),
        }

    # ------------------------------------------------------------------
    # 3. HOTEL DISCOVERY (AMADEUS -> GOOGLE PLACES -> OSM -> HONEST UNAVAILABLE)
    # ------------------------------------------------------------------
    async def _get_amadeus_token(self) -> Tuple[Optional[str], Optional[str]]:
        if not settings.has_amadeus_key:
            return None, "Amadeus credentials not configured."
        now = time.monotonic()
        if self._amadeus_token and now < self._amadeus_token_exp:
            return self._amadeus_token, None
        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                resp = await client.post(
                    "https://test.api.amadeus.com/v1/security/oauth2/token",
                    data={
                        "grant_type": "client_credentials",
                        "client_id": settings.AMADEUS_CLIENT_ID,
                        "client_secret": settings.AMADEUS_CLIENT_SECRET,
                    },
                )
            if resp.status_code != 200:
                return None, f"Amadeus OAuth returned HTTP {resp.status_code}"
            body = resp.json()
            self._amadeus_token = body.get("access_token")
            self._amadeus_token_exp = now + max(60, int(body.get("expires_in", 1200)) - 30)
            return self._amadeus_token, None
        except Exception as e:
            return None, f"Amadeus OAuth error: {type(e).__name__}"

    async def discover_hotels(
        self,
        destination: str,
        budget_max_per_night: Optional[int] = None,
        tier_preference: Optional[str] = None,
        radius_meters: int = 12000,
        limit: int = 10,
    ) -> Dict[str, Any]:
        """
        Queries Amadeus Hotel API if configured, else Google Places lodging, else live OSM hotels.
        Never fabricates prices, ratings, or availability when provider does not supply them.
        """
        anchor = await self.geocode_location(destination)
        a_lat = anchor.get("latitude")
        a_lon = anchor.get("longitude")
        now_ts = _now_iso()

        # 1. Amadeus Hotel API (if configured)
        if settings.has_amadeus_key:
            token, tok_err = await self._get_amadeus_token()
            if token:
                try:
                    async with httpx.AsyncClient(timeout=10.0) as client:
                        headers = {"Authorization": f"Bearer {token}"}
                        if a_lat is not None and a_lon is not None:
                            h_resp = await client.get(
                                "https://test.api.amadeus.com/v1/reference-data/locations/hotels/by-geocode",
                                params={"latitude": a_lat, "longitude": a_lon, "radius": max(1, radius_meters // 1000), "radiusUnit": "KM"},
                                headers=headers,
                            )
                        else:
                            h_resp = None
                    if h_resp and h_resp.status_code == 200:
                        raw_hotels = h_resp.json().get("data", [])[:limit]
                        hotel_ids = [h.get("hotelId") for h in raw_hotels if h.get("hotelId")][:8]
                        offers_by_id: Dict[str, Dict[str, Any]] = {}
                        if hotel_ids:
                            async with httpx.AsyncClient(timeout=10.0) as client:
                                o_resp = await client.get(
                                    "https://test.api.amadeus.com/v3/shopping/hotel-offers",
                                    params={"hotelIds": ",".join(hotel_ids), "adults": 2},
                                    headers=headers,
                                )
                            if o_resp.status_code == 200:
                                for entry in o_resp.json().get("data", []):
                                    hid = entry.get("hotel", {}).get("hotelId")
                                    if hid:
                                        offers_by_id[hid] = entry
                        hotels_out: List[Dict[str, Any]] = []
                        for h in raw_hotels:
                            hid = h.get("hotelId")
                            geo = h.get("geoCode") or {}
                            offer_entry = offers_by_id.get(hid, {})
                            first_offer = (offer_entry.get("offers") or [{}])[0]
                            price_info = first_offer.get("price") or {}
                            raw_total = price_info.get("total")
                            price_val = float(raw_total) if raw_total is not None else None
                            if budget_max_per_night and price_val and price_val > budget_max_per_night:
                                continue
                            hotels_out.append({
                                "name": h.get("name"),
                                "provider_id": hid,
                                "address": ", ".join(filter(None, [
                                    (h.get("address") or {}).get("cityName"),
                                    (h.get("address") or {}).get("countryCode"),
                                ])) or None,
                                "latitude": geo.get("latitude"),
                                "longitude": geo.get("longitude"),
                                "rating": None,
                                "price": price_val,
                                "currency": price_info.get("currency"),
                                "available": bool(offer_entry.get("available")) if offer_entry else None,
                                "data_source": "Amadeus Hotel API",
                                "data_status": "LIVE DATA",
                                "retrieved_at": now_ts,
                            })
                        if hotels_out:
                            return {
                                "anchor": anchor,
                                "data_status": "LIVE DATA",
                                "data_source": "Amadeus Hotel API",
                                "provider_error": None,
                                "hotels": hotels_out,
                                "retrieved_at": now_ts,
                            }
                except Exception as e:
                    tok_err = f"Amadeus request error: {type(e).__name__}"
            logger.warning(f"Amadeus hotel lookup fallback triggered: {tok_err}")

        # 2. Google Places Lodging or Live OSM Hotels (never fabricates pricing/availability)
        disc = await self.discover_places(
            destination=destination,
            category="hotel",
            lat=a_lat,
            lon=a_lon,
            radius_meters=radius_meters,
            limit=limit,
        )
        hotels = []
        for p in disc.get("places", []):
            hotels.append({
                **p,
                "price_per_night_inr": None,
                "availability_status": "UNAVAILABLE (live GDS pricing requires Amadeus credentials)",
            })

        return {
            "anchor": anchor,
            "data_status": disc.get("data_status", "UNAVAILABLE"),
            "data_source": disc.get("data_source", "None"),
            "provider_error": disc.get("provider_error") or (
                None if hotels else "Amadeus credentials unconfigured and no live lodging records found."
            ),
            "hotels": hotels,
            "retrieved_at": now_ts,
        }

    # ------------------------------------------------------------------
    # 4. RESTAURANT DISCOVERY
    # ------------------------------------------------------------------
    async def discover_restaurants(
        self,
        destination: Optional[str] = None,
        lat: Optional[float] = None,
        lon: Optional[float] = None,
        dietary: Optional[str] = None,
        radius_meters: int = 8000,
        limit: int = 12,
    ) -> Dict[str, Any]:
        diet_clean = (dietary or "").strip()
        query = f"{diet_clean} restaurant" if diet_clean else None
        res = await self.discover_places(
            destination=destination,
            category="restaurant",
            query=query,
            lat=lat,
            lon=lon,
            radius_meters=radius_meters,
            limit=limit,
        )
        return {
            "anchor": res.get("anchor"),
            "dietary_filter": diet_clean or None,
            "radius_meters": res.get("radius_meters"),
            "data_status": res.get("data_status"),
            "data_source": res.get("data_source"),
            "provider_error": res.get("provider_error"),
            "restaurants": res.get("places", []),
            "retrieved_at": res.get("retrieved_at"),
        }

    # ------------------------------------------------------------------
    # 5. REAL ROAD ROUTING (GOOGLE DIRECTIONS -> OSRM -> HAVERSINE ESTIMATOR)
    # ------------------------------------------------------------------
    async def calculate_road_route(
        self,
        waypoints: List[Tuple[float, float, str]],
        travel_mode: str = "car",
    ) -> Dict[str, Any]:
        """
        Calculates real road distance and travel time across ordered (lat, lon, label) waypoints.
        """
        if len(waypoints) < 2:
            return {
                "legs": [],
                "total_distance_km": 0.0,
                "total_duration_minutes": 0,
                "data_status": "UNAVAILABLE",
                "data_source": "Insufficient waypoints",
                "retrieved_at": _now_iso(),
            }

        # 1. Google Directions API if configured
        if settings.has_google_maps_key:
            try:
                origin = f"{waypoints[0][0]},{waypoints[0][1]}"
                dest = f"{waypoints[-1][0]},{waypoints[-1][1]}"
                mids = "|".join(f"{w[0]},{w[1]}" for w in waypoints[1:-1])
                mode_map = {"car": "driving", "walking": "walking", "bus": "transit", "train": "transit"}
                g_mode = mode_map.get(travel_mode.lower(), "driving")
                params: Dict[str, Any] = {
                    "origin": origin,
                    "destination": dest,
                    "mode": g_mode,
                    "key": settings.GOOGLE_MAPS_API_KEY,
                }
                if mids:
                    params["waypoints"] = mids
                async with httpx.AsyncClient(timeout=8.0) as client:
                    resp = await client.get("https://maps.googleapis.com/maps/api/directions/json", params=params)
                if resp.status_code == 200 and resp.json().get("status") == "OK":
                    route = resp.json()["routes"][0]
                    legs_out = []
                    tot_km = 0.0
                    tot_min = 0
                    for idx, leg in enumerate(route.get("legs", [])):
                        km = round(leg["distance"]["value"] / 1000.0, 1)
                        mins = max(1, round(leg["duration"]["value"] / 60.0))
                        tot_km += km
                        tot_min += mins
                        legs_out.append({
                            "from_title": waypoints[idx][2],
                            "to_title": waypoints[idx + 1][2],
                            "distance_km": km,
                            "duration_minutes": mins,
                            "duration_formatted": f"{mins // 60}h {mins % 60}m" if mins >= 60 else f"{mins} mins",
                        })
                    return {
                        "legs": legs_out,
                        "total_distance_km": round(tot_km, 1),
                        "total_duration_minutes": tot_min,
                        "total_duration_formatted": f"{tot_min // 60}h {tot_min % 60}m" if tot_min >= 60 else f"{tot_min} mins",
                        "data_status": "LIVE DATA",
                        "data_source": "Google Directions API",
                        "retrieved_at": _now_iso(),
                    }
            except Exception as e:
                logger.warning(f"Google Directions fallback triggered: {type(e).__name__}")

        # 2. Live OSRM Public Driving Router (if driving/car/bike/bus)
        if travel_mode.lower() in ("car", "cab", "bike", "bus", "self-drive", "driving"):
            try:
                coord_str = ";".join(f"{w[1]},{w[0]}" for w in waypoints)
                async with httpx.AsyncClient(timeout=7.0) as client:
                    resp = await client.get(
                        f"https://router.project-osrm.org/route/v1/driving/{coord_str}",
                        params={"overview": "simplified", "geometries": "geojson"},
                        headers={"User-Agent": OSM_USER_AGENT},
                    )
                if resp.status_code == 200 and resp.json().get("code") == "Ok":
                    route = resp.json()["routes"][0]
                    legs_out = []
                    for idx, leg in enumerate(route.get("legs", [])):
                        km = round(leg.get("distance", 0) / 1000.0, 1)
                        mins = max(1, round(leg.get("duration", 0) / 60.0))
                        legs_out.append({
                            "from_title": waypoints[idx][2],
                            "to_title": waypoints[idx + 1][2],
                            "distance_km": km,
                            "duration_minutes": mins,
                            "duration_formatted": f"{mins // 60}h {mins % 60}m" if mins >= 60 else f"{mins} mins",
                        })
                    tot_km = round(route.get("distance", 0) / 1000.0, 1)
                    tot_min = max(1, round(route.get("duration", 0) / 60.0))
                    return {
                        "legs": legs_out,
                        "total_distance_km": tot_km,
                        "total_duration_minutes": tot_min,
                        "total_duration_formatted": f"{tot_min // 60}h {tot_min % 60}m" if tot_min >= 60 else f"{tot_min} mins",
                        "geometry": route.get("geometry"),
                        "data_status": "LIVE DATA",
                        "data_source": "OpenStreetMap OSRM Routing",
                        "retrieved_at": _now_iso(),
                    }
            except Exception as e:
                logger.warning(f"OSRM routing failed ({type(e).__name__}); using Haversine estimator.")

        # 3. Haversine road-curvature estimator fallback
        from backend.services.journey_service import get_speed_for_mode

        speed = get_speed_for_mode(travel_mode)
        legs_out = []
        tot_km = 0.0
        tot_min = 0
        for idx in range(len(waypoints) - 1):
            w1, w2 = waypoints[idx], waypoints[idx + 1]
            km = round(max(0.8, haversine_km(w1[0], w1[1], w2[0], w2[1]) * 1.28), 1)
            mins = max(5, int((km / speed) * 60))
            tot_km += km
            tot_min += mins
            legs_out.append({
                "from_title": w1[2],
                "to_title": w2[2],
                "distance_km": km,
                "duration_minutes": mins,
                "duration_formatted": f"{mins // 60}h {mins % 60}m" if mins >= 60 else f"{mins} mins",
            })

        return {
            "legs": legs_out,
            "total_distance_km": round(tot_km, 1),
            "total_duration_minutes": tot_min,
            "total_duration_formatted": f"{tot_min // 60}h {tot_min % 60}m" if tot_min >= 60 else f"{tot_min} mins",
            "data_status": "ESTIMATED DATA",
            "data_source": "Haversine Curvature Estimator",
            "retrieved_at": _now_iso(),
        }


providers_service = TravelProvidersService()
