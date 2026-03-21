import asyncio
import requests
import re
import json
import time
from typing import Dict, List
from langchain_openai import ChatOpenAI
from langchain.schema import SystemMessage, HumanMessage
import logging

logger = logging.getLogger('trakintel.research_agent')

class Document:
    def __init__(self, page_content):
        self.page_content = page_content

class TrakIntelCrawler:
    def __init__(self, openai_api_key: str, trakintel_access_token: str, trakintel_email: str):
        self.OPENAI_API_KEY = openai_api_key
        self.TRAKINTEL_ACCESS_TOKEN = trakintel_access_token
        self.TRAKINTEL_EMAIL = trakintel_email
        self.gptllm = ChatOpenAI(model="gpt-4", temperature=0.1, api_key=self.OPENAI_API_KEY)

    def clean_materials_data(self, data):
        """
        Post-process the input collection to remove unwanted keys and items by the following logic:
        - Remove keys: 'enc_datetime', 'vdb_collection', 'distance'
        - Remove any key (and its value) where value is 'UNKNOWN' or 'Not Curated'
        - Remove keys starting with "search_keyword_", "search_sector_", or "sector_"
        Returns the cleaned list of dicts.
        """
        keys_to_remove = {'enc_datetime', 'distance','cover_image'} #'vdb_collection',
        key_prefixes_to_remove = ('search_keyword_', 'search_sector_', 'sector_')
        banned_values = {'UNKNOWN', 'Not Curated'}

        cleaned_data = []
        for item in data:
            new_item = {}
            for k, v in item.items():
                if k in keys_to_remove:
                    continue
                if any(k.startswith(prefix) for prefix in key_prefixes_to_remove):
                    continue
                if isinstance(v, str) and v.strip() in banned_values:
                    continue
                new_item[k] = v
            cleaned_data.append(new_item)
        return cleaned_data

##### scholar details 

    def normalize_filters_for_scholar(self, extracted: Dict, query: str) -> Dict:
        # Sector: keep as-is from extractor; trim; collapse list to first
        sector = extracted.get("sector", "") or ""
        if isinstance(sector, list):
            sector = sector[0] if len(sector) > 0 else ""
        if isinstance(sector, str):
            sector = sector.strip()

        # Years: accept "" | "YYYY" | "YYYY,YYYY" | ["YYYY,YYYY"]; remove spaces
        years = extracted.get("years", "")
        if isinstance(years, list):
            years = years[0] if len(years) > 0 else ""
        if isinstance(years, str):
            years = years.replace(" ", "").strip()

        # Keywords: ensure list of non-empty strings
        keywords = extracted.get("keywords", [])
        if isinstance(keywords, str):
            keywords = [keywords] if keywords.strip() else []
        keywords = [k for k in keywords if isinstance(k, str) and k.strip()]

        return {
            "sector": sector,
            "text": query,
            "years": years,
            "keywords": keywords
        }

    def extract_filters_from_query_for_scholar(self, user_query: str) -> Dict:
        # Canonical sector vocabulary (lowercase) as provided
        sector_values = [
            "advanced materials","agriculture","ai infrastructure","augmented reality","beauty tech",
            "blockchain infrastructure","chemicals and materials tech","construction tech","cyber security",
            "drone-tech","education","energy","enterprise infrastructure","enterprise software","f&b",
            "fashion tech","finance","generativeai","geographic information systems","healthcare","hospitality",
            "hr tech","iot","legal","manufacturing","marketing & ad tech","metaverse","mining","nanotechnology",
            "quantum computing","real estate tech","retail","robotics","space tech","sports",
            "sustainability in financial services","sustainability tech","telecom","transportation","virtual reality"
        ]

        prompt = f"""
                    You are an assistant that extracts structured filters for a scholar semantic search. Output JSON only.

                    Rules:
                    - "sector": one lowercase string from this vocabulary (exact match if present), else "".
                    Values: {sector_values}
                    - "text": echo full user query unchanged.
                    - "years": "" or a single year "YYYY" or a range "YYYY,YYYY" (no spaces).


                    Return ONLY:
                    {{
                    "sector": "string or ''",
                    "text": "original query",
                    "years": "'' | 'YYYY' | 'YYYY,YYYY'"
                    }}

                    User Query: {user_query}
                    """
        try:
            response = self.gptllm.invoke([
                SystemMessage(content=prompt),
                HumanMessage(content=f"Query: {user_query}")
            ])
            raw_output = getattr(response, "content", None) or response['choices'][0]['message']['content']
            json_start = raw_output.find("{")
            extracted = json.loads(raw_output[json_start:])
            return self.normalize_filters_for_scholar(extracted, user_query)
        except Exception as e:
            logger.info(f"OpenAI or parsing error (scholar): {e}")
            return {
                "sector": "",
                "text": user_query,
                "years": "",
                "keywords": []
            }

    def query_trakintel_scholar_api(self, query_text: str, filters: dict, *, limit: int = 12, offset: int = 0, result_count: int = 120) -> str:
        url = "https://wowapi.trakintel.ai:5002/intel/semantic/query?material=true&summary=false"


        where = {
            "sectors": [],
            "years": [filters["years"]] if isinstance(filters.get("years"), str) and filters.get("years") else [],
            "keywords": filters.get("keywords", []) or [],
            "patentCountries": [],
            "applicationGranted": []
        }

        payload = {
            "accessToken": self.TRAKINTEL_ACCESS_TOKEN,
            "email": self.TRAKINTEL_EMAIL,
            "enableQuery": True,
            "sector": filters.get("sector", "") or "",
            "filters": {
                "result_count": result_count,
                "distance_max": 0.5,
                "perspective": 0,
                "collections": ["new_scholar"]
            },
            "collections": ["new_scholar"],
            "pagination": {
                "limit": limit,
                "offset": offset
            },
            "text": query_text,
            "where": where
        }

        try:
            response = requests.post(
                url,
                headers={"Content-Type": "application/json"},
                json=payload,
                verify=False
            )
            response.raise_for_status()
            data = response.json().get("collections", [])[0].get("materials", [])
            logger.info(f"sample of  extracted data from the API for the scholar collection is before cleaning:-\n\n{data[0]}")
            data=self.clean_materials_data(data)
            logger.info(f"sample of extracted data from the API for the scholar collection is after cleaning:-\n\n{data[0]}")
            #exit(0)
            return json.dumps({
                "query": query_text,
                "response": data
            }, ensure_ascii=False)
        except requests.exceptions.HTTPError as e:
            return json.dumps({
                "query": query_text,
                "payload_used": payload,
                "error": f"HTTP {e.response.status_code}",
                "details": e.response.text if e.response is not None else str(e)
            }, ensure_ascii=False)
        except Exception as e:
            return json.dumps({
                "query": query_text,
                "payload_used": payload,
                "error": "Exception",
                "details": str(e)
            }, ensure_ascii=False)
