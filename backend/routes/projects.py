from fastapi import APIRouter, HTTPException
from typing import List
from models.project import ResearchProject, ProjectCreate, ProjectUpdate
from datetime import datetime
import os
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
from pathlib import Path

# Load env variables
load_dotenv(Path(__file__).parent.parent / '.env')

router = APIRouter(prefix="/api/projects", tags=["projects"])

# MongoDB connection (async)
_client = AsyncIOMotorClient(os.environ.get('MONGO_URL'))
_db = _client[os.environ.get('DB_NAME')]
projects_collection = _db['research_projects']

@router.get("", response_model=List[ResearchProject])
async def get_projects():
    """Get all research projects list"""
    projects = await projects_collection.find({}, {"_id": 0}).limit(100).to_list(100)
    return projects

@router.get("/{project_id}", response_model=ResearchProject)
async def get_project(project_id: str):
    """Get a specific project by ID"""
    project = await projects_collection.find_one({"project_id": project_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project

@router.post("", response_model=ResearchProject)
async def create_project(project: ProjectCreate):
    """Create a new research project"""
    count = await projects_collection.count_documents({})
    project_id = f"proj_{count + 1:03d}"

    new_project = ResearchProject(
        project_id=project_id,
        **project.model_dump()
    )

    await projects_collection.insert_one(new_project.model_dump())
    return new_project

@router.patch("/{project_id}", response_model=ResearchProject)
async def update_project(project_id: str, updates: ProjectUpdate):
    """Update a project"""
    update_data = {k: v for k, v in updates.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.utcnow()

    result = await projects_collection.update_one(
        {"project_id": project_id},
        {"$set": update_data}
    )

    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Project not found")

    return await get_project(project_id)

@router.delete("/{project_id}")
async def delete_project(project_id: str):
    """Delete a project (soft delete by setting status to archived)"""
    result = await projects_collection.update_one(
        {"project_id": project_id},
        {"$set": {"status": "archived", "updated_at": datetime.utcnow()}}
    )

    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Project not found")

    return {"message": "Project archived successfully"}