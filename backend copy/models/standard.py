from pydantic import BaseModel
from typing import List
from datetime import datetime

class Standard(BaseModel):
    std_id: str
    body: str
    title: str
    version: str
    date: str
    scope: str
    link: str
    relevance_score: float = 0.0
    confidence: float = 0.0
    project_ids: List[str] = []
    indexed_at: datetime = datetime.utcnow()

class StandardCreate(BaseModel):
    std_id: str
    body: str
    title: str
    version: str
    date: str
    scope: str
    link: str
    project_ids: List[str] = []