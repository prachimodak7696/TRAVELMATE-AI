# HOTEL AND RESTAURANT DISCOVERY REPORT

**Project:** TRAVELMATE AI  
**Report Date:** 2026-12-24

---

## 1. Hotel Discovery Pipeline (`GET /api/discovery/hotels` & `HotelAgent`)

Implemented in `TravelProvidersService.discover_hotels()` (`backend/services/providers_service.py`) and integrated into `HotelAgent` (`backend/agents/hotel_agent.py`):
1. **Amadeus GDS Tier:** When `AMADEUS_CLIENT_ID` and `AMADEUS_CLIENT_SECRET` are configured, obtains an OAuth2 token and queries Hotel List / Hotel Offers v3 for real availability and pricing. Locally, these keys are unconfigured so this tier is skipped cleanly without fabricating GDS rates.
2. **Google Places / OpenStreetMap Fallback Tier:** Queries Google Places (when configured) or live OpenStreetMap Nominatim (`hotel`, `resort`, `guesthouse`) bounded around the destination coordinates.
3. **Strict Honesty Rule:** Stays discovered via OSM without pricing omit fabricated rates (`price_per_night_inr: None`, availability note explaining GDS unconfigured) rather than inventing ratings, reviews, or room prices.
4. **Live Observation (`scratch/live_integration_results.json`):**
   - `Goa`: `GET /api/discovery/hotels?destination=Goa&limit=5` returned **4** `LIVE DATA` properties from `OpenStreetMap Nominatim`.
   - `Manali`, `Mahabaleshwar`, `Pune`, `Hampi`: Returned HTTP `200`, `count: 0`, `data_status: "UNAVAILABLE"` when OSM edge throttled (`HTTP 629`) and Google/Amadeus keys were absent.

---

## 2. Restaurant Discovery & Multi-Agent Role (`GET /api/discovery/restaurants` & `RestaurantAgent`)

1. **Dietary & Location-Aware Endpoint (`GET /api/discovery/restaurants`):** Accepts `destination`, `lat`, `lon`, `radius_meters`, `dietary`, and `limit` parameters. Filters OpenStreetMap Nominatim / Google Places venues cleanly and attaches provenance metadata (`data_source`, `data_status`, `retrieved_at`).
2. **Live Verification:** `GET /api/discovery/restaurants?destination=Goa&dietary=veg&limit=5` returned **1** `LIVE DATA` venue from `OpenStreetMap Nominatim`; cities throttled by OSM `629` returned `200 OK` with `data_status: "UNAVAILABLE"` and `count: 0`.
3. **Dedicated LangGraph Agent (`RestaurantAgent`):** Added `backend/agents/restaurant_agent.py` and wired it into `backend/models/state.py` and `backend/orchestration/workflow.py` parallel fan-out alongside `HotelAgent`, updating `agent_trace` with `Restaurant Discovery Agent` and populating `restaurant_options` / `selected_restaurants`. Verified live across **all 5 destinations** (`agents_count: 9`, `has_restaurant_agent: true`).

---

## 3. Verification Matrix

| Verification Test | Outcome | Details |
|---|---|---|
| Live Goa hotels endpoint (`GET /api/discovery/hotels`) | PASS | `200 OK`, `4` live properties (`OpenStreetMap Nominatim`, `LIVE DATA`) |
| Live Goa restaurants endpoint (`GET /api/discovery/restaurants?dietary=veg`) | PASS | `200 OK`, `1` live venue (`OpenStreetMap Nominatim`, `LIVE DATA`) |
| Unconfigured Amadeus/Google/offline OSM (`test_providers_unconfigured_or_unavailable_behave_honestly`) | PASS | `hotels["data_status"] == "UNAVAILABLE"`, `hotels["hotels"] == []` (zero fake rates) |
| LangGraph `RestaurantAgent` trace across 5 destinations | PASS | Present on `Goa`, `Manali`, `Mahabaleshwar`, `Pune`, `Hampi` (`9/9` agents) |
| Hotel tier & room math regression (`test_hotel_agent_room_and_tier_calculation`, `test_bug_hotel_agent_4_friends_1_room`) | PASS | Included in `55/55` pytest pass |
