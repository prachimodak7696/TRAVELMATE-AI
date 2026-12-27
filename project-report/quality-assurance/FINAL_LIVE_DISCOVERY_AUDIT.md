# FINAL LIVE DISCOVERY AUDIT

**Project:** TRAVELMATE AI  
**Audit Date:** 2026-12-24  
**Scope:** Independent empirical verification of destination discovery, Google Places configuration, and provider fallback behavior across 6 Indian destinations (`Goa`, `Manali`, `Mahabaleshwar`, `Pune`, `Hampi`, `Ratnagiri`).

---

## 1. Provider Configuration Audit

| Provider | Configured in `.env` | Empirical Status | Classification |
|---|---|---|---|
| **Groq Cloud API** (`GROQ_API_KEY`) | `True` | `/openai/v1/models` and chat completions return HTTP `200`; `429` cascades cleanly across `openai/gpt-oss-120b` -> `openai/gpt-oss-20b`. | **VERIFIED LIVE** |
| **OpenStreetMap Nominatim** | Public keyless | Returns real geo/POI records (`200 OK`) when paced (~1.35s) and within IP quota; enforces `HTTP 629` under burst/heavy automated load. | **VERIFIED LIVE** (rate-limited **UNAVAILABLE** on burst) |
| **OpenStreetMap OSRM** | Public keyless | Multi-waypoint road routing returns `200 OK` with road distance, duration, and GeoJSON `LineString`. | **VERIFIED LIVE** |
| **Google Places / Maps API** (`GOOGLE_MAPS_API_KEY`) | `False` (unconfigured) | Text search, Nearby search, Place ratings, reviews, and live hours cannot be queried. | **UNAVAILABLE** |
| **Amadeus GDS** (`AMADEUS_CLIENT_ID` / `SECRET`) | `False` (unconfigured) | Hotel offers, live rates, and booking availability cannot be queried. | **UNAVAILABLE** |
| **OpenWeatherMap** (`OPENWEATHER_API_KEY`) | `False` (unconfigured) | Forecasts use Groq estimates (`is_simulated: True`, `ESTIMATED DATA`); Replanning triggers use `SIMULATED EVENT`. | **UNAVAILABLE** (falls back to **VERIFIED SIMULATED**) |

---

## 2. Google Places Verification (Requirement 2)

- **Configuration Result:** `GOOGLE_MAPS_API_KEY` is **not configured** in the backend `.env`.
- Consequently, Google Places Text Search, Google Nearby Search, verified Google ratings (`rating`), review counts (`review_count`), and Google opening hours (`opening_hours`) are **UNAVAILABLE**.
- The backend delegates live POI lookup to **OpenStreetMap Nominatim** cleanly and returns `"data_source": "Google Places (unconfigured)"` with `count=0` whenever OSM is unavailable rather than faking Google data.

---

## 3. Six-Destination Live Discovery Results (Spaced User Traffic vs. OSM Quota Exhaustion)

### 3A. Run 1 — Polite Pacing (~1.35s Delay Between Endpoints, Fresh Quota — `task-5057`)

Only calls returning `count > 0` from an actual external provider are classified **VERIFIED LIVE**. Endpoints returning HTTP `200` with `count = 0` are marked **UNAVAILABLE**.

