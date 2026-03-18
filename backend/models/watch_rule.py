from pydantic import BaseModel
from typing import List
from datetime import datetime

class WatchRule(BaseModel):
    rule_id: str
    project_id: str
    entities: List[str] = []
    keywords: List[str] = []
    cpc: List[str] = []
    authors: List[str] = []
    triggers: List[str] = []
    frequency: str = "daily"
    notify_roles: List[str] = []
    created_at: datetime = datetime.utcnow()

class WatchRuleCreate(BaseModel):
    project_id: str
    entities: List[str]
    keywords: List[str]
    triggers: List[str]
    frequency: str = "daily"