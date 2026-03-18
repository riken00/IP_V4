from fastapi import APIRouter, HTTPException, Query
from typing import List, Optional
from pydantic import BaseModel, Field
import os
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
from pathlib import Path
import uuid
from datetime import datetime, timezone

load_dotenv(Path(__file__).parent.parent / '.env')

router = APIRouter(prefix="/api/standards", tags=["standards"])

_client = AsyncIOMotorClient(os.environ.get('MONGO_URL'))
_db = _client[os.environ.get('DB_NAME')]


class Standard(BaseModel):
    std_id: str
    project_id: str
    title: str
    body: str = "ISO"
    version: str = ""
    date: str = ""
    scope: str = ""
    relevance_score: float = 0.8
    confidence: float = 0.85
    link: str = ""
    status: str = "active"
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


@router.get("", response_model=List[Standard])
async def get_standards(project_id: Optional[str] = Query(None)):
    query = {}
    if project_id:
        query["project_id"] = project_id
    standards = await _db["standards"].find(query, {"_id": 0}).sort("relevance_score", -1).limit(50).to_list(50)
    return standards


@router.post("", response_model=Standard)
async def create_standard(standard: Standard):
    await _db["standards"].insert_one(standard.model_dump())
    return standard


@router.delete("/{std_id}")
async def delete_standard(std_id: str):
    result = await _db["standards"].delete_one({"std_id": std_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Standard not found")
    return {"message": "Deleted"}
