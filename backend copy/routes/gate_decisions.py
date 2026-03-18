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

router = APIRouter(prefix="/api/gate-decisions", tags=["gate-decisions"])

_client = AsyncIOMotorClient(os.environ.get('MONGO_URL'))
_db = _client[os.environ.get('DB_NAME')]


class GateDecision(BaseModel):
    decision_id: str = Field(default_factory=lambda: f"dec_{uuid.uuid4().hex[:8]}")
    project_id: str
    gate: str
    decision: str  # approved | rejected | approved_with_conditions
    rationale: str = ""
    approvers: List[str] = []
    date: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat()[:10])
    conditions: List[str] = []
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


@router.get("", response_model=List[GateDecision])
async def get_gate_decisions(project_id: Optional[str] = Query(None)):
    query = {}
    if project_id:
        query["project_id"] = project_id
    decisions = await _db["gate_decisions"].find(query, {"_id": 0}).sort("created_at", -1).limit(50).to_list(50)
    return decisions


@router.post("", response_model=GateDecision)
async def create_gate_decision(decision: GateDecision):
    await _db["gate_decisions"].insert_one(decision.model_dump())
    return decision


@router.delete("/{decision_id}")
async def delete_gate_decision(decision_id: str):
    result = await _db["gate_decisions"].delete_one({"decision_id": decision_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Decision not found")
    return {"message": "Deleted"}
