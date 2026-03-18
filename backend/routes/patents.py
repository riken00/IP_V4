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
        query["project_ids"] = { "$in": [project_id] }
    if jurisdiction:
        query["jurisdictions"] = {"$in": [jurisdiction]}
    print(query)
    patents = await patents_collection.find(query).limit(limit).to_list(limit)
    return patents

@router.get("", response_model=List[Patent])
async def get_patents(
    project_id: Optional[str] = Query(None),
    jurisdiction: Optional[str] = Query(None),
    limit: int = Query(100, le=1000)
):
    query = {}
    if project_id:
        query["project_ids"] = {"$in": [project_id]}
    if jurisdiction:
        query["jurisdictions"] = {"$in": [jurisdiction]}
    
    # Exclude _id and filter only real patent documents (must have patent_id)
    query["patent_id"] = {"$exists": True}
    
    patents = await patents_collection.find(query, {"_id": 0}).limit(limit).to_list(limit)
    return patents

@router.post("", response_model=Patent)
async def create_patent(patent: PatentCreate):
    """Add a new patent"""
    new_patent = Patent(**patent.model_dump())
    await patents_collection.insert_one(new_patent.model_dump())
    return new_patent