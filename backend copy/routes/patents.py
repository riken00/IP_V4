from fastapi import APIRouter, HTTPException, Query
from typing import List, Optional
from models.patent import Patent, PatentCreate
import os
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
from pathlib import Path

# Load env variables
load_dotenv(Path(__file__).parent.parent / '.env')

router = APIRouter(prefix="/api/patents", tags=["patents"])

_client = AsyncIOMotorClient(os.environ.get('MONGO_URL'))
_db = _client[os.environ.get('DB_NAME')]
patents_collection = _db['patents']

@router.get("", response_model=List[Patent])
async def get_patents(
    project_id: Optional[str] = Query(None),
    jurisdiction: Optional[str] = Query(None),
    limit: int = Query(100, le=1000)
):
    """Get patents with optional filters"""
    query = {}
    if project_id:
        query["project_ids"] = project_id
    if jurisdiction:
        query["jurisdictions"] = jurisdiction

    patents = await patents_collection.find(query, {"_id": 0}).limit(limit).to_list(limit)
    return patents

@router.get("/{patent_id}", response_model=Patent)
async def get_patent(patent_id: str):
    """Get a specific patent"""
    patent = await patents_collection.find_one({"patent_id": patent_id}, {"_id": 0})
    if not patent:
        raise HTTPException(status_code=404, detail="Patent not found")
    return patent

@router.post("", response_model=Patent)
async def create_patent(patent: PatentCreate):
    """Add a new patent"""
    new_patent = Patent(**patent.model_dump())
    await patents_collection.insert_one(new_patent.model_dump())
    return new_patent