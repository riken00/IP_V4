from fastapi import APIRouter, HTTPException, BackgroundTasks
from pydantic import BaseModel
from typing import Dict, Any, List, Optional
import time
import os
import asyncio
import json
import httpx
import uuid
from datetime import datetime, timezone, timedelta
from dotenv import load_dotenv
from pathlib import Path
from motor.motor_asyncio import AsyncIOMotorClient
import random
from service.get_patent_from_vectordb import TrakIntelCrawler as PatentCrawler
from service.get_publication_vectordb import TrakIntelCrawler as ScholarCrawler
from service.ip_intelligence_bot import genrate_intelligence_brief
from bson.objectid import ObjectId
import logging

logger = logging.getLogger(__name__)
load_dotenv(Path(__file__).parent.parent / '.env')

router = APIRouter(prefix="/api/agents", tags=["agents"])

# Get OpenAI API key
OPENAI_API_KEY = os.environ.get('OPENAI_API_KEY', '')
OPENAI_API_URL = "https://api.openai.com/v1/chat/completions"

# Load environment variables for crawlers
trakintel_token = os.environ.get('TRAKINTEL_ACCESS_TOKEN', '')
trakintel_email = os.environ.get('TRAKINTEL_EMAIL', '')

# MongoDB connection
_client = AsyncIOMotorClient(os.environ.get('MONGO_URL'))
_db = _client[os.environ.get('DB_NAME')]


class AgentRequest(BaseModel):
    project_id: str
    parameters: Dict[str, Any] = {}

class AgentResponse(BaseModel):
    action: str
    status: str
    confidence: float
    results_count: int
    execution_time_ms: int
    results: Dict[str, Any]

class ChatRequest(BaseModel):
    project_id: str
    message: str
    context: Optional[str] = None

class ChatResponse(BaseModel):
    response: str
    confidence: float


async def call_openai(system_prompt: str, user_prompt: str) -> str:
    """Call OpenAI API using httpx (async)."""
    if not OPENAI_API_KEY:
        raise ValueError("OPENAI_API_KEY is not set in environment variables.")

    headers = {
        "Authorization": f"Bearer {OPENAI_API_KEY}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": "gpt-4o",
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        "temperature": 0.7,
        "response_format": {"type": "json_object"},
    }

    async with httpx.AsyncClient(timeout=90.0) as client:
        response = await client.post(OPENAI_API_URL, headers=headers, json=payload)
        response.raise_for_status()
        data = response.json()
        
        choices = data.get("choices", [])
        if not choices:
            return ""
            
        content = choices[0].get("message", {}).get("content", "")
        return content or ""


async def call_openai_text(system_prompt: str, user_prompt: str) -> str:
    """Call OpenAI API for plain text response (no JSON mode)."""
    if not OPENAI_API_KEY:
        raise ValueError("OPENAI_API_KEY is not set in environment variables.")

    headers = {
        "Authorization": f"Bearer {OPENAI_API_KEY}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": "gpt-4o",
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        "temperature": 0.7,
    }

    async with httpx.AsyncClient(timeout=90.0) as client:
        response = await client.post(OPENAI_API_URL, headers=headers, json=payload)
        response.raise_for_status()
        data = response.json()
        return data["choices"][0]["message"]["content"]


# ─── IP/Research Agent Endpoints ────────────────────────────────────────────

@router.post("/research/generate-taxonomy", response_model=AgentResponse)
async def generate_taxonomy(request: AgentRequest):
    """Generate technology taxonomy using GPT-4o
    what is exact use of it ? is it for just adding the scope_keywords for the project  in the prject collection?
    """
    start_time = time.time()

    domain = request.parameters.get("domain", "Technology")
    keywords = request.parameters.get("keywords", [])

    system_prompt = """You are an expert IP research analyst specializing in technology taxonomy creation.
    You MUST respond with valid JSON only. No markdown, no explanation, just a JSON object."""

    user_prompt = f"""Generate a technology taxonomy for the domain: {domain}
    Keywords to consider: {', '.join(keywords) if keywords else 'general'}

    Respond with ONLY this JSON structure:
    {{
      "root": "main domain name",
      "branches": [
        {{
          "name": "branch name",
          "relevance_score": 0.9,
          "sub_branches": ["sub1", "sub2", "sub3"]
        }}
      ],
      "summary": "2-sentence summary of the taxonomy"
    }}"""

    try:
        raw = await call_openai(system_prompt, user_prompt)
        data = json.loads(raw)

        # Update project scope_keywords with taxonomy branches
        try:
            branch_keywords = [b["name"] for b in data.get("branches", [])]
            if branch_keywords:
                await _db["projects"].update_one(
                    {"project_id": request.project_id},
                    {"$addToSet": {"scope_keywords": {"$each": branch_keywords}}}
                )
        except Exception:
            pass

        return AgentResponse(
            action="generate_taxonomy",
            status="success",
            confidence=0.92,
            results_count=len(data.get("branches", [])),
            execution_time_ms=int((time.time() - start_time) * 1000),
            results={"taxonomy_response": data.get("summary", raw), "taxonomy": data, "domain": domain, "coverage": 85}
        )
    except Exception as e:
        return AgentResponse(
            action="generate_taxonomy",
            status="error",
            confidence=0,
            results_count=0,
            execution_time_ms=int((time.time() - start_time) * 1000),
            results={"error": str(e)}
        )





