import json
import os
import asyncio
import logging
from typing import Optional, Dict, Any, List
from motor.motor_asyncio import AsyncIOMotorClient
from backend.config import settings

logger = logging.getLogger("travelmate.database")

DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data")
LOCAL_STORAGE_FILE = os.path.join(DATA_DIR, "saved_trips.json")

class DatabaseManager:
    def __init__(self):
        self.client: Optional[AsyncIOMotorClient] = None
        self.db = None
        self.is_connected = False
        self.mode = "local_json"  # or "mongodb"
        self._ensure_local_data_dir()

    def _ensure_local_data_dir(self):
        os.makedirs(DATA_DIR, exist_ok=True)
        if not os.path.exists(LOCAL_STORAGE_FILE):
            with open(LOCAL_STORAGE_FILE, "w", encoding="utf-8") as f:
                json.dump([], f)

    async def connect(self):
        try:
            logger.info(f"Attempting to connect to MongoDB at {settings.MONGODB_URI}...")
            # Set a fast server selection timeout so startup is never delayed if MongoDB is not running
            self.client = AsyncIOMotorClient(
                settings.MONGODB_URI,
                serverSelectionTimeoutMS=1500
            )
            # Ping the database
            await self.client.admin.command('ping')
            self.db = self.client[settings.MONGODB_DB_NAME]
            self.is_connected = True
            self.mode = "mongodb"
            logger.info("Successfully connected to live MongoDB database.")
        except Exception as e:
            self.is_connected = False
            self.mode = "local_json"
            logger.warning(
                f"MongoDB connection failed or unavailable ({e}). "
                f"Failing gracefully to persistent local JSON repository at {LOCAL_STORAGE_FILE}."
            )

    async def close(self):
        if self.client:
            self.client.close()
            logger.info("MongoDB client connection closed.")

    def get_status(self) -> Dict[str, Any]:
        return {
            "is_connected": self.is_connected,
            "mode": self.mode,
            "database": settings.MONGODB_DB_NAME if self.is_connected else "Local JSON Storage",
            "storage_path": LOCAL_STORAGE_FILE if not self.is_connected else "MongoDB Cluster",
        }

db_manager = DatabaseManager()
