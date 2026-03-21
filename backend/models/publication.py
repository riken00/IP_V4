from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime

class Publication(BaseModel):
    pub_id: str
    title: str
    authors: List[str] = []
    affiliations: List[str] = []
    venue: Optional[str] = None
    year: Optional[int] = None
    abstract: str
    keywords: List[str] = []
    citations: int = 0
    link: Optional[str] = None
    pdf_link: Optional[str] = None
    relevance_score: float = 0.0
    evidence_links: List[str] = []
    confidence: float = 0.0
    project_ids: List[str] = []
    indexed_at: datetime = Field(default_factory=datetime.utcnow)

class PublicationCreate(BaseModel):
    pub_id: str
    title: str
    authors: List[str]
    venue: str
    year: Optional[int] = None
    abstract: str
    link: str
    pdf_link: Optional[str] = None
    project_ids: List[str] = []