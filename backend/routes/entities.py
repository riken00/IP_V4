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

router = APIRouter(prefix="/api/entities", tags=["entities"])

_client = AsyncIOMotorClient(os.environ.get('MONGO_URL'))
_db = _client[os.environ.get('DB_NAME')]


class Entity(BaseModel):
    entity_id: str = Field(default_factory=lambda: f"ent_{uuid.uuid4().hex[:8]}")
    project_id: str
    name: str
    type: str = "company"  # company | university | individual
    hq: str = ""
    portfolio_size: int = 0
    top_domains: List[str] = []
    key_people: List[str] = []
    website: str = ""
    partnership_rationale: str = ""
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


@router.get("", response_model=List[Entity])
async def get_entities(project_id: Optional[str] = Query(None), type: Optional[str] = Query(None)):
    query = {}
    if project_id:
        query["project_id"] = project_id
    if type:
        query["type"] = type
    entities = await _db["entities"].find(query, {"_id": 0}).sort("portfolio_size", -1).limit(50).to_list(50)
    return entities


@router.post("", response_model=Entity)
async def create_entity(entity: Entity):
    await _db["entities"].insert_one(entity.model_dump())
    return entity


@router.delete("/{entity_id}")
async def delete_entity(entity_id: str):
    result = await _db["entities"].delete_one({"entity_id": entity_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Entity not found")
    return {"message": "Deleted"}
