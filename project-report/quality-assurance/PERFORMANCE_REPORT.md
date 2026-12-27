# PERFORMANCE REPORT — TRAVELMATE AI

**Audit Date:** 2026-12-22  
**Test Environment:** Windows, Python 3.14 (`uvicorn` single worker on `127.0.0.1:8000`), Vite dev server (`127.0.0.1:5173`), Groq API (`on_demand` tier).

---

## 1. Measured Latency Benchmarks

### A. Frontend Initial Load & Bundle Size
- **Landing Page Load (`networkidle` in headless Edge):** `3,864.1 ms` (includes Vite module dev transform & Unsplash/Google Font fetches).
- **Production Bundle (`npm run build`):** Built in `88.5s`; main JS bundle `dist/assets/index-trTgYoMz.js` is **`1,408.81 kB`** (`354.29 kB` gzipped), exceeding Vite's 500 kB chunk warning threshold (primarily due to bundling Three.js + Leaflet + Framer Motion + Lucide into one chunk without dynamic `React.lazy()` code-splitting).

### B. Non-AI REST API Latency & Concurrency (Measured via `httpx.AsyncClient`)

| Endpoint | Measured Latency | Concurrent 5x Test | Status |
|---|---|---|---|
| `GET /api/health` | `3.9 ms` | — | **FAST** |
| `GET /api/destinations` | `8.7 ms` | `27.8 ms` total (5/5 HTTP 200) | **FAST** |
| `GET /api/digital-twin/goa` | `3.6 ms` | — | **FAST** |
| `GET /api/smart-tourism/Goa` | `3.3 ms` | — | **FAST** |

### C. AI Multi-Agent Workflow & Companion Latency (Measured Live with Groq)

| Operation | Measured Latency | Observed Cause |
|---|---|---|
| `POST /api/plan` (Test 1 — Goa) | `62,545.1 ms` (`62.5s`) | Multiple 429 retries (`qwen/qwen3.8-27b`) before cascading |
| `POST /api/plan` (Test 2 — Manali) | `109,083.6 ms` (`109.1s`) | Multiple `20–47s` SDK retry sleeps |
| `POST /api/plan` (Test 3 — Jaipur) | `88,656.5 ms` (`88.7s`) | Multiple 429 retry sleeps |
| `POST /api/plan` (Test 4 — Goa Missing Info) | `118,930.0 ms` (`118.9s`) | Multiple 429 retry sleeps |
| `POST /api/plan` (Test 5 — Goa Tight Budget) | `81,812.1 ms` (`81.8s`) | Multiple 429 retry sleeps |
| `POST /api/replan` (Test 6 — Budget) | `74,124.2 ms` (`74.1s`) | Sequential + 429 retry sleeps |
| `POST /api/replan` (Test 7 — Destination) | `88,557.1 ms` (`88.6s`) | Timed out at `120s` in prior concurrent run; `88.6s` sequentially |
| `POST /api/companion/chat` (7 fast queries) | `452.6 ms – 2,648.9 ms` | Direct hits on backup/non-throttled window |
| `POST /api/companion/chat` (`hotels < ₹3k`) | `15,442.8 ms` (`15.4s`) | Hit 429 retry sleep on primary model |

---

## 2. Primary Bottlenecks Identified
1. **Groq Model Rate-Limit Sleep (`CRITICAL`):** `.env` configures `GROQ_MODEL=qwen/qwen3.8-27b` (1,000 OTPM limit) and `LLMService` sets `max_retries=1`. Server logs prove the OpenAI SDK slept `2s`, `6s`, `13s`, `22s`, `28s`, `38s`, `45s`, and `51s` waiting on `Retry-After` headers before cascading to `openai/gpt-oss-120b` (which responds in `0.5s–0.9s`).
2. **Sequential LangGraph Edges:** `workflow.py` executes `transport_agent`, `hotel_agent`, and `weather_agent` sequentially instead of concurrently (`asyncio.gather` / parallel LangGraph fan-out).
3. **Un-chunked Frontend Bundle:** `1.41 MB` single production JS chunk without lazy route/page splitting (`React.lazy` for Three.js `DigitalTwinExplorer`).
4. **Sync File I/O in Async Handlers:** `TripRepository._read_local_file` / `_write_local_file` perform synchronous disk I/O on the asyncio event loop.
