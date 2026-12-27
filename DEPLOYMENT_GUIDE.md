# TRAVELMATE AI – Deployment Guide (Render + Vercel + MongoDB Atlas)

This guide covers deploying **TRAVELMATE AI** with the FastAPI backend on **Render**, the React/Vite frontend on **Vercel**, and durable persistence on **MongoDB Atlas**.

---

## Architecture Overview

- **Frontend (Vercel):** Hosts the static Vite SPA (`frontend/`) with `VITE_API_BASE` pointing to the Render backend URL (`https://<backend-service>.onrender.com/api`).
- **Backend (Render Web Service):** Runs FastAPI (`backend/main.py`) via `uvicorn backend.main:app --host 0.0.0.0 --port $PORT`. Configured in `render.yaml`.
- **Database (MongoDB Atlas):** Provides persistent cloud collections (`trips`, `users`) so accounts and saved itineraries survive Render restarts and deployments.

---

## Step 1: Set Up MongoDB Atlas (Recommended for Production)

Render's free tier uses an ephemeral filesystem — any local JSON files (`saved_trips.json`, `local_users.json`) reset whenever the service sleeps or redeploys.

1. Create a free M0 cluster in [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Create a database user with read/write access on database `travelmate_ai`.
3. Under **Network Access**, allow access from Render (`0.0.0.0/0` or Render's outbound IPs).
4. Copy the connection string (`mongodb+srv://<user>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority`).

---

## Step 2: Deploy Backend to Render

You can deploy directly using the root `render.yaml` Blueprint or manually as a Python Web Service:

### Option A: Blueprint Deploy (`render.yaml`)
1. Push this repository to GitHub (following `GITHUB_SETUP.md`).
2. In Render Dashboard, select **New -> Blueprint** and connect your GitHub repository.
3. Render automatically reads `render.yaml`:
   - **Build Command:** `pip install -r backend/requirements.txt`
   - **Start Command:** `uvicorn backend.main:app --host 0.0.0.0 --port $PORT`
   - **Health Check Path:** `/api/health`
4. Enter the secret values prompted by `sync: false` (`GROQ_API_KEY`, `MONGODB_URI`, initial `ALLOWED_ORIGINS`, optional provider keys).

### Option B: Manual Web Service
- **Runtime:** Python 3 (`PYTHON_VERSION=3.12.8`)
- **Root Directory:** *(leave blank / repo root)*
- **Build Command:** `pip install -r backend/requirements.txt`
- **Start Command:** `uvicorn backend.main:app --host 0.0.0.0 --port $PORT`
- **Health Check Path:** `/api/health`

Note the live backend URL (e.g. `https://travelmate-ai-backend.onrender.com`).

---

## Step 3: Deploy Frontend to Vercel

1. In Vercel Dashboard, click **Add New -> Project** and import your GitHub repository.
2. Configure Project Settings:
   - **Root Directory:** `frontend`
   - **Framework Preset:** `Vite` (configured in `frontend/vercel.json`)
   - **Install Command:** `npm install`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Node.js Version:** `22.x` (also specified via `engines.node` in `frontend/package.json`)
3. Set **Environment Variables** in Vercel:
   - `VITE_API_BASE` = `https://<your-render-service>.onrender.com/api`
   - `VITE_APP_NAME` = `TRAVELMATE AI`
   - `VITE_APP_TAGLINE` = `Explore More. Plan Less. Let AI Guide Your Journey.`
4. Click **Deploy** and note the assigned production URL (e.g. `https://travelmate-ai.vercel.app`).

---

## Step 4: Wire Production CORS on Render

1. Return to Render Dashboard -> `travelmate-ai-backend` -> **Environment**.
2. Set `ALLOWED_ORIGINS` to your exact Vercel URL(s) (no trailing slash):
   ```text
   https://travelmate-ai.vercel.app,http://localhost:5173
   ```
3. Save & let Render trigger a quick restart.

---

## Step 5: Verify Production Health

1. Open `https://<your-render-service>.onrender.com/api/health` -> verify `database.mode` is `"mongodb"` (if Atlas is configured) and `status` is `"healthy"`.
2. Open `https://<your-render-service>.onrender.com/api/llm/status` -> verify `reachable: true` and `data_status: "LIVE DATA"`.
3. Open your Vercel URL, register a test user, generate a 3-day trip, test Dynamic AI Places on Day 2, and check browser DevTools Network tab for `200 OK` with zero CORS errors.
