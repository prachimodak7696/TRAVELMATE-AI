# TRAVELMATE AI – Production Environment Variables Reference

Configure these environment variables directly in **Render** (Backend) and **Vercel** (Frontend). Never commit real keys or passwords to GitHub.

---

## 1. Backend Variables (Render -> Environment)

| Variable | Required | Example / Default | Purpose |
|---|---|---|---|
| `ENVIRONMENT` | Yes | `production` | Identifies runtime environment |
| `PYTHON_VERSION` | Recommended | `3.12.8` | Pins stable Python runtime on Render |
| `GROQ_API_KEY` | **Yes** | *(from console.groq.com)* | Enables all 9 LangGraph agents & dynamic Groq endpoints |
| `GROQ_MODEL` | Yes | `openai/gpt-oss-120b` | Primary Groq model (automatically cascades to `openai/gpt-oss-20b` / `qwen/qwen3.8-27b` on 429) |
| `AUTH_SECRET_KEY` | **Yes** | *(random 64-char hex)* | Signs HMAC-SHA256 user auth tokens across server restarts |
| `MONGODB_URI` | **Recommended** | `mongodb+srv://<user>:<pass>@cluster.mongodb.net/?retryWrites=true&w=majority` | Durable MongoDB Atlas persistence (replaces ephemeral local JSON) |
| `MONGODB_DB_NAME` | Yes | `travelmate_ai` | MongoDB database name |
| `ALLOWED_ORIGINS` | **Yes** | `https://your-app.vercel.app` | Comma-separated Vercel frontend origins permitted by CORS |
| `GOOGLE_MAPS_API_KEY` | Optional | *(from Google Cloud Console)* | Enables Google Geocoding, Places & Directions (else uses OSM Nominatim/OSRM) |
| `AMADEUS_CLIENT_ID` | Optional | *(from Amadeus Developers)* | Enables live hotel offers & pricing (otherwise shows `UNAVAILABLE`) |
| `AMADEUS_CLIENT_SECRET` | Optional | *(from Amadeus Developers)* | Amadeus OAuth2 secret |
| `OPENWEATHER_API_KEY` | Optional | *(from OpenWeatherMap)* | Live meteorology alerts (otherwise uses labeled Groq estimates) |

Generate a strong `AUTH_SECRET_KEY` locally before pasting into Render (or enable `generateValue: true` in `render.yaml`):
```bash
python -c "import secrets; print(secrets.token_hex(32))"
```

---

## 2. Frontend Variables (Vercel -> Project Environment Variables)

| Variable | Required | Example / Value | Purpose |
|---|---|---|---|
| `VITE_API_BASE` | **Yes** | `https://travelmate-ai-backend.onrender.com/api` | Points Vercel SPA requests to your live Render FastAPI API |
| `VITE_APP_NAME` | Optional | `TRAVELMATE AI` | Display application name |
| `VITE_APP_TAGLINE` | Optional | `Explore More. Plan Less. Let AI Guide Your Journey.` | Header tagline |

> Note: Every `VITE_*` variable is embedded into client-side JavaScript at build time. Never place secret API keys (`GROQ_API_KEY`, `AUTH_SECRET_KEY`, `MONGODB_URI`) inside `VITE_*` variables.
