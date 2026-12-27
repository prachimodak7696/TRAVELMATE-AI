# ITINERARY QUALITY REPORT

**Project:** TRAVELMATE AI  
**Report Date:** 2026-12-24

---

## 1. Anti-Duplication & Geographical Clustering Pipeline

Implemented in `backend/services/itinerary_pipeline.py` and enforced deterministically in both `ItineraryAgent` (`/api/plan`) and `POST /api/journey/create-custom`:

1. **`deduplicate_and_validate_places()`:**
   - Normalizes attraction names (`_canonical_title()`) while preserving single-letter suffixes (preventing false merges such as `"Goa Point A"` vs `"Goa Point B"`).
   - Removes exact word-set duplicates (e.g., `"Fort Aguada"` vs `"Aguada Fort"`) and co-located markers within `0.08 km`.
   - Enforces Haversine distance bounds around destination center (`_MAX_ATTRACTION_RADIUS_KM = 90.0`), discarding unrelated off-city venues (e.g., `"Delhi Red Fort"` injected during Goa planning).
2. **`cluster_places_across_days()`:**
   - Uses contiguous angular/geographical sector sweep around destination centroid and nearest-neighbor intra-day ordering so stops on each day are geographically grouped.
   - Computes inter-attraction `travel_time_from_prev` estimates using Haversine distances and road-speed estimates when explicit routing legs are absent.
3. **`build_non_repeating_itinerary()`:**
   - Allocates each unique validated attraction to **at most one slot across the entire trip** without repeating places to pad empty days.
   - Emits an explicit `insufficient_attractions_notice` explaining the shortage when `num_days` exceeds verified attraction count (`test_itinerary_pipeline_removes_duplicates_and_unrelated_cities`).

---

## 2. Live 5-Destination Itinerary Verification (`scratch/verify_all_destinations_live.py`)

| Destination | Workflow (`POST /api/plan`) | Custom Plan (`POST /api/journey/create-custom`) | Unique / Total Activities | Multi-Agent Trace |
|---|---|---|---|---|
| **Goa** | `200 OK` (`3 days`) | `200 OK` (`3 days`, `2/2` unique) | `9/9` (`no_duplicates=True`) | `9` agents (`Restaurant Discovery Agent` included) |
| **Manali** | `200 OK` (`3 days`) | `200 OK` (`3 days`, `2/2` unique) | `9/9` (`no_duplicates=True`) | `9` agents |
| **Mahabaleshwar** | `200 OK` (`3 days`) | `200 OK` (`3 days`, `2/2` unique) | `12/12` (`no_duplicates=True`) | `9` agents |
| **Pune** | `200 OK` (`3 days`) | `200 OK` (`3 days`, `2/2` unique) | `8/8` (`no_duplicates=True`) | `9` agents |
| **Hampi** (unfamiliar) | `200 OK` (`3 days`) | `200 OK` (`3 days`, `0/0` empty custom stops) | `7/7` (`no_duplicates=True`) | `9` agents |

In addition, Dynamic Replanning weather simulation (`POST /api/replanning/simulate-event`) and approval (`POST /api/replanning/approve`) returned `200 OK` across all 5 destinations with Digital Twin synchronization (`twin_updated=True`).

---

## 3. Unit Test Verification

- `test_itinerary_pipeline_removes_duplicates_and_unrelated_cities`: **PASS** — removes `"Aguada Fort"` duplicate and `"Delhi Red Fort"` out-of-bounds venue, spreads remaining 4 places across 6 days with zero duplicates and populates `insufficient_attractions_notice`.
- `test_itinerary_agent_rain_substitution`: **PASS** — rain weather substitution `[Weather Replacement]` behavior preserved cleanly.