@router.post("/research/landscape-scan", response_model=AgentResponse)
async def landscape_scan(request: AgentRequest):
    """Run landscape scan using TrakIntel Crawler and enrich with MongoDB"""
    start_time = time.time()

    domain = request.parameters.get("domain", "")
    focus_areas = request.parameters.get("focus_areas", [])
    project_id = request.project_id
    query_text = domain
    if focus_areas:
        query_text += " " + " ".join(focus_areas)

    try:

        patent_crawler = PatentCrawler(OPENAI_API_KEY, trakintel_token, trakintel_email)
        scholar_crawler = ScholarCrawler(OPENAI_API_KEY, trakintel_token, trakintel_email)
        
        # --- PATENTS ---
        patent_filters = patent_crawler.extract_filters_from_query_for_patents(query_text)
        patent_raw = patent_crawler.query_trakintel_patents_api(query_text, patent_filters, limit=10)
        patent_data = json.loads(patent_raw)
        vector_patents = patent_data.get("response", [])
        
        # Extract ObjectId list and map distance
        patent_object_ids = []
        patent_vector_map = {}
        for vp in vector_patents:
            vid = vp.get("_id")
            if vid:
                try:
                    oid = ObjectId(vid)
                    patent_object_ids.append(oid)
                    patent_vector_map[oid] = vp
                except Exception:
                    pass

        patents_saved = []
        now = datetime.now(timezone.utc).isoformat()
        
        if patent_object_ids:
            # Query PATENTSSCRAPERDATA.Patents_Details
            patents_cursor = _client["PATENTSSCRAPERDATA"]["Patents_Details"].find({"_id": {"$in": patent_object_ids}})
            async for pdoc in patents_cursor:
                oid = pdoc["_id"]
                vp = patent_vector_map.get(oid, {})
                
                # Extract date from application_events
                app_events = pdoc.get("application_events", {})
                pub_date = ""
                if isinstance(app_events, dict):
                    for k in sorted(app_events.keys(), key=lambda x: int(x) if x.isdigit() else 999):
                        ev_date = app_events[k].get("date", "")
                        if ev_date:
                            pub_date = ev_date
                            break
                            
                # Extract tags from search_keyword
                search_kw = pdoc.get("search_keyword", {})
                tags = []
                if isinstance(search_kw, dict):
                    for v in search_kw.values():
                        if isinstance(v, str) and v.strip():
                            tags.append(v.strip().title())
                
                # Format Inventors
                inv_raw = pdoc.get("inventor", "")
                inventors = [i.strip() for i in inv_raw.split(",")] if inv_raw else []

                distance = vp.get("distance", 0.5)
                relevance = max(0.0, min(1.0, 1.0 - distance))

                formatted_patent = {
                    "patent_id": pdoc.get("patent_no", f"US{uuid.uuid4().hex[:7].upper()}"),
                    "title": pdoc.get("title", ""),
                    "assignee": pdoc.get("current_assignee", ""),
                    "inventors": inventors,
                    "publication_date": pub_date,
                    "jurisdictions": [pdoc.get("patent_country")] if pdoc.get("patent_country") else ["US"],
                    "abstract": pdoc.get("desciption", pdoc.get("description", "")),
                    "relevance_score": relevance,
                    "confidence": relevance,
                    "claims_count": 0,
                    "tags": tags,
                    "link": pdoc.get("url", ""),
                    "pdf_link": pdoc.get("pdf_link", ""),
                    "project_ids": [project_id],
                    "created_at": now,
                    "original_id": str(oid)
                }
                
                # Save to project DB patents
                await _db["patents"].update_one(
                    {"patent_id": formatted_patent["patent_id"]},
                    {"$set": formatted_patent},
                    upsert=True
                )
                patents_saved.append(formatted_patent)

        # --- PUBLICATIONS (SCHOLAR) ---
        scholar_filters = scholar_crawler.extract_filters_from_query_for_scholar(query_text)
        scholar_raw = scholar_crawler.query_trakintel_scholar_api(query_text, scholar_filters, limit=4)
        scholar_data = json.loads(scholar_raw)
        vector_scholars = scholar_data.get("response", [])
        
        scholar_object_ids = []
        scholar_vector_map = {}
        for vs in vector_scholars:
            vid = vs.get("_id")
            if vid:
                try:
                    oid = ObjectId(vid)
                    scholar_object_ids.append(oid)
                    scholar_vector_map[oid] = vs
                except Exception:
                    pass

        publications_saved = []
        if scholar_object_ids:
            # Query SCHOLARSCRAPERDATA.scholar_details
            scholar_cursor = _client["SCHOLARSCRAPERDATA"]["scholar_details"].find({"_id": {"$in": scholar_object_ids}})
            async for sdoc in scholar_cursor:
                oid = sdoc["_id"]
                vs = scholar_vector_map.get(oid, {})
                
                authors = []
                for k, v in sdoc.items():
                    if k.startswith("author_") and str(v) == "1":
                        authors.append(k.replace("author_", "").replace("_", " "))
                
                distance = vs.get("distance", 0.5)
                relevance = max(0.0, min(1.0, 1.0 - distance))
                
                # Get publish_year first, fallback to year
                pub_yr = sdoc.get("publish_year")
                if not pub_yr:
                    pub_yr = sdoc.get("year")
                    
                fmt_pub = {
                    "pub_id": f"pub_{uuid.uuid4().hex[:8]}", 
                    "title": sdoc.get("title", ""),
                    "authors": authors,
                    "journal": "",
                    "year": int(pub_yr) if str(pub_yr).isdigit() else None,
                    "doi": sdoc.get("url", ""),
                    "link": sdoc.get("url", ""),
                    "pdf_link": sdoc.get("pdf_link", ""),
                    "abstract": sdoc.get("description_text", sdoc.get("desciption", "")),
                    "relevance_score": relevance,
                    "project_ids": [project_id],
                    "created_at": now,
                    "original_id": str(oid)
                }
                
                await _db["publications"].update_one(
                    {"pub_id": fmt_pub["pub_id"]},
                    {"$set": fmt_pub},
                    upsert=True
                )
                publications_saved.append(fmt_pub)

        # Create a summary
        return AgentResponse(
            action="landscape_scan",
            status="success",
            confidence=0.90,
            results_count=len(patents_saved) + len(publications_saved),
            execution_time_ms=int((time.time() - start_time) * 1000),
            results={
                "analysis": f"Found {len(patents_saved)} patents and {len(publications_saved)} publications for domain '{domain}'.",
                "patents_saved": len(patents_saved),
                "publications_saved": len(publications_saved),
                "domain": domain
            }
        )

    except Exception as e:
        return AgentResponse(
            action="landscape_scan",
            status="error",
            confidence=0,
            results_count=0,
            execution_time_ms=int((time.time() - start_time) * 1000),
            results={"error": str(e)}
        )


