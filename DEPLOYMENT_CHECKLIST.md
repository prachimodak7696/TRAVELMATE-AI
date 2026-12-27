# TRAVELMATE AI – Deployment Checklist

## A. Pre-Commit / GitHub Checklist
- [ ] `.gitignore` excludes `.env`, `frontend/.env`, `backend/data/saved_trips.json`, `backend/data/local_users.json`, `.coverage`, `node_modules`, and `frontend/dist`.
- [ ] `.env.example` and `frontend/.env.example` contain only empty/placeholder values (zero real keys or passwords).
- [ ] `frontend/package.json` and `frontend/package-lock.json` contain zero OS-specific native bindings (`*-win32-x64-msvc`) in `dependencies`/`devDependencies`.
- [ ] Hardcoded `localhost` share URL removed from `BuildMyJourneyView.tsx` (uses `window.location.origin`).
- [ ] Backend `pytest` passes (`pytest -v tests/...`) and frontend `npx tsc --noEmit`, `npm run lint`, and `npm run build` succeed with 0 errors.
- [ ] `git status` and `git diff --cached --name-only` inspected before first commit.

## B. Render Backend Checklist
- [ ] Web Service created from `render.yaml` (or Python runtime `3.12.8`).
- [ ] Build command: `pip install -r backend/requirements.txt`.
- [ ] Start command: `uvicorn backend.main:app --host 0.0.0.0 --port $PORT`.
- [ ] Health check path set to `/api/health`.
- [ ] `GROQ_API_KEY` set in Render Environment.
- [ ] `AUTH_SECRET_KEY` set or generated (`generateValue: true`).
- [ ] `MONGODB_URI` points to live MongoDB Atlas cluster with Render network access allowed.
- [ ] `ALLOWED_ORIGINS` set to exact live Vercel URL (`https://<app>.vercel.app`, no trailing slash).

## C. Vercel Frontend Checklist
- [ ] Root Directory set to `frontend`.
- [ ] Framework set to `Vite` (Node.js `22.x`).
- [ ] `frontend/vercel.json` present with SPA rewrite to `/index.html`.
- [ ] `VITE_API_BASE` set to `https://<render-service>.onrender.com/api`.

## D. Live Post-Deploy Smoke Test
- [ ] `GET https://<render-service>.onrender.com/api/health` returns `200 OK` (`database.mode == "mongodb"` if Atlas configured).
- [ ] `GET https://<render-service>.onrender.com/api/llm/status` returns `reachable: true` and `data_status: "LIVE DATA"`.
- [ ] Vercel frontend loads without console or CORS errors.
- [ ] Registration, login, trip generation, `AI Places (Day 2)`, Saved Trips reload, and Build My Journey share URL (`https://...`) all work cleanly.
