# DESTINATION DISCOVERY REPORT

**Project:** TRAVELMATE AI  
**Report Date:** 2026-12-24

---

## 1. Architecture & Endpoints

Destination search and location-aware nearby discovery are implemented in `backend/services/providers_service.py` and exposed via `backend/api/discovery.py`:
- `GET /api/discovery/search`: Resolves destination center via Google Geocoding (if `GOOGLE_MAPS_API_KEY` set) or live OpenStreetMap Nominatim, builds a geographic viewbox, queries category-aligned venues (`tourist_attraction`, `historical`, `nature`, `adventure`, `cafe`, `shopping`, `hospital`, `pharmacy`, etc.), filters results within bounds using Haversine distance (`_MAX_ATTRACTION_RADIUS_KM = 90.0` in itinerary validation; configurable `radius_meters` on nearby discovery), and attaches provenance (`provider_id`, `data_source`, `data_status`, `retrieved_at`).
- `GET /api/discovery/nearby`: Supports searching around destination centers, user-selected attractions, hotels, or explicit `(lat, lon)` GPS coordinates. Rejects incomplete requests missing both `destination` and `(lat, lon)` with HTTP `400` (`test_discovery_nearby_validation_and_9_agent_trace`).

---

## 2. Live 5-Destination Search & Nearby Verification

Executed against the live running FastAPI backend (`scratch/verify_all_destinations_live.py`):

| Destination | `/api/discovery/search` | `/api/discovery/nearby` (`radius_meters=5000`) | Observed Provider Behavior |
|---|---|---|---|
| **Goa** | HTTP `200` — `4` results (`LIVE DATA`, `OpenStreetMap Nominatim`) | HTTP `200` — `0` results (`UNAVAILABLE`) | Bounded Nominatim queries returned verified Goa venues cleanly; sparse historical tag within 5 km returned `UNAVAILABLE` honestly instead of dummy items. |
| **Manali** | HTTP `200` — `3` results (`LIVE DATA`, `OpenStreetMap Nominatim`) | HTTP `200` — `1` result (`LIVE DATA`) | Live Nominatim museum/fort/temple search succeeded (`200 OK`). |
| **Mahabaleshwar** | HTTP `200` — `0` results (`UNAVAILABLE`) | HTTP `200` — `0` results (`UNAVAILABLE`) | Public Nominatim edge returned `HTTP 629`; backend returned honest `UNAVAILABLE` notice (`Google Places (unconfigured)`). |
| **Pune** | HTTP `200` — `0` results (`UNAVAILABLE`) | HTTP `200` — `0` results (`UNAVAILABLE`) | Public Nominatim edge returned `HTTP 629` during burst; no static placeholder data leaked into live discovery responses. |
| **Hampi** | HTTP `200` — `0` results (`UNAVAILABLE`) | HTTP `200` — `0` results (`UNAVAILABLE`) | Public Nominatim edge returned `HTTP 629`; gracefully degraded to `UNAVAILABLE`. |

---

## 3. Road Routing & Geographical Filtering

- `POST /api/routing/directions` queried live OSRM (`router.project-osrm.org`) for Pune -> Mahabaleshwar -> Goa and returned `HTTP 200`, `data_status: "LIVE DATA"`, `data_source: "OpenStreetMap OSRM Routing"`, `526.2 km`, `457 minutes` (`7h 37m`), and multi-point GeoJSON `LineString` coordinates.
- When external discovery is offline/unconfigured (`test_providers_unconfigured_or_unavailable_behave_honestly`), `discover_places()` returns `data_status == "UNAVAILABLE"` cleanly.
- Out-of-city hallucinations (e.g. `"Delhi Red Fort"` at `(28.6562, 77.2410)` during a `"Goa"` query) are automatically rejected by Haversine radius validation in `deduplicate_and_validate_places()` (`test_itinerary_pipeline_removes_duplicates_and_unrelated_cities`).