async def run_novelty_search_generation(history_id: str, brief: dict):
    try:
        from service.ip_intelligence_bot import genrate_intelligence_brief
        ai_data = await genrate_intelligence_brief(brief)
        
        if not ai_data:
            await _db.novelty_history.update_one(
                {"history_id": history_id},
                {"$set": {"status": "failed", "saved": False}}
            )
            return

        now = datetime.now(timezone.utc).isoformat()
        
        rendered = ai_data.get("rendered_markdown") or ai_data.get("response", "") or ""
        parsed_data = {}
        try:
            cleaned = rendered.strip()
            if cleaned.startswith("```"):
                cleaned = cleaned.split("```")[1]
                if cleaned.startswith("json"):
                    cleaned = cleaned[4:]
            cleaned = cleaned.strip()
            parsed_data = json.loads(cleaned)
        except Exception:
            parsed_data = {"analysis": rendered}

        result_entry = {
            "novelty_score": parsed_data.get("novelty_score"),
            "analysis": parsed_data.get("analysis", rendered),
            "assessment": parsed_data.get("assessment", ""),
            "blocking_areas": parsed_data.get("blocking_areas", []),
            "search_terms": parsed_data.get("search_terms", []),
            "recommendations": parsed_data.get("recommendations", []),
            "saved": True,
            "created_at": now
        }

        await _db.novelty_history.update_one(
            {"history_id": history_id},
            {
                "$set": {"status": "complete"},
                "$push": {"results": result_entry}
            }
        )
        logger.info(f"Novelty search {history_id} completed successfully")

    except asyncio.TimeoutError:
        logger.error(f"Novelty search {history_id} timed out")
        await _db.novelty_history.update_one(
            {"history_id": history_id},
            {"$set": {"status": "failed", "saved": False}}
        )

    except Exception:
        logger.exception(f"Background novelty search failed for {history_id}")
        await _db.novelty_history.update_one(
            {"history_id": history_id},
            {"$set": {"status": "failed", "saved": False}}
        )

@router.post("/research/novelty-search", response_model=AgentResponse)
async def novelty_search(request: AgentRequest, background_tasks: BackgroundTasks):
    """Perform novelty/prior art search using background task"""
    start_time = time.time()

    claim_text = request.parameters.get("claim_text", "")
    invention_description = request.parameters.get("description", "")
    
    history_id = f"nh_{uuid.uuid4().hex[:8]}"
    now = datetime.now(timezone.utc).isoformat()
    project_id = request.project_id
    name_text = claim_text or invention_description
    name = f"Novelty Search {name_text[:40]}..." if len(name_text) > 40 else name_text

    initial_doc = {
        "history_id": history_id,
        "project_id": project_id,
        "name": request.parameters.get("name", name),
        "claim_text": name_text,
        "status": "draft",
        "results": [],
        "created_at": now,
        "updated_at": now
    }
    await _db["novelty_history"].insert_one(initial_doc)

    brief_data = {
        "type": "novelty_search",
        "history_id": history_id,
        "project_id": project_id,
        "claim_text": claim_text,
        "description": invention_description
    }
    
    background_tasks.add_task(run_novelty_search_generation, history_id, brief_data)

    return AgentResponse(
        action="novelty_search",
        status="queued",
        confidence=1.0,
        results_count=0,
        execution_time_ms=int((time.time() - start_time) * 1000),
        results={"history_id": history_id, "message": "Novelty search started in background"}
    )


@router.post("/research/claim-map", response_model=AgentResponse)
async def build_claim_map(request: AgentRequest):
    """Build claim-to-evidence map using GPT-4o — saves as Evidence Pack.
    adding data to the evidence_packs DB . but not clear what  is inpute and output . In the request passing the "evidence" """
    start_time = time.time()
    evidence = request.parameters.get("evidence", "")
    project_id = request.project_id
    
    system_prompt = "You are a patent claim analysis expert. You MUST respond with ONLY a valid JSON object."
    user_prompt = f"""Create a claim-to-evidence mapping evidence pack.
    Context: {evidence if evidence else 'General patent analysis'}

    The response must follow this exact JSON structure:
    {{
      "type": "FTO_Triage",
      "sections": ["Claim Breakdown", "Evidence Correlation", "Gap/Risk Analysis", "Coverage Score"],
      "version": "v1.0",
      "created_by": "AI Agent",
      "summary": "Executive summary of the claim mapping and evidence coverage.",
      "content": "Detailed mapping of technical evidence to claim elements and gap analysis."
    }}
    
    Respond only with raw JSON.
    """

    try:
        raw = await call_openai(system_prompt, user_prompt)
        # Strip markdown if any
        cleaned = raw.strip()
        if cleaned.startswith("```"):
            cleaned = cleaned.split("```")[1]
            if cleaned.startswith("json"):
                cleaned = cleaned[4:]
        cleaned = cleaned.strip()
        
        data = json.loads(cleaned)
        
        now = datetime.now(timezone.utc)
        created_at = now - timedelta(days=random.randint(0, 30))
        last_updated = now - timedelta(hours=random.randint(1, 48))

        pack = {
            "pack_id": f"pack_{uuid.uuid4().hex[:8]}",
            "project_ids": project_id,
            "type": data.get("type", "FTO_Triage"),
            "sections": data.get("sections", []),
            "version": data.get("version", "v1.0"),
            "created_by": data.get("created_by", "AI Agent"),
            "summary": data.get("summary", ""),
            "content": data.get("content", ""),
            "approvals": [],
            "last_updated": last_updated,
            "created_at": created_at,
        }
        
        await _db["evidence_packs"].insert_one(pack)
        
        # Serialize for response
        res_pack = pack.copy()
        res_pack.pop("_id", None)
        res_pack["last_updated"] = res_pack["last_updated"].isoformat()
        res_pack["created_at"] = res_pack["created_at"].isoformat()

        return AgentResponse(
            action="claim_map",
            status="success",
            confidence=0.94,
            results_count=1,
            execution_time_ms=int((time.time() - start_time) * 1000),
            results={"pack": res_pack}
        )
    except Exception as e:
        return AgentResponse(
            action="claim_map",
            status="error",
            confidence=0,
            results_count=0,
            execution_time_ms=int((time.time() - start_time) * 1000),
            results={"error": str(e)}
        )
    except Exception as e:
        return AgentResponse(
            action="claim_map",
            status="error",
            confidence=0,
            results_count=0,
            execution_time_ms=int((time.time() - start_time) * 1000),
            results={"error": str(e)}
        )







