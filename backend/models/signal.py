from pydantic import BaseModel, Field
from datetime import datetime

class Signal(BaseModel):
    signal_id: str
    type: str
    title: str
    entity: str
    date: str
    impact: str
    summary: str
    link: str
    recommended_action: str
    status: str = "new"
    detected_at: datetime = Field(default_factory=datetime.utcnow)

class SignalCreate(BaseModel):
    type: str
    title: str
    entity: str
    summary: str
    impact: str
    recommended_action: str