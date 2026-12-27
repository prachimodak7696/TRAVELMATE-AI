# FRONTEND TEST REPORT — TRAVELMATE AI

**Audit Date:** 2026-12-22  
**Tooling Executed:** `npx tsc --noEmit`, `npm run lint` (`oxlint`), Playwright (Microsoft Edge headless `1440x900`, `1600x900`, `1280x800`, `375x812`), live inspection of rendered screenshots.

---

## 1. Build, Typecheck & Linter Results

| Check | Command | Result | Details |
|---|---|---|---|
| TypeScript Type Check | `npx tsc --noEmit` | **PASS** | 0 compiler errors. |
| Production Bundle (`vite build`) | `npm run build` | **PASS** (verified prior to audit) | Builds `frontend/dist` (`1,408.81 kB` main JS chunk; Vite warns chunk > 500 kB). |
| Frontend Linter | `npm run lint` (`oxlint`) | **FAIL** | Missing native binding `./oxlint.win32-x64-msvc.node` / `@oxlint/binding-wasm32-wasi` on Windows. |

---

## 2. Playwright Live Browser Verification (`http://127.0.0.1:5173`)

| # | User Journey / Check | Result | Observed Evidence |
|---|---|---|---|
| 1 | Open Landing Page | **PASS** | Loaded in `3864.1ms` (`TRAVELMATE AI` hero, multi-parameter search panel). |
| 2 | Mobile Viewport (`375x812`) | **PASS** | `mobile_375_overflow: false` (no horizontal overflow). |
| 3 | Laptop (`1280x800`) & Desktop (`1600x900`) Navbar | **FAIL** | At `1280px`, `desktop_1280_full_nav_visible: false` (7 tabs hidden); at `1600px`, `header_overflow_1600: true` — right-side buttons (`Travel Companion`, `Saved`, `Replan`, `EN`) extend past viewport and force horizontal page shift (`06_companion.png`, `07_digital_twin.png`). |
| 4 | Planner Dashboard 4-Step Wizard -> Jaipur Plan | **PASS** | Walked Steps 1–4, submitted Jaipur prompt, transitioned to Itinerary view showing `"Amber Fort & Sheesh Mahal"` and `"Success! Plan generated for Jaipur"`. |
| 5 | Broken Images Check (`PlannerDashboard`, `DestinationsView`, `SavedTripsView`) | **FAIL** | `https://images.unsplash.com/photo-1626014903816-43187c1f7b0e` failed across all 3 pages with `net::ERR_BLOCKED_BY_ORB` (`03_planner_dashboard.png`, `05_saved_trips.png`). |
| 6 | Destinations, Budget, Itinerary Add Modal, Saved Trips CRUD | **PASS** | All pages rendered cleanly; saved Jaipur trip appeared in `Saved Travel Library` and deleted cleanly via UI button. |
| 7 | Smart Travel Companion Chat & Trip Sync | **PARTIAL** | Correctly synced active Jaipur plan (`2 Pax`, `₹22,260 / ₹25,000`, `Shahpura House Heritage Haveli`), BUT raw Markdown `**bold**` asterisks render literally in chat bubbles (`06_companion.png`). Also `localStorage` persists stale chat across page refresh even after `currentPlan` resets. |
| 8 | 3D Digital Twin Explorer | **PASS (WebGL)** | `<canvas>` rendered (`Canvas count: 1`), Time Travel & Atmosphere buttons rendered (`07_digital_twin.png`). |
| 9 | Build Journey, Command Center, Smart Tourism, Expenses, Safety Navigation | **PASS** | All 5 views rendered substantial content without uncaught JS `pageerror`s. |
| 10 | API Error Handling (`/api/plan` 500 intercepted) | **PARTIAL** | Toast displayed `"Error: Simulated Groq API timeout"`, BUT rendered a green checkmark icon (`CheckCircle2`) instead of an error icon (`08_api_error_toast.png`). |
| 11 | Page Refresh (`F5`) State Persistence | **FAIL** | Reloading the page wipes `currentPlan` (`null`) and resets user back to Landing Page (`activeTab = "home"`). |

---

## 3. Additional Frontend Defects Found via Source Inspection
1. **Unused / Dead Page Modules (`App.tsx`):** `AssistantView.tsx` and `CustomJourneyStudio.tsx` are imported in `App.tsx` lines 14 & 21, but never rendered in `renderActiveTab()`.
2. **Broken Budget Apply Action (`WhatIfSimulator.tsx:74`):** Sends `{ target_budget: simBudget }` to `/api/replan`, whereas `BudgetEstimationAgent` reads `total_budget`, causing budget updates from the What-If Simulator to be ignored. Also hardcodes Mahabaleshwar bus (`₹420`) and hotel (`₹1,800`/`₹4,200`/`₹14,500`) prices.
3. **Stale `useState` in `ExpenseSplitterView.tsx`:** Initializes `expenses` once on mount with `useState(expenseData?.expenses || defaultExpenses)`, so switching trips without unmounting doesn't refresh expenses, and `defaultMembers` hardcodes `["Aarav", "Rohan", "Priya", "Sneha", "Tanmay"]`.
4. **Hardcoded Mahabaleshwar Fallback in `SmartTourismView.tsx:83-100`:** Displays `Pasarni Ghat` and `Arthur's Seat` risk advisories whenever `currentPlan` is empty.
5. **Voice Input Browser Dependency (`TravelCompanionView.tsx` / `AssistantView.tsx`):** Uses Web Speech API (`SpeechRecognition`), which requires Chrome/Edge microphone permissions and could not be exercised automatically in headless mode (**NOT TESTED** live audio).
6. **Uncleaned Timers (`TripContext.tsx`):** `simulateAgentSteps` starts a 350ms `setInterval` that is never cleared when `api.planTrip` finishes early or throws, and `showToast` timeouts are not debounced.