@router.post("/research/fto-analysis", response_model=AgentResponse)
async def fto_analysis(request: AgentRequest):
    """Perform FTO analysis — saves structured FTO issues to DB"""
    start_time = time.time()

    product_description = request.parameters.get("product", "")
    jurisdiction = request.parameters.get("jurisdiction", "US")
    project_id = request.project_id

    system_prompt = """You are an expert patent attorney. You MUST respond with valid JSON only.
    Note: outputs are for informational purposes only, not legal advice."""

    user_prompt = f"""Perform an FTO risk assessment for:
    Product/Technology: {product_description}
    Jurisdiction: {jurisdiction}

    Respond with ONLY this JSON and every data must be random bt i need json as the following exact formate
    :
    {{
    "fto_issues": [
        {{
        "title": "Risk area title",
        "risk_level": 4,
        "patent_refs": ["US1234567A", "US9876543B2"],
        "assignee": "Company Name",
        "rationale": "2-3 sentence explanation of why this is a risk",
        "jurisdiction": "{jurisdiction}",
        "mitigation_options": ["Option 1: Design around", "Option 2: License", "Option 3: Challenge validity"],
        "status": "open",
        "owner": "AI Agent"
        }}
    ],
    "overall_risk": "medium",
    "summary": "Executive summary of FTO analysis",
    "disclaimer": "Preliminary analysis for informational purposes only."
    }}

    risk_level must be an integer: 5=critical, 4=high, 3=medium-high, 2=medium, 1=low.
    Include 3-5 realistic FTO risk items."""

    try:
        raw = await call_openai(system_prompt, user_prompt)
        data = json.loads(raw)
        now = datetime.now(timezone.utc).isoformat()

        issues_saved = []
        for issue in data.get("fto_issues", []):
            issue["project_id"] = project_id
            issue["issue_id"] = f"fto_{uuid.uuid4().hex[:8]}"
            issue["created_at"] = now
            issue.setdefault("status", "open")
            issue.setdefault("owner", "AI Agent")
            doc = {k: v for k, v in issue.items()}  # clean copy
            await _db["fto_issues"].insert_one(doc)
            doc.pop("_id", None)
            issues_saved.append(doc)

        return AgentResponse(
            action="fto_analysis",
            status="success",
            confidence=0.85,
            results_count=len(issues_saved),
            execution_time_ms=int((time.time() - start_time) * 1000),
            results={
                "analysis": data.get("summary", ""),
                "fto_analysis": data.get("summary", ""),
                "issues_saved": len(issues_saved),
                "jurisdiction": jurisdiction,
                "disclaimer": data.get("disclaimer", "")
            }
        )
    except Exception as e:
        return AgentResponse(
            action="fto_analysis",
            status="error",
            confidence=0,
            results_count=0,
            execution_time_ms=int((time.time() - start_time) * 1000),
            results={"error": str(e)}
        )


@router.post("/research/prior-art-pack", response_model=AgentResponse)
async def draft_prior_art_pack(request: AgentRequest):
    """Draft prior-art pack — saves evidence pack to DB"""
    start_time = time.time()

    invention = request.parameters.get("invention", "")
    project_id = request.project_id

    system_prompt = "You are an expert patent researcher. You MUST respond with ONLY a valid JSON object."
    user_prompt = f"""Create a detailed prior art evidence pack for: {invention}

    The response must follow this exact JSON structure:
    {{
      "type": "Prior_Art",
      "sections": ["Executive Summary", "Technical Background", "Prior Art References", "Gap Analysis", "Recommendations"],
      "version": "v1.0",
      "created_by": "AI Agent",
      "summary": "3-sentence technical summary of the novelty and prior art landscape",
      "prior_art_pack": "The full detailed technical analysis content as a single markdown string."
    }}
    
    Respond only with raw JSON.
    """

    try:
        raw = await call_openai(system_prompt, user_prompt)
        if not raw:
            return AgentResponse(
                action="prior_art_pack",
                status="error",
                confidence=0,
                results_count=0,
                execution_time_ms=int((time.time() - start_time) * 1000),
                results={"error": "AI returned empty response"}
            )
            
        # Strip markdown if any
        cleaned = raw.strip()
        if cleaned.startswith("```"):
            cleaned = cleaned.split("```")[1]
            if cleaned.startswith("json"):
                cleaned = cleaned[4:]
        cleaned = cleaned.strip()
        
        data = json.loads(cleaned)
        now = datetime.now(timezone.utc)

        pack = {
            "pack_id": f"pack_{uuid.uuid4().hex[:8]}",
            "project_ids": project_id,
            "type": data.get("type", "Prior_Art"),
            "sections": data.get("sections", []),
            "version": data.get("version", "v1.0"),
            "created_by": data.get("created_by", "AI Agent"),
            "summary": data.get("summary", ""),
            "content": data.get("prior_art_pack", ""),
            "approvals": [],
            "last_updated": now,
            "created_at": now,
        }
        await _db["evidence_packs"].insert_one(pack)

        # Remove _id and serialize for response
        pack.pop("_id", None)
        res_pack = pack.copy()
        res_pack["last_updated"] = res_pack["last_updated"].isoformat()
        res_pack["created_at"] = res_pack["created_at"].isoformat()

        return AgentResponse(
            action="prior_art_pack",
            status="success",
            confidence=0.92,
            results_count=1,
            execution_time_ms=int((time.time() - start_time) * 1000),
            results={"pack": res_pack}
        )
    except Exception as e:
        logger.exception(f"Error in draft_prior_art_pack: {e}")
        return AgentResponse(
            action="prior_art_pack",
            status="error",
            confidence=0,
            results_count=0,
            execution_time_ms=int((time.time() - start_time) * 1000),
            results={"error": str(e)}
        )


async def run_evidence_brief_generation(brief_id: str, brief_input: dict):
    try:
        from service.ip_intelligence_bot import genrate_intelligence_brief
        ai_data = await genrate_intelligence_brief(brief_input)
        
        if not ai_data:
            await _db.evidence_briefs.update_one(
                {"brief_id": brief_id},
                {"$set": {"status": "failed"}}
            )
            return

        rendered = ai_data.get("rendered_markdown") or ai_data.get("response", "") or ""
        parsed_data = {}
        try:
            cleaned = rendered.strip()
            if cleaned.startswith("```"):
                cleaned = cleaned.split("```")[1]
                if cleaned.startswith("json"):
                    cleaned = cleaned[4:]
            cleaned = cleaned.strip()
            parsed_data = json.loads(cleaned)
        except Exception:
            parsed_data = {"executive_snapshot": rendered, "strategic_signals": [], "conclusion": ""}

        await _db.evidence_briefs.update_one(
            {"brief_id": brief_id},
            {
                "$set": {
                    "status": "complete",
                    "result": parsed_data,
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }
            }
        )
        logger.info(f"Evidence brief {brief_id} completed")

    except Exception:
        logger.exception(f"Background evidence brief failed for {brief_id}")
        await _db.evidence_briefs.update_one(
            {"brief_id": brief_id},
            {"$set": {"status": "failed"}}
        )

