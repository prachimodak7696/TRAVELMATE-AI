# TRAVELMATE AI – Safe GitHub Setup Guide

Follow these steps when initializing Git and pushing **TRAVELMATE AI** to GitHub so no API keys, `.env` files, or private local JSON data are uploaded.

---

## 1. Pre-Initialization Safety Check

Before running `git init`, confirm that sensitive files are present in `.gitignore`:
- `.env`, `frontend/.env`, `*.env` (while keeping `.env.example` and `frontend/.env.example`)
- `backend/data/saved_trips.json` and `backend/data/local_users.json`
- `.coverage`, `coverage.xml`, `htmlcov/`, `.pytest_cache/`, `__pycache__/`
- `node_modules/`, `frontend/node_modules/`, `frontend/dist/`
- `project-report/quality-assurance/screenshots/`

---

## 2. Initialize Git & Inspect Staged Files Safely

Run from the project root (`agentic ai treap planing`):

```bash
# 1. Initialize local Git repository
git init
git branch -M main

# 2. Preview what Git intends to track (DO NOT skip this check!)
git status
```

Verify that **none** of the following appear under *Untracked files*:
- `.env` or `frontend/.env`
- `backend/data/saved_trips.json` or `backend/data/local_users.json`
- `frontend/node_modules/` or `frontend/dist/`
- `.coverage` or `.pytest_cache/`

If any sensitive or generated file appears, stop and check `.gitignore` before staging.

---

## 3. Initial Commit & Push to GitHub

```bash
# Stage safe project files
git add .

# Double-check staged file list before committing
git diff --cached --name-only

# Create initial commit
git commit -m "Prepare TRAVELMATE AI for Render and Vercel deployment"

# Link your GitHub repository and push
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

---

## 4. Emergency Cleanup (If a Secret Was Ever Committed)

1. Immediately revoke and rotate the exposed API key (`GROQ_API_KEY`, `MONGODB_URI`, etc.) in the provider console.
2. Remove the file from Git index (`git rm --cached .env`) and scrub history using `git filter-repo` before force-pushing.
