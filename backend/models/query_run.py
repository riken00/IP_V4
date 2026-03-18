from pydantic import BaseModel
from typing import List, Dict, Any
from datetime import datetime

class QueryRun(BaseModel):
    run_id: str
    project_id: str
    query_text: str
    filters: Dict[str, Any] = {}
    sources_selected: List[str] = []
    coverage_metrics: Dict[str, Any] = {}
    status: str = "completed"
    created_at: datetime = datetime.utcnow()
    created_by: str

class QueryRunCreate(BaseModel):
    project_id: str
    query_text: str
    filters: Dict[str, Any] = {}
    sources_selected: List[str] = []
    created_by: str