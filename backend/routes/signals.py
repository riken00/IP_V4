# from fastapi import APIRouter, HTTPException
# from typing import List
# from models.signal import Signal, SignalCreate
# from datetime import datetime
# import os
# from motor.motor_asyncio import AsyncIOMotorClient
# from dotenv import load_dotenv
# from pathlib import Path

# # Load env variables
# load_dotenv(Path(__file__).parent.parent / '.env')

# router = APIRouter(prefix="/api/signals", tags=["signals"])

# _client = AsyncIOMotorClient(os.environ.get('MONGO_URL'))
# _db = _client[os.environ.get('DB_NAME')]
# signals_collection = _db['signals']

# @router.get("", response_model=List[Signal])
# async def get_signals(limit: int = 50):
#     """Get recent signals"""
#     signals = await signals_collection.find({}, {"_id": 0}).sort("detected_at", -1).limit(limit).to_list(limit)
#     return signals

# @router.post("", response_model=Signal)
# async def create_signal(signal: SignalCreate):
#     """Create a new signal"""
#     count = await signals_collection.count_documents({})
#     signal_id = f"sig_{count + 1:03d}"

#     new_signal = Signal(
#         signal_id=signal_id,
#         date=datetime.utcnow().strftime("%Y-%m-%d"),
#         link="#",
#         **signal.model_dump()
#     )

#     await signals_collection.insert_one(new_signal.model_dump())
#     return new_signal


# routes/signals.py
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field
from typing import List, Optional
import os, uuid
from datetime import datetime, timezone
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
from pathlib import Path

load_dotenv(Path(__file__).parent.parent / '.env')

router = APIRouter(prefix="/api/signals", tags=["signals"])

_client = AsyncIOMotorClient(os.environ.get('MONGO_URL'))
_db = _client[os.environ.get('DB_NAME')]
signals_collection = _db['signals']


class Signal(BaseModel):
    signal_id: str = Field(default_factory=lambda: f"sig_{uuid.uuid4().hex[:8]}")
    project_id: Optional[str] = None
    title: str
    entity: str
    type: str                        # patent_filing, publication, competitor_activity
    impact: str = "medium"           # high / medium / low
    summary: str = ""
    recommended_action: str = ""
    status: str = "new"              # new / reviewed / dismissed
    date: str = Field(default_factory=lambda: datetime.now(timezone.utc).strftime("%Y-%m-%d"))
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class WatchRule(BaseModel):
    rule_id: str = Field(default_factory=lambda: f"rule_{uuid.uuid4().hex[:8]}")
    project_id: str
    entities: List[str] = []
    keywords: List[str] = []
    frequency: str = "daily"         # realtime / daily / weekly
    status: str = "active"
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


# ── Signals ──────────────────────────────────────────────────────────────────

@router.get("", response_model=List[Signal])
async def get_signals(
    project_id: Optional[str] = Query(None),
    limit: int = Query(50, le=200)
):
    query = {}
    if project_id:
        query["project_id"] = project_id
    signals = await signals_collection.find(query, {"_id": 0}).sort("created_at", -1).limit(limit).to_list(limit)
    return signals


@router.patch("/{signal_id}/status")
async def update_signal_status(signal_id: str, status: str = Query(...)):
    """Dismiss or mark a signal as reviewed"""
    allowed = {"new", "reviewed", "dismissed"}
    if status not in allowed:
        raise HTTPException(status_code=400, detail=f"status must be one of {allowed}")
    
    result = await signals_collection.update_one(
        {"signal_id": signal_id},
        {"$set": {"status": status}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Signal not found")
    return {"signal_id": signal_id, "status": status}


# ── Watch Rules ───────────────────────────────────────────────────────────────

@router.get("/watch-rules", response_model=List[WatchRule])
async def get_watch_rules(project_id: str = Query(...)):
    rules = await _db["watch_rules"].find({"project_id": project_id}, {"_id": 0}).to_list(100)
    return rules


@router.post("/watch-rules", response_model=WatchRule)
async def create_watch_rule(rule: WatchRule):
    await _db["watch_rules"].insert_one(rule.model_dump())
    return rule


@router.delete("/watch-rules/{rule_id}")
async def delete_watch_rule(rule_id: str):
    result = await _db["watch_rules"].delete_one({"rule_id": rule_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Watch rule not found")
    return {"deleted": rule_id}