@router.post("/research/generate-evidence-brief", response_model=AgentResponse)
async def generate_evidence_brief(request: AgentRequest, background_tasks: BackgroundTasks):
    """Generate high-level evidence brief using GPT-4o"""
    start_time = time.time()
    project_id = request.project_id
    
    # Fetch project details for context
    project = await _db.research_projects.find_one({"project_id": project_id})
    if not project:
        return AgentResponse(
            action="generate_evidence_brief",
            status="error",
            confidence=0,
            results_count=0,
            execution_time_ms=int((time.time() - start_time) * 1000),
            results={"error": "Project not found"}
        )

    brief_id = f"brief_{uuid.uuid4().hex[:8]}"
    now = datetime.now(timezone.utc).isoformat()
    
    initial_doc = {
        "brief_id": brief_id,
        "project_id": project_id,
        "title": f"Brief: {project.get('name', 'Project')} - {datetime.now().strftime('%b %d')}",
        "status": "processing",
        "result": None,
        "created_at": now,
        "updated_at": now
    }
    await _db["evidence_briefs"].insert_one(initial_doc)

    brief_input = {
        "type": "evidence_pack",
        "project_id": project_id,
        "project_name": project.get("name"),
        "domain": project.get("domain"),
        "objectives": project.get("objectives"),
        "keywords": project.get("scope_keywords", [])
    }
    
    background_tasks.add_task(run_evidence_brief_generation, brief_id, brief_input)

    return AgentResponse(
        action="generate_evidence_brief",
        status="success",
        confidence=1.0,
        results_count=1,
        execution_time_ms=int((time.time() - start_time) * 1000),
        results={"brief_id": brief_id, "status": "processing"}
    )

@router.get("/evidence/briefs/{project_id}")
async def get_briefs(project_id: str):
    """Get all briefings for a project"""
    briefs = await _db["evidence_briefs"].find({"project_id": project_id}).sort("created_at", -1).to_list(100)
    for b in briefs:
        b["id"] = str(b.pop("_id"))
    return briefs

@router.get("/evidence/brief/{brief_id}")
async def get_brief_details(brief_id: str):
    """Get specific briefing details"""
    brief = await _db["evidence_briefs"].find_one({"brief_id": brief_id})
    if brief:
        brief["id"] = str(brief.pop("_id"))
        return brief
    raise HTTPException(status_code=404, detail="Brief not found")

# ─── Mr. Z Strategy Agent Endpoints ─────────────────────────────────────────

@router.post("/strategy/landscape-implications", response_model=AgentResponse)
async def landscape_implications(request: AgentRequest):
    """Analyze strategic implications — saves gate decisions to DB"""
    start_time = time.time()

    landscape_data = request.parameters.get("landscape", "")
    project_id = request.project_id

    system_prompt = "You are a strategic IP advisor. Respond with valid JSON only."
    user_prompt = f"""Analyze the strategic implications of this landscape: {landscape_data}

    Respond with ONLY this JSON:
    {{
      "gate_decisions": [
        {{
          "gate": "LandscapeComplete",
          "decision": "approved",
          "rationale": "2-sentence rationale for this gate decision",
          "approvers": ["AI Strategy Agent", "Automated Review"],
          "date": "2026-03-04",
          "conditions": []
        }}
      ],
      "insights": ["insight1", "insight2", "insight3"],
      "strategic_analysis": "Full strategic analysis narrative"
    }}
    Include 2-3 gate decisions (LandscapeComplete, NoveltyReview, FTOClearance)."""

    try:
        raw = await call_openai(system_prompt, user_prompt)
        data = json.loads(raw)
        now = datetime.now(timezone.utc).isoformat()

        decisions_saved = []
        for dec in data.get("gate_decisions", []):
            dec["decision_id"] = f"dec_{uuid.uuid4().hex[:8]}"
            dec["project_id"] = project_id
            dec["created_at"] = now
            await _db["gate_decisions"].insert_one({**dec})
            decisions_saved.append(dec)

        return AgentResponse(
            action="landscape_implications",
            status="success",
            confidence=0.86,
            results_count=len(decisions_saved),
            execution_time_ms=int((time.time() - start_time) * 1000),
            results={
                "strategic_analysis": data.get("strategic_analysis", ""),
                "analysis": data.get("strategic_analysis", ""),
                "decisions_saved": len(decisions_saved),
                "insights": data.get("insights", [])
            }
        )
    except Exception as e:
        return AgentResponse(
            action="landscape_implications",
            status="error",
            confidence=0,
            results_count=0,
            execution_time_ms=int((time.time() - start_time) * 1000),
            results={"error": str(e)}
        )


@router.post("/strategy/executive-brief", response_model=AgentResponse)
async def executive_brief(request: AgentRequest):
    """Draft executive brief using GPT-4o"""
    start_time = time.time()

    topic = request.parameters.get("topic", "")
    audience = request.parameters.get("audience", "C-suite")

    system_prompt = "You are an expert at creating executive briefs. Respond with valid JSON only."
    user_prompt = f"""Create an executive brief on: {topic}
    Target audience: {audience}

    Respond with ONLY this JSON:
    {{
      "executive_summary": "2-3 sentence summary",
      "key_findings": ["finding1", "finding2", "finding3"],
      "strategic_implications": ["implication1", "implication2"],
      "recommended_actions": ["action1", "action2"],
      "brief": "Full executive brief text"
    }}"""

    try:
        raw = await call_openai(system_prompt, user_prompt)
        data = json.loads(raw)
        return AgentResponse(
            action="executive_brief",
            status="success",
            confidence=0.90,
            results_count=1,
            execution_time_ms=int((time.time() - start_time) * 1000),
            results={"brief": data.get("brief", raw), "data": data}
        )
    except Exception as e:
        return AgentResponse(
            action="executive_brief",
            status="error",
            confidence=0,
            results_count=0,
            execution_time_ms=int((time.time() - start_time) * 1000),
            results={"error": str(e)}
        )


