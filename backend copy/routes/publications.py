from fastapi import APIRouter, HTTPException, Query
from typing import List, Optional
from models.publication import Publication, PublicationCreate
import os
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
from pathlib import Path

# Load env variables
load_dotenv(Path(__file__).parent.parent / '.env')

router = APIRouter(prefix="/api/publications", tags=["publications"])

_client = AsyncIOMotorClient(os.environ.get('MONGO_URL'))
_db = _client[os.environ.get('DB_NAME')]
publications_collection = _db['publications']

@router.get("", response_model=List[Publication])
async def get_publications(
    project_id: Optional[str] = Query(None),
    year: Optional[int] = Query(None),
    limit: int = Query(100, le=1000)
):
    """Get publications with optional filters"""
    query = {}
    if project_id:
        query["project_ids"] = project_id
    if year:
        query["year"] = year

    publications = await publications_collection.find(query, {"_id": 0}).limit(limit).to_list(limit)
    return publications

@router.get("/{pub_id}", response_model=Publication)
async def get_publication(pub_id: str):
    """Get a specific publication"""
    pub = await publications_collection.find_one({"pub_id": pub_id}, {"_id": 0})
    if not pub:
        raise HTTPException(status_code=404, detail="Publication not found")
    return pub

@router.post("", response_model=Publication)
async def create_publication(publication: PublicationCreate):
    """Add a new publication"""
    new_pub = Publication(**publication.model_dump())
    await publications_collection.insert_one(new_pub.model_dump())
    return new_pub