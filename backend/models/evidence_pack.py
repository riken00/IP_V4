from pydantic import BaseModel
from typing import List
from datetime import datetime

class EvidencePack(BaseModel):
    pack_id: str
    project_id: str
    type: str
    version: str
    sections: List[str] = []
    link: str
    created_by: str
    approvals: List[str] = []
    last_updated: datetime = datetime.utcnow()

class EvidencePackCreate(BaseModel):
    project_id: str
    type: str
    version: str
    sections: List[str]
    created_by: str