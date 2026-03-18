from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime

class ProjectOwners(BaseModel):
    lead: str
    analyst: str

class ResearchProject(BaseModel):
    project_id: str
    name: str
    domain: str
    objectives: str
    scope_keywords: List[str] = []
    exclusions: List[str] = []
    geographies: List[str] = []
    time_range: str
    owners: ProjectOwners
    status: str = "active"
    priority: str = "medium"
    coverage: int = 0
    risk_level: int = 1
    open_actions: int = 0
    last_agent_update: datetime = Field(default_factory=datetime.utcnow)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class ProjectCreate(BaseModel):
    name: str
    domain: str
    objectives: str
    scope_keywords: List[str] = []
    exclusions: List[str] = []
    geographies: List[str] = []
    time_range: str = "2019-2025"
    owners: ProjectOwners
    priority: str = "medium"

class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    domain: Optional[str] = None
    objectives: Optional[str] = None
    scope_keywords: Optional[List[str]] = None
    exclusions: Optional[List[str]] = None
    geographies: Optional[List[str]] = None
    status: Optional[str] = None
    priority: Optional[str] = None
    coverage: Optional[int] = None
    risk_level: Optional[int] = None
    open_actions: Optional[int] = None