| Destination | Tourist Attractions | Nearby (`5km`) | Restaurants | Cafes | Hotels | Shopping | Facilities | Classification Summary |
|---|---|---|---|---|---|---|---|---|
| **Goa** | `4` (`1066.0 ms`–`2838.3 ms`, OSM) | `0` (`UNAVAILABLE`) | `7` (`1502.2 ms`, OSM) | `3` (`1365.0 ms`, OSM) | `4` (`2574.1 ms`, OSM) | `1` (`1991.2 ms`, OSM) | `8` (`1996.8 ms`, OSM) | **VERIFIED LIVE** (`6/7` categories) |
| **Manali** | `3` (`2081.5 ms`, OSM) | `2` (`2351.8 ms`, OSM) | `7` (`2055.4 ms`, OSM) | `8` (`1774.6 ms`, OSM) | `8` (`1332.8 ms`, OSM) | `2` (`1858.4 ms`, OSM) | `8` (`1894.8 ms`, OSM) | **VERIFIED LIVE** (`7/7` categories) |
| **Mahabaleshwar** | `6` (`2460.7 ms`, OSM) | `1` (`1980.1 ms`, OSM) | `8` (`1734.3 ms`, OSM) | `2` (`2006.6 ms`, OSM) | `8` (`1684.2 ms`, OSM) | `0` (`UNAVAILABLE`) | `2` (`2576.8 ms`, OSM) | **VERIFIED LIVE** (`6/7` categories) |
| **Pune** | `8` (`3207.6 ms`, OSM) | `7` (`2231.6 ms`, OSM) | `8` (`1516.9 ms`, OSM) | `8` (`1903.0 ms`, OSM) | `8` (`2278.5 ms`, OSM) | `8` (`2133.1 ms`, OSM) | `8` (`1603.4 ms`, OSM) | **VERIFIED LIVE** (`7/7` categories) |
| **Hampi** | `8` (`3678.0 ms`, OSM) | `8` (`1968.9 ms`, OSM) | `7` (`2251.4 ms`, OSM) | `5` (`1927.6 ms`, OSM) | `8` (`1423.2 ms`, OSM) | `3` (`2664.5 ms`, OSM) | `7` (`2409.9 ms`, OSM) | **VERIFIED LIVE** (`7/7` categories) |
| **Ratnagiri** | `0` (`UNAVAILABLE`) | `0` (`UNAVAILABLE`) | `5` (`1720.5 ms`, OSM) | `0` (`UNAVAILABLE`) | `1` (`2594.8 ms`, OSM) | `0` (`UNAVAILABLE`) | `0` (`UNAVAILABLE`) | **VERIFIED LIVE** (`2/7`; `5/7` **UNAVAILABLE**) |

*Note on Retrieval Times:* Live OSM Nominatim discovery responses with active results completed in **729 ms – 3,678 ms** depending on sub-query fan-out.

### 3B. Run 2 — Subsequent Run Under OSM Client-IP Throttling (`task-5071`, HTTP 629)

Immediately after Run 1 (~120 OSM sub-queries within 2.5 minutes), `nominatim.openstreetmap.org` enforced client-IP rate limiting (`HTTP 629`):
- Every discovery probe across all 6 destinations (`819 ms – 1462 ms`) returned HTTP `200` JSON with **`data_status: "UNAVAILABLE"`**, **`data_source: "Google Places (unconfigured)"`**, **`provider_error: "OSM Nominatim HTTP 629"`**, and **`places: []` / `hotels: []`**.
- **Observation:** Zero fake or static attractions leaked into `/api/discovery/*`, though `Build My Journey` (`/api/journey/facilities`) seamlessly serves curated/rule-based local fallback catalogs so studio UI usability remains intact.

---

## 4. Provider Fallback Audit Results

| Scenario Tested | Mechanism & Observed Evidence | Classification |
|---|---|---|
| **Groq Unavailable (`GROQ_API_KEY=""`)** | `LLMService.generate_text()` returns `None`; `fetch_available_models()` returns `reachable=False`, `data_status="UNAVAILABLE"`, error `"GROQ_API_KEY is not configured in backend .env."`. | **VERIFIED RULE-BASED** |
| **Groq HTTP 429** | Backoff `0.25s`, then cascades deterministically from `openai/gpt-oss-120b` -> `openai/gpt-oss-20b` (succeeded cleanly in both mocked unit test and live multi-plan logs). | **VERIFIED LIVE** |
| **Google Places Unavailable** | Skips Google endpoints without exceptions; falls through cleanly to OSM Nominatim or returns `data_status="UNAVAILABLE"`. | **VERIFIED RULE-BASED** |
| **OSM HTTP 629** | Live & mocked HTTP `629` cleanly returns `data_status="UNAVAILABLE"`, `count=0`, and `"provider_error": "OSM Nominatim HTTP 629"`. | **VERIFIED LIVE** |
| **Amadeus Unavailable** | Skips OAuth2 token/offer calls cleanly and separates lodging discovery from live pricing (`price_per_night_inr: None`, `"UNAVAILABLE"`). | **VERIFIED RULE-BASED** |
| **OpenWeatherMap Unavailable** | `WeatherService.get_forecast()` generates 3+ day estimates marked `is_simulated: True`, `data_status: "ESTIMATED DATA"`. Dynamic Replanning triggers carry `SIMULATED EVENT`. | **VERIFIED SIMULATED** |