@router.post("/strategy/build-buy-partner", response_model=AgentResponse)
async def build_buy_partner(request: AgentRequest):
    """Recommend build/buy/partner options using GPT-4o"""
    start_time = time.time()

    technology = request.parameters.get("technology", "")
    constraints = request.parameters.get("constraints", {})

    system_prompt = "You are a strategic technology advisor. Respond with valid JSON only."
    user_prompt = f"""Analyze build/buy/partner options for: {technology}
    Constraints: {constraints}

    Respond with ONLY this JSON:
    {{
      "build": {{"pros": ["p1"], "cons": ["c1"], "ip_considerations": "...", "timeline": "12-18 months", "risk": "high"}},
      "buy": {{"pros": ["p1"], "cons": ["c1"], "ip_considerations": "...", "timeline": "3-6 months", "risk": "medium"}},
      "partner": {{"pros": ["p1"], "cons": ["c1"], "ip_considerations": "...", "timeline": "6-9 months", "risk": "low"}},
      "recommendation": "partner",
      "analysis": "Full analysis text"
    }}"""

    try:
        raw = await call_openai(system_prompt, user_prompt)
        data = json.loads(raw)
        return AgentResponse(
            action="build_buy_partner",
            status="success",
            confidence=0.84,
            results_count=3,
            execution_time_ms=int((time.time() - start_time) * 1000),
            results={"analysis": data.get("analysis", raw), "data": data}
        )
    except Exception as e:
        return AgentResponse(
            action="build_buy_partner",
            status="error",
            confidence=0,
            results_count=0,
            execution_time_ms=int((time.time() - start_time) * 1000),
            results={"error": str(e)}
        )


# ─── Signal Radar Endpoints ──────────────────────────────────────────────────

@router.post("/radar/analyze-signal", response_model=AgentResponse)
async def analyze_signal(request: AgentRequest):
    """Analyze a signal/alert using GPT-4o"""
    start_time = time.time()

    signal_data = request.parameters.get("signal", {})

    system_prompt = "You are an IP intelligence analyst. Respond with valid JSON only."
    user_prompt = f"""Analyze this competitive signal: {signal_data}

    Respond with ONLY this JSON:
    {{
      "significance": "High",
      "impact_score": 0.8,
      "impact_summary": "2-sentence impact description",
      "recommended_actions": ["action1", "action2"],
      "timeline": "Immediate",
      "analysis": "Full analysis text"
    }}"""

    try:
        raw = await call_openai(system_prompt, user_prompt)
        data = json.loads(raw)
        return AgentResponse(
            action="analyze_signal",
            status="success",
            confidence=0.88,
            results_count=1,
            execution_time_ms=int((time.time() - start_time) * 1000),
            results={"analysis": data.get("analysis", raw), "data": data}
        )
    except Exception as e:
        return AgentResponse(
            action="analyze_signal",
            status="error",
            confidence=0,
            results_count=0,
            execution_time_ms=int((time.time() - start_time) * 1000),
            results={"error": str(e)}
        )


@router.get("/radar/refresh-signals")
async def refresh_signals():
    """Refresh signal feed"""
    return {
        "status": "success",
        "new_signals": 0,
        "signals": []
    }


# ─── Scouting Agent Endpoints ────────────────────────────────────────────────

@router.post("/scouting/find-partners", response_model=AgentResponse)
async def find_partners(request: AgentRequest):
    """Find potential partners — saves entity records to DB"""
    start_time = time.time()

    technology = request.parameters.get("technology", "")
    project_id = request.project_id

    system_prompt = "You are a technology scouting expert. Respond with valid JSON only."
    user_prompt = f"""Identify potential partners for: {technology}

    Respond with ONLY this JSON:
    {{
      "entities": [
        {{
          "name": "Organization Name",
          "type": "company",
          "hq": "City, Country",
          "portfolio_size": 45,
          "top_domains": ["domain1", "domain2"],
          "key_people": ["Name, Title"],
          "website": "https://example.com",
          "partnership_rationale": "Why this organization is a good fit"
        }}
      ],
      "scouting_guide": "Full scouting guide and partnership strategy text"
    }}
    Include 4–6 entities mixing companies, universities, and research labs. Type must be: company, university, or individual."""

    try:
        raw = await call_openai(system_prompt, user_prompt)
        data = json.loads(raw)
        now = datetime.now(timezone.utc).isoformat()

        entities_saved = []
        for ent in data.get("entities", []):
            ent["entity_id"] = f"ent_{uuid.uuid4().hex[:8]}"
            ent["project_id"] = project_id
            ent["created_at"] = now
            ent.setdefault("type", "company")
            await _db["entities"].update_one(
                {"name": ent["name"], "project_id": project_id},
                {"$set": ent},
                upsert=True
            )
            entities_saved.append(ent)

        return AgentResponse(
            action="find_partners",
            status="success",
            confidence=0.87,
            results_count=len(entities_saved),
            execution_time_ms=int((time.time() - start_time) * 1000),
            results={
                "scouting_guide": data.get("scouting_guide", ""),
                "entities_saved": len(entities_saved),
                "entities": entities_saved
            }
        )
    except Exception as e:
        return AgentResponse(
            action="find_partners",
            status="error",
            confidence=0,
            results_count=0,
            execution_time_ms=int((time.time() - start_time) * 1000),
            results={"error": str(e)}
        )


# ─── Standards Scan (new) ────────────────────────────────────────────────────

@router.post("/research/standards-scan", response_model=AgentResponse)
async def standards_scan(request: AgentRequest):
    """Scan relevant standards — saves standards records to DB"""
    start_time = time.time()

    domain = request.parameters.get("domain", "")
    project_id = request.project_id

    system_prompt = "You are a standards expert. Respond with valid JSON only."
    user_prompt = f"""Identify relevant technical standards for: {domain}

    Respond with ONLY this JSON:
    {{
      "standards": [
        {{
          "std_id": "ISO 1234",
          "title": "Standard Title",
          "body": "ISO",
          "version": "2023",
          "date": "2023-01-01",
          "scope": "2-sentence description of scope",
          "relevance_score": 0.85,
          "confidence": 0.90,
          "link": "https://www.iso.org/standard/1234.html",
          "status": "active"
        }}
      ],
      "summary": "Brief overview of relevant standards landscape"
    }}
    Include 4–6 relevant standards from bodies like ISO, IEEE, ETSI, IETF, or domain-specific bodies."""

    try:
        raw = await call_openai(system_prompt, user_prompt)
        data = json.loads(raw)
        now = datetime.now(timezone.utc).isoformat()

        standards_saved = []
        for std in data.get("standards", []):
            std["project_id"] = project_id
            std["created_at"] = now
            await _db["standards"].update_one(
                {"std_id": std["std_id"], "project_id": project_id},
                {"$set": std},
                upsert=True
            )
            standards_saved.append(std)

        return AgentResponse(
            action="standards_scan",
            status="success",
            confidence=0.88,
            results_count=len(standards_saved),
            execution_time_ms=int((time.time() - start_time) * 1000),
            results={
                "analysis": data.get("summary", ""),
                "standards_saved": len(standards_saved)
            }
        )
    except Exception as e:
        return AgentResponse(
            action="standards_scan",
            status="error",
            confidence=0,
            results_count=0,
            execution_time_ms=int((time.time() - start_time) * 1000),
            results={"error": str(e)}
        )


