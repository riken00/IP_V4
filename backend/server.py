from fastapi import FastAPI, APIRouter
from contextlib import asynccontextmanager
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List
import uuid
from datetime import datetime, timezone

# Import route modules
from routes import projects, patents, publications, fto_issues, tasks, signals, agents, landscape_scans, evidence_packs, gate_decisions, entities, standards, novelty_history

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')


logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]


# Define Models
class StatusCheck(BaseModel):
    model_config = ConfigDict(extra="ignore")  

    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_name: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class StatusCheckCreate(BaseModel):
    client_name: str


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    yield
    # Shutdown
    client.close()


# Create the main app without a prefix
app = FastAPI(title="TrakIntel API", version="1.0.0", lifespan=lifespan)

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# Add your routes to the router instead of directly to app
@api_router.get("/")
async def root():
    return {"message": "TrakIntel API v1.0.0", "docs": "/docs"}

@api_router.get("/health")
async def health():
    return {"status": "healthy", "database": "connected"}

@api_router.post("/status", response_model=StatusCheck)
async def create_status_check(input: StatusCheckCreate):
    status_dict = input.model_dump()
    status_obj = StatusCheck(**status_dict)

    # Convert to dict and serialize datetime to ISO string for MongoDB
    doc = status_obj.model_dump()
    doc['timestamp'] = doc['timestamp'].isoformat()

    _ = await db.status_checks.insert_one(doc)
    return status_obj

@api_router.get("/status", response_model=List[StatusCheck])
async def get_status_checks():
    # Exclude MongoDB's _id field from the query results
    status_checks = await db.status_checks.find({}, {"_id": 0}).to_list(1000)

    # Convert ISO string timestamps back to datetime objects
    for check in status_checks:
        if isinstance(check['timestamp'], str):
            check['timestamp'] = datetime.fromisoformat(check['timestamp'])

    return status_checks

# Include all TrakIntel routers
app.include_router(projects.router)
app.include_router(patents.router)
app.include_router(publications.router)
app.include_router(fto_issues.router)
app.include_router(tasks.router)
app.include_router(signals.router)
app.include_router(agents.router)
app.include_router(landscape_scans.router)
app.include_router(evidence_packs.router)
app.include_router(gate_decisions.router)
app.include_router(entities.router)
app.include_router(standards.router)
app.include_router(novelty_history.router)

# Include the api router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)



if __name__ == "__main__":
    import uvicorn


    host = os.getenv("HOST", "94.130.33.235")
    port = 8001


    uvicorn.run(
        "server:app",   
        host=host,
        port=port,
        ssl_keyfile="/vector/version2/project_management/IP_V4/certificates/wowapi.trakintel.ai.key",
        ssl_certfile= "/vector/version2/project_management/IP_V4/certificates/wowapi_trakintel_ai.crt",
        reload=True,
    )

