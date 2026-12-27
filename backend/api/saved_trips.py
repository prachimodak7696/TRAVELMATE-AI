import logging
from fastapi import APIRouter, HTTPException, Body, Depends
from typing import Dict, Any
from backend.database.repository import TripRepository
from backend.services.auth_service import get_current_user

logger = logging.getLogger("travelmate.api.saved_trips")
router = APIRouter(prefix="/api/saved-trips", tags=["Saved Trips"])


def _assert_trip_owner(trip: Dict[str, Any], current_user: Dict[str, Any]) -> None:
    if trip.get("user_id") != current_user["id"]:
        raise HTTPException(status_code=403, detail="Forbidden: you do not have access to this trip.")


@router.post("")
async def save_trip(
    trip: Dict[str, Any] = Body(...),
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    try:
        scoped_trip = dict(trip)
        scoped_trip["user_id"] = current_user["id"]
        scoped_trip["owner_email"] = current_user["email"]
        saved = await TripRepository.save_trip(scoped_trip)
        return {"success": True, "data": saved}
    except Exception:
        logger.exception("Failed to save trip")
        raise HTTPException(status_code=500, detail="Failed to save trip due to an internal error.")


@router.get("")
async def list_trips(current_user: Dict[str, Any] = Depends(get_current_user)):
    try:
        trips = await TripRepository.list_trips()
        owned = [t for t in trips if t.get("user_id") == current_user["id"]]
        return {"success": True, "data": owned}
    except Exception:
        logger.exception("Failed to fetch saved trips")
        raise HTTPException(status_code=500, detail="Failed to fetch saved trips due to an internal error.")


@router.get("/{trip_id}")
async def get_trip(trip_id: str, current_user: Dict[str, Any] = Depends(get_current_user)):
    trip = await TripRepository.get_trip(trip_id)
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found.")
    _assert_trip_owner(trip, current_user)
    return {"success": True, "data": trip}


@router.delete("/{trip_id}")
async def delete_trip(trip_id: str, current_user: Dict[str, Any] = Depends(get_current_user)):
    trip = await TripRepository.get_trip(trip_id)
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found or could not be deleted.")
    _assert_trip_owner(trip, current_user)
    success = await TripRepository.delete_trip(trip_id)
    if not success:
        raise HTTPException(status_code=404, detail="Trip not found or could not be deleted.")
    return {"success": True, "message": "Trip deleted successfully."}


@router.post("/{trip_id}/duplicate")
async def duplicate_trip(trip_id: str, current_user: Dict[str, Any] = Depends(get_current_user)):
    trip = await TripRepository.get_trip(trip_id)
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found.")
    _assert_trip_owner(trip, current_user)
    duplicated = await TripRepository.duplicate_trip(trip_id)
    if not duplicated:
        raise HTTPException(status_code=404, detail="Trip not found.")
    return {"success": True, "data": duplicated}
