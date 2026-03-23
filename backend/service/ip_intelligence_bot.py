import asyncio
import requests
import json
from datetime import datetime
import logging

logger = logging.getLogger(__name__)

url = "https://wowapi.trakintel.ai:5005/ipresearch_agent"


def _sync_call_ai(payload: str, timeout: int = 900, retries: int = 3) -> dict | None:
    """Synchronous HTTP call to AI service — runs in a thread pool."""
    headers = {'Content-Type': 'application/json'}

    for attempt in range(1, retries + 1):
        try:
            logger.info(f"AI service attempt {attempt}/{retries}")

            response = requests.post(
                url,
                headers=headers,
                data=payload,
                timeout=900,  # 15 mins — matches actual AI processing time
                verify=False
            )
            response.raise_for_status()
            data = response.json()

            logger.info(f"AI service response keys: {list(data.keys()) if isinstance(data, dict) else type(data)}")
            return data

        except requests.exceptions.Timeout:
            logger.error(f"AI service timed out on attempt {attempt}")
            if attempt == retries:
                return None

        except requests.exceptions.SSLError as e:
            logger.error(f"AI service SSL error: {e}")
            return None  # No point retrying SSL errors

        except Exception as e:
            logger.error(f"AI service call failed on attempt {attempt}: {e}")
            if attempt == retries:
                return None

    return None


async def genrate_intelligence_brief(doc: dict):
    """Construct prompt and call AI service (non-blocking via thread pool)."""
    doc_type = doc.get("type", "brief")
    
    if doc_type == "novelty_search":
        claim_text = doc.get("claim_text", "")
        description = doc.get("description", "")
        date_range = doc.get("date_range", "Any time")
        jurisdictions = doc.get("jurisdictions", "All")
        sources = doc.get("sources", "Patents, Publications")

        query = f"""Analyze this invention for novelty based on:
            Claim/Description: {claim_text or description}

            Search Parameters to consider:
            - Date Range: {date_range}
            - Jurisdictions: {jurisdictions}
            - Sources: {sources}

            Your response must be a valid JSON with exactly these fields:
            {{
            "novelty_score": 7,
            "assessment": "2-sentence novelty assessment",
            "blocking_areas": ["area1", "area2"],
            "search_terms": ["term1", "term2", "term3"],
            "recommendations": ["rec1", "rec2"],
            "analysis": "Full detailed analysis text"
            }}"""
        payload = json.dumps({
            "query": query,
            "session_id": f"novelty_{doc.get('history_id', 'unknown')}@{datetime.now().timestamp()}",
            "user_email": "admin@trakintel.ai"
        })
        logger.info(f"Calling AI service for novelty search '{doc.get('history_id')}'")
    elif doc_type == "evidence_pack":
        project_name = doc.get("project_name", "this project")
        domain = doc.get("domain", "Technology")
        objectives = doc.get("objectives", "")
        keywords = ", ".join(doc.get("keywords", []))
        
        query = f"""Generate a comprehensive IP Evidence Pack Briefing for: {project_name}.
            Domain: {domain}
            Objectives: {objectives}
            Keywords: {keywords}

            Structure your response as a valid JSON with:
            1. "executive_snapshot": A high-level strategic summary (3-4 sentences).
            2. "strategic_signals": A list of 3-4 key developments/signals. For each signal include:
            - "title": Clear headline
            - "evidence": Specific technical or market evidence
            - "impact": Strategic impact on the project
            3. "conclusion": Final summary recommendation.
            """
        payload = json.dumps({
            "query": query,
            "session_id": f"evidence_{doc.get('project_id', 'unknown')}@{datetime.now().timestamp()}",
            "user_email": "admin@trakintel.ai"
        })
        logger.info(f"Calling AI service for evidence pack '{project_name}'")
    else:

        # Build prompt
        sectors = ", ".join(doc.get("sectors_included", [])) or "All Sectors"

        days = doc.get("time_window", "7d").replace("d", "")

        query = (
            f"Generate an executive intelligence briefing for the following sectors: {sectors}. "
            f"Limit the analysis to the last {days} days. "

            f"Synthesize the most strategic developments into actionable themes and headline metrics for leadership."
        )

        payload = json.dumps({
            "query": query,
            "session_id": f"brief_{doc.get('id', 'unknown')}@{datetime.now().timestamp()}",
            "user_email": "admin@trakintel.ai"
        })

        logger.info(f"Calling AI service for brief '{doc.get('name')}' | sectors={sectors} | days={days}")

    # Run blocking requests call in a thread pool with asyncio timeout guard
    result = await asyncio.wait_for(
        asyncio.to_thread(_sync_call_ai, payload),
        timeout=960  
    )
    return result