from fastapi import APIRouter, HTTPException, Query
from typing import List, Optional
from pydantic import BaseModel, Field, ConfigDict
import os
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
from pathlib import Path
import uuid
from datetime import datetime, timezone

load_dotenv(Path(__file__).parent.parent / '.env')

router = APIRouter(prefix="/api/evidence-packs", tags=["evidence-packs"])

_client = AsyncIOMotorClient(os.environ.get('MONGO_URL'))
_db = _client[os.environ.get('DB_NAME')]


class EvidencePack(BaseModel):
    pack_id: str = Field(default_factory=lambda: f"pack_{uuid.uuid4().hex[:8]}")
    project_ids: str  # match DB field name exactly
    type: str = "Prior_Art"
    sections: List[str] = []
    version: str = "v1.0"
    created_by: str = "AI Agent"
    summary: str = ""
    content: str = ""
    approvals: List[str] = []
    last_updated: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    model_config = ConfigDict(arbitrary_types_allowed=True)

@router.get("", response_model=List[EvidencePack])
async def get_evidence_packs(project_id: Optional[str] = Query(None)):
    query = {}
    if project_id:
        query["project_ids"] = project_id  # plain string match
    
    packs = await _db["evidence_packs"].find(query, {"_id": 0}).sort("created_at", -1).limit(50).to_list(50)
    return packs


@router.get("/{pack_id}", response_model=EvidencePack)
async def get_evidence_pack(pack_id: str):
    pack = await _db["evidence_packs"].find_one({"pack_id": pack_id}, {"_id": 0})
    if not pack:
        raise HTTPException(status_code=404, detail="Evidence pack not found")
    return pack


@router.post("", response_model=EvidencePack)
async def create_evidence_pack(pack: EvidencePack):
    await _db["evidence_packs"].insert_one(pack.model_dump())
    return pack


@router.delete("/{pack_id}")
async def delete_evidence_pack(pack_id: str):
    result = await _db["evidence_packs"].delete_one({"pack_id": pack_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Pack not found")
    return {"message": "Deleted"}
