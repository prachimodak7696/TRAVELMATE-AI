import logging
import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from backend.config import settings
from backend.database.mongo import db_manager
from backend.api.trips import router as trips_router
from backend.api.assistant import router as assistant_router
from backend.api.saved_trips import router as saved_trips_router
from backend.api.health import router as health_router
from backend.api.replanning import router as replanning_router
from backend.api.companion import router as companion_router
from backend.api.auth import router as auth_router
from backend.api.discovery import router as discovery_router

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("travelmate.main")

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info(f"Starting {settings.PROJECT_NAME} backend...")
    await db_manager.connect()
    yield
    logger.info(f"Shutting down {settings.PROJECT_NAME} backend...")
    await db_manager.close()

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Agentic AI-powered travel planning platform automatically generating personalized trips with LangGraph.",
    version=settings.VERSION,
    lifespan=lifespan
)

_raw_origins = [o.strip().rstrip("/") for o in settings.ALLOWED_ORIGINS.split(",") if o.strip()]
_allowed_origins = _raw_origins if _raw_origins and "*" not in _raw_origins else [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:8000",
    "http://127.0.0.1:8000",
    "http://localhost:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins,
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

# API Routers
app.include_router(health_router)
app.include_router(auth_router)
app.include_router(trips_router)
app.include_router(assistant_router)
app.include_router(saved_trips_router)
app.include_router(replanning_router)
app.include_router(companion_router)
app.include_router(discovery_router)

# Mount frontend dist static files if built
frontend_dist = os.path.join(os.path.dirname(os.path.dirname(__file__)), "frontend", "dist")
frontend_assets = os.path.join(frontend_dist, "assets")

if os.path.exists(frontend_assets):
    app.mount("/assets", StaticFiles(directory=frontend_assets), name="assets")

@app.get("/")
async def serve_spa_root():
    index_file = os.path.join(frontend_dist, "index.html")
    if os.path.exists(index_file):
        return FileResponse(index_file)
    return {
        "project": settings.PROJECT_NAME,
        "tagline": settings.TAGLINE,
        "docs_url": "/docs",
        "health_url": "/api/health"
    }


if __name__ == "__main__":
    import uvicorn

    port = int(os.environ.get("PORT", settings.PORT))
    uvicorn.run("backend.main:app", host="0.0.0.0", port=port)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.main:app", host=settings.HOST, port=settings.PORT, reload=True)