# ─── General Chat ────────────────────────────────────────────────────────────

@router.post("/chat", response_model=ChatResponse)
async def agent_chat(request: ChatRequest):
    """General chat endpoint for agent interactions"""

    system_prompt = """You are TrakIntel's AI assistant specializing in IP research,
    patent analysis, and technology strategy. Provide helpful, accurate responses about
    patents, prior art, FTO analysis, and technology landscapes. Always note when formal
    legal advice should be sought."""

    context_prefix = f"Context: {request.context}\n\n" if request.context else ""
    user_prompt = f"{context_prefix}User question: {request.message}"

    try:
        response = await call_openai_text(system_prompt, user_prompt)
        return ChatResponse(response=response, confidence=0.9)
    except Exception as e:
        return ChatResponse(
            response=f"I apologize, but I encountered an error: {str(e)}. Please try again.",
            confidence=0
        )





# @router.post("/research/rank-patents", response_model=AgentResponse)
# async def rank_patents(request: AgentRequest):
#     """
#     Generate realistic-looking ranked patent data using GPT-4o.
#     Returns a DB-ready list for frontend display and client demos.
#     Coclusion :-
#     there is no need of this function  beacuse it is not using any real data from the database.
#     """
#     start_time = time.time()

#     criteria: str = request.parameters.get("criteria", "relevance")
#     query: str = request.parameters.get("domain", "")
#     num_results: int = min(int(request.parameters.get("num_results", 10)), 20)  # cap at 20
#     project_id :str = request.project_id

#     if not query or not project_id:
#         return AgentResponse(
#             action="rank_patents",
#             status="error",
#             confidence=0,
#             results_count=0,
#             execution_time_ms=int((time.time() - start_time) * 1000),
#             results={"error": "Missing required parameter: 'query'. Example: 'neural network training optimization'"} if not not query else {"error": "Missing required parameter: 'project_id'."}
#         )
    
#     system_prompt = (
#         "You are an expert patent analyst with deep knowledge of USPTO, EPO, and WIPO patent databases. "
#         "You generate highly realistic, technically accurate patent data for demonstration purposes. "
#         "You MUST respond with ONLY a valid JSON array. "
#         "No markdown, no code fences, no explanation. Raw JSON array only."
#     )

#     user_prompt = f"""
# Generate {num_results} realistic patent records related to: "{query}"
# Ranking criteria: "{criteria}"

# Rules:
# - give me random number of data vetween 2 to 5
# - Patent IDs must look real: US + 10 digits + B2 (e.g. US10234567B2), or EP/WO/CN variants
# - Dates must be realistic and consistent (priority_date < publication_date, both between 2015-2024)
# - Assignees must be real-sounding companies (mix of big tech, universities, startups)
# - Inventors must be realistic full names (2-4 per patent)
# - Abstracts must be technically accurate and specific to the query domain (2-3 sentences)
# - claims_summary must sound like real patent claim language
# - relevance_score: float 0.0-1.0, sorted descending (most relevant first)
# - citations_forward: realistic numbers (0-150)
# - citations_backward: realistic numbers (5-40)
# - confidence: float 0.0-1.0
# - novelty_flag: true for patents with relevance_score > 0.75
# - legal_status: one of ["Active", "Pending", "Expired", "Abandoned"]
# - jurisdictions: 1-3 items from ["US", "EP", "WO", "CN", "JP", "KR", "DE"]
# - ipc: 1-3 realistic IPC classification codes relevant to the domain
# - link: https://patents.google.com/patent/<patent_id>
# - evidence_links: 0-2 realistic arxiv or scholar URLs (can be empty)
# - list of project_id must be empty

# Return ONLY this JSON array, sorted by relevance_score descending:
# [
#   {{
#     "patent_id": "US10234567B2",
#     "title": "...",
#     "assignee": "...",
#     "inventors": ["...", "..."],
#     "priority_date": "YYYY-MM-DD",
#     "publication_date": "YYYY-MM-DD",
#     "jurisdictions": ["US"],
#     "ipc": ["G06N3/08"],
#     "abstract": "...",
#     "claims_summary": "...",
#     "citations_forward": 0,
#     "citations_backward": 0,
#     "family_id": "...",
#     "legal_status": "Active",
#     "link": "https://patents.google.com/patent/US10234567B2",
#     "relevance_score": 0.95,
#     "novelty_flag": true,
#     "evidence_links": [],
#     "confidence": 0.91,
#     "rank": 1,
#     "ranking_reason": "...",
#     "project_id : []
#   }}
# ]
# """

#     try:
#         raw = await call_openai(system_prompt, user_prompt)

#         # Defensively strip markdown fences — GPT ignores instructions sometimes
#         cleaned = raw.strip()
#         if cleaned.startswith("```"):
#             cleaned = cleaned.split("```")[1]
#             if cleaned.startswith("json"):
#                 cleaned = cleaned[4:]
#         cleaned = cleaned.strip()

#         data = json.loads(cleaned)

#         # Ensure it's always a list
#         if isinstance(data, dict):
#             data = [data]
#         if not isinstance(data, list):
#             raise ValueError(f"Expected list, got {type(data)}")

#         # Ensure rank field exists on every item
#         print(data,'1111111111111111111111111111111', len(data))
#         for i, patent in enumerate(data):
#             if "rank" not in patent:
#                 patent["rank"] = i + 1
#         for ent in data :
#             ent["project_ids"] = [project_id]
#         await _db["patents"].insert_many(data ,ordered=False)
#         data = [{k: v for k, v in ent.items() if k != "_id"} for ent in data]

#         for ent in data:
#             ent.pop("_id", None)
#         print(data,'------------------', len(data))
#         return AgentResponse(
#             action="rank_patents",
#             status="success",
#             confidence=0.92,
#             results_count=len(data),
#             execution_time_ms=int((time.time() - start_time) * 1000),
#             results={
#                 "patents": data,
#                 "query": query,
#                 "criteria": criteria,
#             }
#         )

