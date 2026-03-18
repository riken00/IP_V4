from pydantic import BaseModel
from typing import List
from datetime import datetime

class Decision(BaseModel):
    decision_id: str
    project_id: str
    gate: str
    decision: str
    rationale: str
    date: str
    approvers: List[str] = []
    created_at: datetime = datetime.utcnow()

class DecisionCreate(BaseModel):
    project_id: str
    gate: str
    decision: str
    rationale: str
    approvers: List[str]