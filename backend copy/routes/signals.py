from fastapi import APIRouter, HTTPException
from typing import List
from models.signal import Signal, SignalCreate
from datetime import datetime
import os
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
from pathlib import Path

# Load env variables
load_dotenv(Path(__file__).parent.parent / '.env')

router = APIRouter(prefix="/api/signals", tags=["signals"])

_client = AsyncIOMotorClient(os.environ.get('MONGO_URL'))
_db = _client[os.environ.get('DB_NAME')]
signals_collection = _db['signals']

@router.get("", response_model=List[Signal])
async def get_signals(limit: int = 50):
    """Get recent signals"""
    signals = await signals_collection.find({}, {"_id": 0}).sort("detected_at", -1).limit(limit).to_list(limit)
    return signals

@router.post("", response_model=Signal)
async def create_signal(signal: SignalCreate):
    """Create a new signal"""
    count = await signals_collection.count_documents({})
    signal_id = f"sig_{count + 1:03d}"

    new_signal = Signal(
        signal_id=signal_id,
        date=datetime.utcnow().strftime("%Y-%m-%d"),
        link="#",
        **signal.model_dump()
    )

    await signals_collection.insert_one(new_signal.model_dump())
    return new_signal