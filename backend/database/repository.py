import asyncio
import json
import os
import copy
import uuid
from datetime import datetime, timezone
from typing import List, Optional, Dict, Any
from backend.database.mongo import db_manager, LOCAL_STORAGE_FILE
from backend.models.trip import TravelPlan

_FILE_LOCK = asyncio.Lock()

class TripRepository:
    @staticmethod
    def _read_local_file() -> List[Dict[str, Any]]:
        try:
            if os.path.exists(LOCAL_STORAGE_FILE):
                with open(LOCAL_STORAGE_FILE, "r", encoding="utf-8") as f:
                    return json.load(f)
        except Exception:
            pass
        return []

    @staticmethod
    def _write_local_file(trips: List[Dict[str, Any]]) -> None:
        with open(LOCAL_STORAGE_FILE, "w", encoding="utf-8") as f:
            json.dump(trips, f, indent=2, ensure_ascii=False)

    @classmethod
    async def save_trip(cls, trip_data: Dict[str, Any]) -> Dict[str, Any]:
        trip_dict = copy.deepcopy(trip_data)
        if not trip_dict.get("id"):
            trip_dict["id"] = f"trip_{uuid.uuid4().hex[:10]}"
        if not trip_dict.get("created_at"):
            trip_dict["created_at"] = datetime.now(timezone.utc).isoformat()
        trip_dict["is_saved"] = True

        if db_manager.is_connected and db_manager.db is not None:
            # Upsert into MongoDB
            await db_manager.db.trips.replace_one(
                {"id": trip_dict["id"]},
                trip_dict,
                upsert=True
            )
        else:
            # Local storage with async lock to prevent concurrent truncation
            async with _FILE_LOCK:
                trips = cls._read_local_file()
                existing_idx = next((i for i, t in enumerate(trips) if t.get("id") == trip_dict["id"]), -1)
                if existing_idx >= 0:
                    trips[existing_idx] = trip_dict
                else:
                    trips.append(trip_dict)
                cls._write_local_file(trips)

        return trip_dict

    @classmethod
    async def get_trip(cls, trip_id: str) -> Optional[Dict[str, Any]]:
        if db_manager.is_connected and db_manager.db is not None:
            doc = await db_manager.db.trips.find_one({"id": trip_id}, {"_id": 0})
            return doc
        else:
            trips = cls._read_local_file()
            for t in trips:
                if t.get("id") == trip_id:
                    return t
        return None

    @classmethod
    async def list_trips(cls) -> List[Dict[str, Any]]:
        if db_manager.is_connected and db_manager.db is not None:
            cursor = db_manager.db.trips.find({}, {"_id": 0}).sort("created_at", -1)
            return await cursor.to_list(length=100)
        else:
            trips = cls._read_local_file()
            trips.sort(key=lambda x: x.get("created_at", ""), reverse=True)
            return trips

    @classmethod
    async def delete_trip(cls, trip_id: str) -> bool:
        if db_manager.is_connected and db_manager.db is not None:
            res = await db_manager.db.trips.delete_one({"id": trip_id})
            return res.deleted_count > 0
        else:
            trips = cls._read_local_file()
            init_len = len(trips)
            trips = [t for t in trips if t.get("id") != trip_id]
            if len(trips) < init_len:
                cls._write_local_file(trips)
                return True
            return False

    @classmethod
    async def duplicate_trip(cls, trip_id: str) -> Optional[Dict[str, Any]]:
        original = await cls.get_trip(trip_id)
        if not original:
            return None
        duplicated = copy.deepcopy(original)
        duplicated["id"] = f"trip_{uuid.uuid4().hex[:10]}"
        duplicated["title"] = f"Copy of {duplicated.get('title', 'Trip')}"
        duplicated["created_at"] = datetime.now(timezone.utc).isoformat()
        return await cls.save_trip(duplicated)

    @classmethod
    async def update_trip(cls, trip_id: str, updates: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        trip = await cls.get_trip(trip_id)
        if not trip:
            return None
        trip.update(updates)
        return await cls.save_trip(trip)
