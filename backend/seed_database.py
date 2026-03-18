import os
import sys
from pymongo import MongoClient
from datetime import datetime
from dotenv import load_dotenv
from pathlib import Path

# Load env variables
load_dotenv(Path(__file__).parent / '.env')

# Add backend directory to path
sys.path.append('/app/backend')

# MongoDB connection
client = MongoClient(os.environ.get('MONGO_URL', 'mongodb://localhost:27017'))
db = client[os.environ.get('DB_NAME', 'test_database')]

def seed_database():
    """Seed database with initial mock data"""
    
    print("🌱 Seeding TrakIntel database...")
    
    # Clear existing collections
    collections = ['research_projects', 'patents', 'publications', 'standards', 
                   'entities', 'fto_issues', 'tasks', 'signals', 'evidence_packs', 'decisions']
    
    for collection in collections:
        db[collection].delete_many({})
        print(f"✓ Cleared {collection}")
    
    # Seed Projects
    projects = [
        {
            "project_id": "proj_001",
            "name": "AI Guardrail Systems",
            "domain": "AI Safety & Compliance",
            "objectives": "Identify existing IP landscape for AI safety guardrails and develop patent strategy",
            "scope_keywords": ["AI safety", "guardrails", "compliance", "content moderation", "AI ethics"],
            "exclusions": ["general machine learning", "traditional content filtering"],
            "geographies": ["US", "EU", "CN"],
            "time_range": "2019-2025",
            "owners": {"lead": "Sarah Chen", "analyst": "Mark Rodriguez"},
            "status": "active",
            "priority": "high",
            "coverage": 85,
            "risk_level": 2,
            "open_actions": 5,
            "last_agent_update": datetime.utcnow(),
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        },
        {
            "project_id": "proj_002",
            "name": "Quantum Cryptography",
            "domain": "Quantum Computing",
            "objectives": "Map quantum encryption patent landscape and identify FTO risks",
            "scope_keywords": ["quantum cryptography", "QKD", "post-quantum", "quantum encryption"],
            "exclusions": ["classical cryptography"],
            "geographies": ["US", "EU", "JP", "KR"],
            "time_range": "2018-2025",
            "owners": {"lead": "Dr. James Liu", "analyst": "Emma Watson"},
            "status": "active",
            "priority": "critical",
            "coverage": 92,
            "risk_level": 3,
            "open_actions": 8,
            "last_agent_update": datetime.utcnow(),
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }
    ]
    db.research_projects.insert_many(projects)
    print(f"✓ Seeded {len(projects)} projects")
    
    # Seed Patents (sample data)
    patents = [
        {
            "patent_id": "US11234567B2",
            "title": "System and method for real-time AI content safety validation",
            "assignee": "SafeAI Inc.",
            "inventors": ["John Smith", "Alice Brown"],
            "priority_date": "2021-03-15",
            "publication_date": "2023-01-24",
            "jurisdictions": ["US"],
            "ipc": ["G06N 3/08", "G06F 21/62"],
            "abstract": "A system for monitoring and validating AI-generated content in real-time using multi-layered guardrails...",
            "claims_summary": "20 claims covering real-time monitoring, multi-layer validation, and automated content flagging",
            "citations_forward": 12,
            "citations_backward": 45,
            "family_id": "FAM-001",
            "legal_status": "Active",
            "link": "https://patents.google.com/patent/US11234567B2",
            "relevance_score": 0.94,
            "novelty_flag": True,
            "evidence_links": ["evidence_001", "evidence_003"],
            "confidence": 0.92,
            "project_ids": ["proj_001"],
            "indexed_at": datetime.utcnow()
        }
    ]
    db.patents.insert_many(patents)
    print(f"✓ Seeded {len(patents)} patents")
    
    # Seed FTO Issues
    fto_issues = [
        {
            "issue_id": "fto_001",
            "project_id": "proj_001",
            "jurisdiction": "US",
            "risk_level": 3,
            "patent_refs": ["US11234567B2", "US10987654B1"],
            "rationale": "Our proposed real-time validation approach may overlap with claims 1-5 of US11234567B2",
            "mitigation_options": ["Design around using batch processing", "License from SafeAI Inc.", "Partner for co-development"],
            "owner": "Sarah Chen",
            "status": "under_review",
            "created_at": datetime.utcnow()
        }
    ]
    db.fto_issues.insert_many(fto_issues)
    print(f"✓ Seeded {len(fto_issues)} FTO issues")
    
    # Seed Tasks
    tasks = [
        {
            "task_id": "task_001",
            "project_id": "proj_001",
            "title": "Review FTO issue with SafeAI patent",
            "assignee": "Sarah Chen",
            "due_date": "2025-02-15",
            "status": "in_progress",
            "dependency": None,
            "created_at": datetime.utcnow()
        },
        {
            "task_id": "task_002",
            "project_id": "proj_001",
            "title": "Update landscape evidence pack with Q1 2025 patents",
            "assignee": "Mark Rodriguez",
            "due_date": "2025-02-20",
            "status": "pending",
            "dependency": None,
            "created_at": datetime.utcnow()
        }
    ]
    db.tasks.insert_many(tasks)
    print(f"✓ Seeded {len(tasks)} tasks")
    
    # Seed Signals
    signals = [
        {
            "signal_id": "sig_001",
            "type": "new_patent",
            "title": "New Patent Filed: OpenAI Safety Framework",
            "entity": "OpenAI",
            "date": "2025-02-08",
            "impact": "high",
            "summary": "OpenAI filed a comprehensive patent covering multi-stage safety verification for LLMs",
            "link": "https://patents.google.com/...",
            "recommended_action": "Review for potential FTO issues",
            "status": "new",
            "detected_at": datetime.utcnow()
        },
        {
            "signal_id": "sig_002",
            "type": "new_publication",
            "title": "Nature Paper: Adversarial Testing of AI Guardrails",
            "entity": "DeepMind",
            "date": "2025-02-09",
            "impact": "medium",
            "summary": "DeepMind published breakthrough research on adversarial attacks against safety systems",
            "link": "https://nature.com/...",
            "recommended_action": "Update evidence pack with new findings",
            "status": "new",
            "detected_at": datetime.utcnow()
        }
    ]
    db.signals.insert_many(signals)
    print(f"✓ Seeded {len(signals)} signals")
    
    print("\n✅ Database seeding complete!")
    print(f"📊 Summary:")
    print(f"   - Projects: {db.research_projects.count_documents({})}")
    print(f"   - Patents: {db.patents.count_documents({})}")
    print(f"   - FTO Issues: {db.fto_issues.count_documents({})}")
    print(f"   - Tasks: {db.tasks.count_documents({})}")
    print(f"   - Signals: {db.signals.count_documents({})}")

if __name__ == "__main__":
    seed_database()
