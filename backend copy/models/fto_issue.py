from pydantic import BaseModel, Field
from typing import List
from datetime import datetime

class FTOIssue(BaseModel):
    issue_id: str
    project_id: str
    jurisdiction: str
    risk_level: int
    patent_refs: List[str] = []
    rationale: str
    mitigation_options: List[str] = []
    owner: str
    status: str = "under_review"
    created_at: datetime = Field(default_factory=datetime.utcnow)

class FTOIssueCreate(BaseModel):
    project_id: str
    jurisdiction: str
    risk_level: int
    patent_refs: List[str]
    rationale: str
    mitigation_options: List[str]
    owner: str