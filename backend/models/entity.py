from pydantic import BaseModel
from typing import List
from datetime import datetime

class Entity(BaseModel):
    entity_id: str
    name: str
    type: str
    hq: str
    website: str
    portfolio_size: int = 0
    top_domains: List[str] = []
    key_people: List[str] = []
    project_ids: List[str] = []
    created_at: datetime = datetime.utcnow()

class EntityCreate(BaseModel):
    entity_id: str
    name: str
    type: str
    hq: str
    website: str
    project_ids: List[str] = []