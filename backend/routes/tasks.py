from fastapi import APIRouter, HTTPException
from typing import List
from models.task import Task, TaskCreate
import os
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
from pathlib import Path

# Load env variables
load_dotenv(Path(__file__).parent.parent / '.env')

router = APIRouter(prefix="/api/tasks", tags=["tasks"])

_client = AsyncIOMotorClient(os.environ.get('MONGO_URL'))
_db = _client[os.environ.get('DB_NAME')]
tasks_collection = _db['tasks']

@router.get("/project/{project_id}", response_model=List[Task])
async def get_tasks_by_project(project_id: str):
    """Get all tasks for a project"""
    tasks = await tasks_collection.find({"project_id": project_id}, {"_id": 0}).limit(100).to_list(100)
    return tasks

@router.post("", response_model=Task)
async def create_task(task: TaskCreate):
    """Create a new task"""
    count = await tasks_collection.count_documents({})
    task_id = f"task_{count + 1:03d}"

    new_task = Task(
        task_id=task_id,
        **task.model_dump()
    )

    await tasks_collection.insert_one(new_task.model_dump())
    return new_task

@router.patch("/{task_id}")
async def update_task_status(task_id: str, status: str):
    """Update task status"""
    result = await tasks_collection.update_one(
        {"task_id": task_id},
        {"$set": {"status": status}}
    )

    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Task not found")

    return {"message": "Task updated successfully"}