#     except json.JSONDecodeError as e:
#         return AgentResponse(
#             action="rank_patents",
#             status="error",
#             confidence=0,
#             results_count=0,
#             execution_time_ms=int((time.time() - start_time) * 1000),
#             results={"error": f"JSON parse failed: {str(e)}", "raw": raw[:500]}
#         )
#     except Exception as e:
#         return AgentResponse(
#             action="rank_patents",
#             status="error",
#             confidence=0,
#             results_count=0,
#             execution_time_ms=int((time.time() - start_time) * 1000),
#             results={"error": str(e)}
#         )







### code block updated for the  landscap scan
# @router.post("/research/landscape-scan", response_model=AgentResponse)
# async def landscape_scan(request: AgentRequest):
#     """Run landscape scan — returns structured patent+publication records saved to DB"""


#     def _unwrap_gpt_response(data: dict) -> dict:
#         """GPT sometimes nests the response. Unwrap until we get the expected shape."""
        
#         MAX_DEPTH = 3
#         for _ in range(MAX_DEPTH):
#             if "patents" in data and isinstance(data["patents"], list):
#                 # Check if patents list contains actual patent dicts or another wrapper
#                 if data["patents"] and "patents" in data["patents"][0]:
#                     # One more layer deep — unwrap
#                     data = data["patents"][0]
#                     continue
#                 # Looks correct
#                 return data
            
#             # patents key missing — maybe entire response is nested under a single key
#             if len(data) == 1:
#                 data = list(data.values())[0]
#                 continue
            
#             break  # Can't unwrap further, return whatever we have
        
#         return data

        
#     start_time = time.time()

#     domain = request.parameters.get("domain", "")
#     focus_areas = request.parameters.get("focus_areas", [])
#     project_id = request.project_id

#     system_prompt = """You are an expert patent landscape analyst.
#     You MUST respond with valid JSON only. No markdown, no code blocks, no explanation."""

#     user_prompt = f"""Perform a landscape analysis for: {domain}
#     Focus areas: {', '.join(focus_areas) if focus_areas else 'general overview'}

#     Respond with ONLY this JSON:
#     {{
#       "patents": [
#         {{
#           "patent_id": "US1234567A",
#           "title": "...",
#           "assignee": "Company Name",
#           "inventors": ["Name1", "Name2"],
#           "publication_date": "2023-06-15",
#           "jurisdictions": ["US", "EP"],
#           "abstract": "2–3 sentence technical abstract",
#           "relevance_score": 0.9,
#           "confidence": 0.85,
#           "claims_count": 12,
#           "tags": ["keyword1", "keyword2"]
#         }}
#       ],
#       "publications": [
#         {{
#           "title": "...",
#           "authors": ["Name1", "Name2"],
#           "journal": "Journal Name",
#           "year": 2024,
#           "doi": "10.xxxx/xxxx",
#           "abstract": "2-sentence abstract",
#           "relevance_score": 0.8
#         }}
#       ],
#       "summary": "Concise 3-4 sentence landscape overview"
#     }}
#     Include 6–8 patents and 3–4 publications relevant to the domain. Use realistic but invented patent IDs."""

#     try:
#         raw = await call_openai(system_prompt, user_prompt)
#         data = json.loads(raw)
#         data = _unwrap_gpt_response(data)
#         patents_saved = []
#         publications_saved = []
#         now = datetime.now(timezone.utc).isoformat()

#         # Save patents to DB
#         for p in data.get("patents", []):
#             p["project_ids"] = [project_id]
#             p["created_at"] = now
#             p.setdefault("patent_id", f"US{uuid.uuid4().hex[:7].upper()}")
#             # Avoid duplicates by patent_id
#             await _db["patents"].update_one(
#                 {"patent_id": p["patent_id"]},
#                 {"$set": p},
#                 upsert=True
#             )
#             patents_saved.append(p)

#         # Save publications to DB
#         for pub in data.get("publications", []):
#             pub["project_ids"] = [project_id]
#             pub["created_at"] = now
#             pub.setdefault("pub_id", f"pub_{uuid.uuid4().hex[:8]}")
#             await _db["publications"].update_one(
#                 {"pub_id": pub["pub_id"]},
#                 {"$set": pub},
#                 upsert=True
#             )
#             publications_saved.append(pub)

#         return AgentResponse(
#             action="landscape_scan",
#             status="success",
#             confidence=0.90,
#             results_count=len(patents_saved),
#             execution_time_ms=int((time.time() - start_time) * 1000),
#             results={
#                 "analysis": data.get("summary", ""),
#                 "patents_saved": len(patents_saved),
#                 "publications_saved": len(publications_saved),
#                 "domain": domain
#             }
#         )
#     except Exception as e:
#         return AgentResponse(
#             action="landscape_scan",
#             status="error",
#             confidence=0,
#             results_count=0,
#             execution_time_ms=int((time.time() - start_time) * 1000),
#             results={"error": str(e)}
#         )





# Novely upadte to IP_intelligence bot 

# @router.post("/research/novelty-search", response_model=AgentResponse)
# async def novelty_search(request: AgentRequest):
#     """Perform novelty/prior art search using GPT-4o
#     this is performing the analysis on the provided claim_text and description of the patent . No stroring operation on the DB"""
#     start_time = time.time()

#     claim_text = request.parameters.get("claim_text", "")
#     invention_description = request.parameters.get("description", "")

#     system_prompt = """You are an expert patent examiner. You MUST respond with valid JSON only."""

#     user_prompt = f"""Analyze this invention for novelty:

#     Claim/Description: {claim_text or invention_description}

#     Respond with ONLY this JSON:
#     {{
#       "novelty_score": 7,
#       "assessment": "2-sentence novelty assessment",
#       "blocking_areas": ["area1", "area2"],
#       "search_terms": ["term1", "term2", "term3"],
#       "recommendations": ["rec1", "rec2"],
#       "analysis": "Full detailed analysis text"
#     }}"""

#     try:
#         raw = await call_openai(system_prompt, user_prompt)
#         data = json.loads(raw)
#         return AgentResponse(
#             action="novelty_search",
#             status="success",
#             confidence=0.88,
#             results_count=1,
#             execution_time_ms=int((time.time() - start_time) * 1000),
#             results={"analysis": data.get("analysis", raw), "novelty_score": data.get("novelty_score"), "data": data}
#         )
#     except Exception as e:
#         return AgentResponse(
#             action="novelty_search",
#             status="error",
#             confidence=0,
#             results_count=0,
#             execution_time_ms=int((time.time() - start_time) * 1000),
#             results={"error": str(e)}
#         )

