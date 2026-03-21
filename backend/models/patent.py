from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime

class Patent(BaseModel):
    patent_id: str
    title: str = ""
    assignee: str = ""
    inventors: List[str] = []
    priority_date: Optional[str] = None
    publication_date: str = ""
    jurisdictions: List[str] = []
    ipc: List[str] = []
    abstract: str = ""                    # ← was required, now has default
    claims_summary: Optional[str] = None
    citations_forward: int = 0
    citations_backward: int = 0
    family_id: Optional[str] = None
    legal_status: str = "Active"
    link: Optional[str] = None
    pdf_link: Optional[str] = None
    relevance_score: float = 0.0
    novelty_flag: bool = False
    evidence_links: List[str] = []
    confidence: float = 0.0
    project_ids: List[str] = []
    rank: Optional[int] = None
    ranking_reason: Optional[str] = None
    tags: List[str] = []
    claims_count: Optional[int] = None

class PatentCreate(BaseModel):
    patent_id: str
    title: str
    assignee: str = ""
    inventors: List[str] = []
    priority_date: Optional[str] = None
    publication_date: str = ""
    jurisdictions: List[str] = []
    ipc: List[str] = []
    abstract: str = ""
    claims_summary: Optional[str] = None
    link: Optional[str] = None
    pdf_link: Optional[str] = None
    project_ids: List[str] = []