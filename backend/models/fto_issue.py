from pydantic import BaseModel, Field
from typing import List
from datetime import datetime
import uuid

class FTOIssue(BaseModel):
    issue_id: str = Field(default_factory=lambda: f"fto_{uuid.uuid4().hex[:8]}")
    project_id: str
    title: str = ""
    risk_level: int = 1
    patent_refs: List[str] = []
    assignee: str = ""
    rationale: str = ""
    jurisdiction: str = "US"
    mitigation_options: List[str] = []
    status: str = "open"
    owner: str = "AI Agent"
    created_at: str = ""

class FTOIssueCreate(BaseModel):
    project_id: str
    jurisdiction: str
    risk_level: int
    patent_refs: List[str]
    rationale: str
    mitigation_options: List[str]
    owner: str