# HOTEL PROVIDER VERIFICATION

**Project:** TRAVELMATE AI  
**Audit Date:** 2026-12-24  
**Classification:** **VERIFIED LIVE** (Discovery only via OpenStreetMap Nominatim when quota open) | **UNAVAILABLE** (Live Amadeus GDS Offers, Room Pricing & Availability) | **VERIFIED SIMULATED** (AI-Estimated Planning Budget Tiers)

---

## 1. Hotel Discovery vs. Booking Availability Separation

TRAVELMATE AI exposes hotel information across **two distinct paths** whose provenance differs cleanly:

1. **Live Hotel Discovery API (`GET /api/discovery/hotels`, `TravelProvidersService.discover_hotels`):**
   - Queries **Amadeus Hotel List & Offers v3** only when `AMADEUS_CLIENT_ID` & `AMADEUS_CLIENT_SECRET` are configured. Currently **not configured (`False`)**.
   - Queries **Google Places Lodging** only when `GOOGLE_MAPS_API_KEY` is configured. Currently **not configured (`False`)**.
   - Queries **OpenStreetMap Nominatim** (`hotel`, `resort`, `guesthouse` around live geocoded destination bounds).
   - **Strict Integrity Enforcement (`backend/services/providers_service.py`):**
     - Returns `name`, `provider_id`, `address`, `latitude`, `longitude`, `data_source`, `data_status`, and `retrieved_at`.
     - Explicitly sets `price_per_night_inr: None` and `availability_status: "UNAVAILABLE (live GDS pricing requires Amadeus credentials)"`.
     - Does **not** fabricate room offers, dynamic booking rates, reviews, or star ratings.
     - Under OSM IP throttling (`HTTP 629`), returns HTTP `200` with `data_status: "UNAVAILABLE"`, `provider_error: "OSM Nominatim HTTP 629"`, and `hotels: []` (no invented hotels).

2. **Multi-Agent Trip Planning Stays (`POST /api/plan`, `HotelAgent`):**
   - Provides trip-budget-aligned stay tiers (`Budget`, `Mid-range`, `Luxury`) so multi-day cost estimation can compute hotel totals.
   - Example verified on custom destination `Hampi` (`selected_hotel`):
     - `name`: `"Hampi Backpackers Hostel"`
     - `tier`: `"Budget"`
     - `price_per_night_inr`: `1800`, `total_cost_inr`: `5400` (`3` nights, `1` room)
     - `address`: `"Hampi Town, Karnataka"`
     - `is_simulated`: `true` (**explicitly flagged as simulated/estimated, not live GDS pricing**).

---

## 2. Live 6-Destination Hotel Search Matrix

| Destination | Live OSM Discovery Count (`task-5057`, fresh quota) | Live OSM Discovery Under `HTTP 629` (`task-5071`) | Coordinates Returned (`lat`/`lon`) | Live Offers / Real Prices | Availability Field |
|---|---|---|---|---|---|
| **Goa** | `4` (**VERIFIED LIVE**) | `0` (**UNAVAILABLE**, `HTTP 629`) | Yes (OSM Nominatim) | **UNAVAILABLE** (`None`) | `"UNAVAILABLE (live GDS pricing requires Amadeus credentials)"` |
| **Manali** | `8` (**VERIFIED LIVE**) | `0` (**UNAVAILABLE**, `HTTP 629`) | Yes (OSM Nominatim) | **UNAVAILABLE** (`None`) | `"UNAVAILABLE (live GDS pricing requires Amadeus credentials)"` |
| **Mahabaleshwar** | `8` (**VERIFIED LIVE**) | `0` (**UNAVAILABLE**, `HTTP 629`) | Yes (OSM Nominatim) | **UNAVAILABLE** (`None`) | `"UNAVAILABLE (live GDS pricing requires Amadeus credentials)"` |
| **Pune** | `8` (**VERIFIED LIVE**) | `0` (**UNAVAILABLE**, `HTTP 629`) | Yes (OSM Nominatim) | **UNAVAILABLE** (`None`) | `"UNAVAILABLE (live GDS pricing requires Amadeus credentials)"` |
| **Hampi** | `8` (**VERIFIED LIVE**) | `0` (**UNAVAILABLE**, `HTTP 629`) | Yes (OSM Nominatim) | **UNAVAILABLE** (`None`) | `"UNAVAILABLE (live GDS pricing requires Amadeus credentials)"` |
| **Ratnagiri** | `1` (**VERIFIED LIVE**) | `0` (**UNAVAILABLE**, `HTTP 629`) | Yes (OSM Nominatim) | **UNAVAILABLE** (`None`) | `"UNAVAILABLE (live GDS pricing requires Amadeus credentials)"` |

---

## 3. Verified Limitation Found During Audit

- **Missing Coordinates on Dynamic `HotelAgent` Selected Stay (`Hampi`):** In `POST /api/plan` for dynamically generated `Hampi`, `selected_hotel` (`"Hampi Backpackers Hostel"`) omitted `latitude` and `longitude` fields on the JSON object (`task-5123`), causing Leaflet in `InteractiveMap.tsx` to throw `Invalid LatLng object: (undefined, undefined)` when switching from Itinerary to **Map View** (`FAILED` for custom Hampi Map View; see `FINAL_USER_EXPERIENCE_REPORT.md`). Live `/api/discovery/hotels` properties include valid OSM coordinates, and catalogued Goa `selected_hotel` includes valid coordinates.
