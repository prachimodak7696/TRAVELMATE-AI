# DATABASE & PERSISTENCE TEST REPORT — TRAVELMATE AI

**Audit Date:** 2026-12-22  
**Database Architecture:** MongoDB (`motor` async driver) with automatic Local JSON fallback (`backend/data/saved_trips.json`) + in-memory state stores.

---

## 1. Connectivity & Fallback Verification
- **MongoDB Status (`GET /api/health`):** `is_connected: false`, `mode: "local_json"` (`mongodb://localhost:27017` not running locally; `DatabaseManager.connect()` failed gracefully within the configured `serverSelectionTimeoutMS=1500`).
- **Active Storage Path:** `backend/data/saved_trips.json` (verified `16` existing saved trip records on disk).
- **MongoDB Live Cluster Testing:** **NOT TESTED / BLOCKED** (no local or remote `mongod` service running in environment; MongoDB code path in `TripRepository` inspected only).

---

## 2. Persistence Test Results

| Test Case | Scope | Method | Result | Notes |
|---|---|---|---|---|
| DB-01: Startup Fallback | `DatabaseManager.connect()` | Executed server startup | **PASS** | Timed out cleanly at 1.5s and switched to `local_json`. |
| DB-02: Create & Read Trip | `TripRepository.save_trip` / `get_trip` | Pytest (isolated temp JSON) | **PASS** | Assigns `id`, `created_at`, `is_saved=True` and retrieves accurately. |
| DB-03: Update Trip | `TripRepository.update_trip` | Pytest (isolated temp JSON) | **PASS** | Merges updates and persists to JSON file. |
| DB-04: Duplicate Trip | `TripRepository.duplicate_trip` | Pytest (isolated temp JSON) | **PASS** | Creates distinct `trip_*` ID with `"Copy of ..."` title. |
| DB-05: Delete Trip & 404 | `TripRepository.delete_trip` | Pytest + FastAPI ASGI | **PASS** | Removes record and returns `404` on subsequent GET/DELETE. |
| DB-06: Cross-Process Restart Survival | Separate Python processes | Executed disk read in fresh process | **PASS** | Saved trip survived process exit and reloaded cleanly in a new process. |
| DB-07: Saved Journey Share Persistence | `SAVED_JOURNEYS` (`journey_service.py`) | Code & API execution | **FAIL (Volatile)** | Stored in Python process dict only; lost on backend restart. |
| DB-08: Replanning History & Notifications | `ReplanningStateStore` (`replanning_service.py`) | Code & API execution | **FAIL (Volatile)** | Stored in Python RAM only; resets to hardcoded Mahabaleshwar alerts on restart. |
| DB-09: Companion Conversation & Actions | `PENDING_ACTIONS`, `CONVERSATION_HISTORY` | Code & API execution | **FAIL (Volatile)** | Backend memory only; frontend `localStorage` caches stale chat separately. |

---

## 3. Data Integrity & Management Defects
1. **In-Memory Data Loss on Restart (`HIGH`):** Custom shared journeys (`/api/journey/save`), dynamic destination registrations (`DESTINATIONS_DATA` runtime appends), user facility reviews (`add_user_review`), replanning version history (`/api/replanning/history`), and pending companion actions are all kept in global Python memory structures and disappear whenever Uvicorn restarts or reloads.
2. **Duplicate Polluted Records in `saved_trips.json` (`LOW`):** `backend/data/saved_trips.json` currently contains `16` records including multiple duplicate `"Mahabaleshwar Exploration Journey"` and `"Copy of ..."` entries left behind by earlier runs of `backend/test_api.py` (which writes directly to production storage without cleanup).
3. **File Concurrency Risk (`MEDIUM`):** `TripRepository._read_local_file` and `_write_local_file` perform un-locked synchronous file I/O (`open(..., "w")`) inside `async` FastAPI handlers—concurrent writes could truncate or race on `saved_trips.json`.
4. **Python 3.14 Deprecation (`LOW`):** `backend/database/repository.py:32,98` uses `datetime.utcnow()`, triggering `DeprecationWarning` during pytest execution.
