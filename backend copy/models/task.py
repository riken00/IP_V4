from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class Task(BaseModel):
    task_id: str
    project_id: str
    title: str
    assignee: str
    due_date: str
    status: str = "pending"
    dependency: Optional[str] = None
    created_at: datetime = datetime.utcnow()

class TaskCreate(BaseModel):
    project_id: str
    title: str
    assignee: str
    due_date: str
    status: str = "pending"