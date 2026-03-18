from fastapi import APIRouter, Query
from pydantic import BaseModel, Field
from typing import List, Optional, Any
import os, uuid
from datetime import datetime, timezone
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
from pathlib import Path

load_dotenv(Path(__file__).parent.parent / '.env')

router = APIRouter(prefix="/api/novelty-history", tags=["novelty"])

_client = AsyncIOMotorClient(os.environ.get('MONGO_URL'))
_db = _client[os.environ.get('DB_NAME')]
_col = _db['novelty_history']


class NoveltyHistory(BaseModel):
    history_id: str = Field(default_factory=lambda: f"nh_{uuid.uuid4().hex[:8]}")
    project_id: str
    name: str = ""
    claim_text: str
    results: List[Any] = []
    novelty_score: Optional[float] = None
    analysis: str = ""
    saved: bool = False
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


@router.get("", response_model=List[NoveltyHistory])
async def get_history(project_id: str = Query(...)):
    return await _col.find({"project_id": project_id}, {"_id": 0}).sort("created_at", -1).limit(50).to_list(50)


@router.post("", response_model=NoveltyHistory)
async def save_search(item: NoveltyHistory):
    await _col.insert_one(item.model_dump())
    return item


@router.patch("/{history_id}/save")
async def toggle_save(history_id: str):
    doc = await _col.find_one({"history_id": history_id})
    if not doc:
        from fastapi import HTTPException
        raise HTTPException(404, "Not found")
    new_val = not doc.get("saved", False)
    await _col.update_one({"history_id": history_id}, {"$set": {"saved": new_val}})
    return {"history_id": history_id, "saved": new_val}