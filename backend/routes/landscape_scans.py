from fastapi import APIRouter, HTTPException, Query
from typing import List, Optional
from pydantic import BaseModel, Field
import os
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
from pathlib import Path
from datetime import datetime, timezone
import uuid

load_dotenv(Path(__file__).parent.parent / '.env')

router = APIRouter(prefix="/api/landscape-scans", tags=["landscape-scans"])

_client = AsyncIOMotorClient(os.environ.get('MONGO_URL'))
_db = _client[os.environ.get('DB_NAME')]
scans_collection = _db['landscape_scans']


class LandscapeScan(BaseModel):
    scan_id: str = Field(default_factory=lambda: f"scan_{uuid.uuid4().hex[:8]}")
    project_id: str
    action: str  # e.g. 'landscape', 'taxonomy', 'rank', etc.
    action_label: str
    analysis: str   # full LLM text output
    confidence: float = 0.0
    execution_ms: int = 0
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class LandscapeScanCreate(BaseModel):
    project_id: str
    action: str
    action_label: str
    analysis: str
    confidence: float = 0.0
    execution_ms: int = 0


@router.post("", response_model=LandscapeScan)
async def save_landscape_scan(scan: LandscapeScanCreate):
    """Save a landscape scan result from an agent run."""
    new_scan = LandscapeScan(**scan.model_dump())
    await scans_collection.insert_one(new_scan.model_dump())
    return new_scan


@router.get("", response_model=List[LandscapeScan])
async def get_landscape_scans(
    project_id: Optional[str] = Query(None),
    action: Optional[str] = Query(None),
    limit: int = Query(20, le=100)
):
    """Get landscape scans for a project, newest first."""
    query = {}
    if project_id:
        query["project_id"] = project_id
    if action:
        query["action"] = action

    scans = await scans_collection.find(query, {"_id": 0}).sort("created_at", -1).limit(limit).to_list(limit)
    return scans


@router.get("/{scan_id}", response_model=LandscapeScan)
async def get_scan(scan_id: str):
    """Get a single landscape scan by ID."""
    scan = await scans_collection.find_one({"scan_id": scan_id}, {"_id": 0})
    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found")
    return scan


@router.delete("/{scan_id}")
async def delete_scan(scan_id: str):
    """Delete a landscape scan."""
    result = await scans_collection.delete_one({"scan_id": scan_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Scan not found")
    return {"message": "Scan deleted"}
