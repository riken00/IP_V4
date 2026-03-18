import httpx
import json
import asyncio

async def test_agents():
    project_id = "proj_001"
    base_url = "http://localhost:8001/api/agents"
    
    print("\n--- Testing prior-art-pack ---")
    try:
        async with httpx.AsyncClient(timeout=60.0) as client:
            resp = await client.post(
                f"{base_url}/research/prior-art-pack",
                json={"project_id": project_id, "parameters": {"invention": "AI-powered patent analyzer"}}
            )
            print(f"Status: {resp.status_code}")
            if resp.status_code == 200:
                data = resp.json()
                print("Success!")
                print(f"Action: {data.get('action')}")
            else:
                print(f"Error: {resp.text}")
    except Exception as e:
        print(f"Request failed: {e}")

    print("\n--- Testing claim-map ---")
    try:
        async with httpx.AsyncClient(timeout=60.0) as client:
            resp = await client.post(
                f"{base_url}/research/claim-map",
                json={"project_id": project_id, "parameters": {"evidence": "High correlation in technical disclosures"}}
            )
            print(f"Status: {resp.status_code}")
            if resp.status_code == 200:
                data = resp.json()
                print("Success!")
                print(f"Action: {data.get('action')}")
            else:
                print(f"Error: {resp.text}")
    except Exception as e:
        print(f"Request failed: {e}")

if __name__ == "__main__":
    asyncio.run(test_agents())
