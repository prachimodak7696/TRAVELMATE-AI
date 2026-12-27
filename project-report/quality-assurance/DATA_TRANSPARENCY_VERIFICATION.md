# DATA TRANSPARENCY VERIFICATION

**Target Fix:** `FIX 2` (Replanning provenance labels & destination-aware `SmartTourismService` confidence scoring)

---

## 1. Problem & Root Cause

1. **Misleading Simulated Weather Label:** Triggering a simulated weather event displayed `"OpenWeatherMap Live Radar & Regional Meteorology"` / `"OpenWeatherMap Live Radar & Regional Met Centre"` (and `"Verified Government Meteorology & Road Authority"`), despite `OPENWEATHERMAP_API_KEY` not being configured and the event being simulated.
2. **Hardcoded Destination Confidence Data:** `SmartTourismService` returned hardcoded Mahabaleshwar confidence metrics (`97%`, `"Verified live within last 12 minutes"`, MSRTC/MTDC/Zostel references) regardless of whether the requested trip was Goa, Manali, Jaipur, or another city.

---

## 2. Files Modified & Fix Summary

| File | Change Implemented |
|---|---|
| `backend/services/replanning_service.py` | Replaced misleading live meteorology strings with `"SIMULATED EVENT – Demonstration scenario..."` and `"ESTIMATED DATA – User Input & TravelMate Rule Engine"`; populated explicit `"data_status"` (`LIVE DATA` / `SIMULATED EVENT` / `ESTIMATED DATA`); conditioned `ReplanningStateStore.source_providers` on `settings.has_weather_key` and `settings.has_google_maps_key`. |
| `backend/api/replanning.py` | Propagated honest `data_status` and simulated/estimated source labels in replanning API responses. |
| `backend/services/smart_tourism_service.py` | Updated `SmartTourismService.get_confidence_score(dest_name, has_live_weather, has_live_llm)` to produce dynamic destination-aware sources and freshness (`"ESTIMATED DATA – Computed on request for {dest} (live weather/GDS APIs unset)"`) rather than hardcoded Mahabaleshwar values. |
| `backend/orchestration/workflow.py` | Passed destination context and live provider flags into `SmartTourismService.get_confidence_score(...)`. |
| `backend/api/trips.py` | Passed destination context and live provider flags into `SmartTourismService.get_confidence_score(...)`. |
| `frontend/src/pages/JourneyCommandCenter.tsx` | Updated provenance display label to `"Data Provenance"`. |
| `frontend/src/pages/SmartTourismView.tsx` | Updated section heading to `"Data Provenance & Estimation Sources:"`. |

---

## 3. Verification Evidence

### A. Backend Unit / Bug-Reproducer Test
- **Test Case:** `test_data_transparency_no_fake_live_weather_or_mahabaleshwar` in `tests/test_bug_reproducers.py`
- **Outcome:** **PASSED** (`45/45` pytest suite passed after final edits).

### B. Playwright Live Acceptance Check (Step 9)
From `scratch/final_acceptance_post_fix_results.json`:
- **Step 9 (`Trigger clearly labelled simulated weather event`):** **PASSED**
- **Proposal ID:** `PROP_75A93C`
- **Observed `source`:** `'SIMULATED EVENT – Demonstration scenario (OpenWeatherMap API key not configured)'`
- **Observed `data_status`:** `'SIMULATED EVENT'`

### C. Visual Screenshot Verification
- **Screenshot:** `project-report/quality-assurance/screenshots/acc_05_weather_proposal.png`
- **Visual Check:** Confirmed UI displays `DATA PROVENANCE: SIMULATED EVENT – Demonstration scenario (OpenWeatherMap API key not configured)` cleanly without claiming live OpenWeatherMap radar verification.

---

## 4. Data Provenance Classification Summary

| Domain | Unconfigured-Key Behavior | Configured-Key Capability |
|---|---|---|
| Weather Monitoring / Replanning | Clearly labelled `SIMULATED EVENT` or `ESTIMATED DATA` | Uses `settings.has_weather_key` for `LIVE DATA` status |
| Destination Confidence & Sources | Dynamic `ESTIMATED DATA – Computed on request for {dest}` | Reflects live weather/LLM availability flags |
| AI Travel Plan & Companion | Live Groq LLM call (`GROQ_API_KEY` configured) + rule-based helpers | Live Groq LLM |
| User Trips & Auth | Persisted local JSON / MongoDB fallback (`plan_*`, password hashing & tokens) | Local JSON / MongoDB |
