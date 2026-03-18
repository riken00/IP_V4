from fastapi import APIRouter, HTTPException
from typing import List
from models.fto_issue import FTOIssue, FTOIssueCreate
import os
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
from pathlib import Path

# Load env variables
load_dotenv(Path(__file__).parent.parent / '.env')

router = APIRouter(prefix="/api/fto-issues", tags=["fto"])

_client = AsyncIOMotorClient(os.environ.get('MONGO_URL'))
_db = _client[os.environ.get('DB_NAME')]
fto_collection = _db['fto_issues']

@router.get("/project/{project_id}", response_model=List[FTOIssue])
async def get_fto_issues_by_project(project_id: str):
    """Get all FTO issues for a project"""
    issues = await fto_collection.find({"project_id": project_id}, {"_id": 0}).limit(100).to_list(100)
    return issues

@router.get("/{issue_id}", response_model=FTOIssue)
async def get_fto_issue(issue_id: str):
    """Get a specific FTO issue"""
    issue = await fto_collection.find_one({"issue_id": issue_id}, {"_id": 0})
    if not issue:
        raise HTTPException(status_code=404, detail="FTO issue not found")
    return issue

@router.post("", response_model=FTOIssue)
async def create_fto_issue(issue: FTOIssueCreate):
    """Create a new FTO issue"""
    count = await fto_collection.count_documents({})
    issue_id = f"fto_{count + 1:03d}"

    new_issue = FTOIssue(
        issue_id=issue_id,
        **issue.model_dump()
    )

    await fto_collection.insert_one(new_issue.model_dump())
    return new_issue