import asyncio
# import openai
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

#### patent API block of the code 

    def normalize_filters_for_patents(self, extracted: Dict, query: str) -> Dict:
        
        sector = extracted.get("sector", "") or ""
        if isinstance(sector, list):
            sector = sector[0] if sector else ""
        if isinstance(sector, str):
            sector = sector.strip().lower()

        years = extracted.get("years", "")
        if isinstance(years, list):
            years = years[0] if years else ""
        if isinstance(years, str):
            years = years.replace(" ", "").strip()


        countries = extracted.get("patentCountries", [])
        if isinstance(countries, str):
            countries = [countries] if countries.strip() else []
        countries = [c for c in countries if isinstance(c, str) and c.strip()]

        application = extracted.get("applicationGranted", [])
        if isinstance(application, str):
            application = [application] if application.strip() else []
        allowed_app = {"Granted", "Not Granted"}
        application = [a for a in application if a in allowed_app]

        # Keywords optional passthrough
        keywords = extracted.get("keywords", [])
        if isinstance(keywords, str):
            keywords = [keywords] if keywords.strip() else []
        keywords = [k for k in keywords if isinstance(k, str) and k.strip()]

        return {
            "sector": sector,
            "text": query,
            "years": years or "",
            "patentCountries": countries,
            "applicationGranted": application,
            "keywords": keywords,
        }

    def extract_filters_from_query_for_patents(self, user_query: str) -> Dict:
        # Canonical vocab as provided
        sector_values = [
            "advanced materials","agriculture","ai infrastructure","augmented reality","beauty tech",
            "blockchain infrastructure","chemicals and materials tech","construction tech","cyber security",
            "drone-tech","education","energy","enterprise infrastructure","enterprise software","f&b",
            "fashion tech","finance","generativeai","geographic information systems","healthcare","hospitality",
            "hr tech","iot","legal","manufacturing","marketing & ad tech","metaverse","mining","nanotechnology",
            "quantum computing","real estate tech","retail","robotics","space tech","sports",
            "sustainability in financial services","sustainability tech","telecom","transportation","virtual reality"
        ]

        patent_country_values = [
            "ARIPO","Argentina","Australia","Austria","Belgium","Brazil","Bulgaria","Canada","Chile","China",
            "Colombia","Costa Rica","Croatia","Cuba","Cyprus","Czechia","Czechoslovakia","Denmark",
            "Dominican Republic","Ecuador","Egypt","El Salvador","Estonia","Eurasian Patent Office",
            "European Patent Office","Finland","France","Georgia","German Democratic Republic","Germany",
            "Greece","Guatemala","Honduras","Hong Kong","Hungary","Iceland","India","Ireland","Israel","Italy",
            "Japan","Jordan","Latvia","Lithuania","Luxembourg","Malaysia","Mexico","Moldova","Monaco",
            "Montenegro","Morocco","Netherlands","New Zealand","Nicaragua","Norway","OAPI","Panama","Peru",
            "Philippines","Poland","Portugal","Romania","Russia","San Marino","Saudi Arabia","Serbia","Singapore",
            "Slovakia","Slovenia","South Africa","South Korea","Spain","Sweden","Switzerland","Taiwan","Thailand",
            "Tunisia","Turkey","USSR - Soviet Union","Ukraine","United Kingdom","United States","Uruguay",
            "WIPO (PCT)","Yugoslavia","Zambia","Zimbabwe"
        ]

        prompt = f"""
                    You are an assistant that extracts structured filters from a user query for a patents search. Output JSON only.

                    Fields and rules:
                    - "sector": one string from this lowercase vocabulary (exact match only). If none present, return "". Values: {sector_values}
                    - "text": echo full user query, unchanged.
                    - "patentCountries": array of canonical country/org names from this list only (case-insensitive match, output canonical exact case): {patent_country_values}
                    - "applicationGranted": array with zero or one of ["Granted", "Not Granted"] based on query intent; if unspecified, [].
                    - "years": "" or a single year "YYYY" or a range "YYYY,YYYY" (no spaces), or "" if unspecified.


                    Return ONLY this JSON shape:
                    {{
                    "sector": "string or ''",
                    "text": "original query",
                    "years": "'' | 'YYYY' | 'YYYY,YYYY'",
                    "patentCountries": ["..."],
                    "applicationGranted": ["Granted"] | ["Not Granted"] | [],
            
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
            return self.normalize_filters_for_patents(extracted, user_query)
        except Exception as e:
            logger.info(f"OpenAI or parsing error (patents): {e}")
            return {
                "sector": "",
                "text": user_query,
                "patentCountries": [],
                "years": "",
                "applicationGranted": [],
                "keywords": [],
            }

    def query_trakintel_patents_api(self, query_text: str, filters: dict, *, limit: int = 12, offset: int = 0, result_count: int = 120) -> str:
        url = "https://wowapi.trakintel.ai:5002/intel/semantic/query?material=true&summary=false"

        
        where = {
            "sectors": [],  
            "years": [filters["years"]] if isinstance(filters.get("years"), str) and filters.get("years") else [],
            "keywords": filters.get("keywords", []) or [],
            "patentCountries": filters.get("patentCountries", []) or [],
            "applicationGranted": filters.get("applicationGranted", []) or [],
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
                "collections": ["patents"]
            },
            "collections": ["patents"],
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
            logger.info(f"sample of extracted data from the API for the patent collection is before cleaning:-\n\n{data[0]}")
            data=self.clean_materials_data(data)
            logger.info(f"sampple extracted data from the API for the patent collection is after cleaning:-\n\n{data[0]}")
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
