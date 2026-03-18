#!/usr/bin/env python3
"""
TrakIntel API Test Suite
Tests every single API endpoint used by the frontend.

Usage:
    python3 test.py                        # Run all tests (skips agent calls)
    python3 test.py --agents               # Also run agent tests (calls OpenAI, costs $)
    python3 test.py --url http://localhost:8001  # Custom backend URL

Results: PASS / FAIL / SKIP with timing info.
"""

import httpx
import json
import time
import sys
import argparse
from datetime import datetime

# ─── Config ─────────────────────────────────────────────────────────────────

BASE_URL = "http://localhost:8001"
TIMEOUT = 30.0

# Colors
GREEN  = "\033[92m"
RED    = "\033[91m"
YELLOW = "\033[93m"
CYAN   = "\033[96m"
BOLD   = "\033[1m"
DIM    = "\033[2m"
RESET  = "\033[0m"

# Track results
results = {"pass": 0, "fail": 0, "skip": 0}
failures = []

# IDs created during test (for cleanup and chained tests)
state = {
    "project_id": None,
    "patent_id": None,
    "pub_id": None,
    "task_id": None,
    "signal_id": None,
    "scan_id": None,
    "issue_id": None,
    "pack_id": None,
    "decision_id": None,
    "entity_id": None,
    "std_id": None,
}

# ─── Helpers ────────────────────────────────────────────────────────────────

def header(title: str):
    print(f"\n{BOLD}{CYAN}{'─' * 60}{RESET}")
    print(f"{BOLD}{CYAN}  {title}{RESET}")
    print(f"{BOLD}{CYAN}{'─' * 60}{RESET}")


def test(name: str, method: str, path: str, payload: dict = None,
         expected_status: int = 200, extract_id: str = None,
         store_as: str = None, skip: bool = False, skip_reason: str = ""):
    """Run a single API test and print the result."""

    if skip:
        print(f"  {YELLOW}SKIP{RESET}  {DIM}{name}{RESET}  {YELLOW}({skip_reason}){RESET}")
        results["skip"] += 1
        return None

    url = f"{BASE_URL}{path}"
    start = time.time()
    try:
        with httpx.Client(timeout=TIMEOUT) as client:
            if method == "GET":
                resp = client.get(url)
            elif method == "POST":
                resp = client.post(url, json=payload)
            elif method == "PATCH":
                resp = client.patch(url, json=payload)
            elif method == "DELETE":
                resp = client.delete(url)
            else:
                raise ValueError(f"Unknown method: {method}")

        elapsed = (time.time() - start) * 1000
        passed = resp.status_code == expected_status

        status_color = GREEN if passed else RED
        status_label = "PASS" if passed else "FAIL"

        print(f"  {status_color}{BOLD}{status_label}{RESET}  {name:<52} {DIM}{method} {path}{RESET}  [{resp.status_code}]  {DIM}{elapsed:.0f}ms{RESET}")

        if passed:
            results["pass"] += 1
            # Extract a specific field from the response body to store
            if store_as and extract_id:
                try:
                    data = resp.json()
                    # Handle both top-level and list response
                    val = data.get(extract_id) if isinstance(data, dict) else None
                    if val:
                        state[store_as] = val
                except Exception:
                    pass
            return resp
        else:
            results["fail"] += 1
            try:
                detail = resp.json()
            except Exception:
                detail = resp.text[:200]
            failures.append({
                "name": name,
                "method": method,
                "path": path,
                "expected": expected_status,
                "got": resp.status_code,
                "body": detail,
            })
            print(f"         {RED}↳ {json.dumps(detail)[:200]}{RESET}")
            return None

    except httpx.ConnectError:
        print(f"  {RED}{BOLD}FAIL{RESET}  {name}  {RED}Connection refused — is the backend running on {BASE_URL}?{RESET}")
        results["fail"] += 1
        failures.append({"name": name, "method": method, "path": path, "error": "Connection refused"})
        return None
    except Exception as e:
        elapsed = (time.time() - start) * 1000
        print(f"  {RED}{BOLD}FAIL{RESET}  {name}  {RED}Exception: {e}{RESET}  {DIM}{elapsed:.0f}ms{RESET}")
        results["fail"] += 1
        failures.append({"name": name, "method": method, "path": path, "error": str(e)})
        return None


def test_agent(name: str, action_path: str, payload: dict, run_agents: bool):
    """Run an agent endpoint test — skip unless --agents flag passed."""
    pid = state.get("project_id") or "test_project_001"
    body = {"project_id": pid, "parameters": payload}
    return test(
        name=name,
        method="POST",
        path=f"/api/agents/{action_path}",
        payload=body,
        expected_status=200,
        skip=not run_agents,
        skip_reason="use --agents to run (costs OpenAI $)"
    )


# ─── Test Sections ───────────────────────────────────────────────────────────

def test_health():
    header("🏥  Health & Root")
    test("Root endpoint",    "GET", "/api/")
    test("Health check",     "GET", "/api/health")
    test("Status — create",  "POST", "/api/status", {"client_name": "test_runner"}, 200)
    test("Status — list",    "GET", "/api/status", expected_status=200)


def test_projects():
    header("📁  Projects")
    # List
    test("List all projects",      "GET", "/api/projects", expected_status=200)

    # Create
    resp = test(
        "Create project",
        "POST", "/api/projects",
        payload={
            "name": f"Test Project {datetime.now().strftime('%H%M%S')}",
            "domain": "Machine Learning",
            "objectives": "Test objectives for automated testing.",
            "scope_keywords": ["neural network", "deep learning"],
            "exclusions": ["vision", "robotics"],
            "geographies": ["US", "EU"],
            "time_range": "2019-2025",
            "owners": {"lead": "test_lead@example.com", "analyst": "test_analyst@example.com"},
            "priority": "high"
        },
        expected_status=200,
        extract_id="project_id",
        store_as="project_id"
    )
    if resp:
        data = resp.json()
        state["project_id"] = data.get("project_id", state["project_id"])

    pid = state["project_id"]
    skip_if_no_pid = pid is None

    test("Get project by ID",  "GET",   f"/api/projects/{pid}" if pid else "/api/projects/nonexistent",
         expected_status=200 if pid else 404, skip=skip_if_no_pid, skip_reason="no test project created")

    test("Update project",     "PATCH", f"/api/projects/{pid}" if pid else "/api/projects/x",
         payload={"status": "completed"},
         expected_status=200, skip=skip_if_no_pid, skip_reason="no test project created")

    test("Get updated project", "GET", f"/api/projects/{pid}" if pid else "/api/projects/x",
         expected_status=200, skip=skip_if_no_pid, skip_reason="no test project created")

    test("Get nonexistent project", "GET", "/api/projects/nonexistent_zzzz", expected_status=404)


def test_patents():
    header("📜  Patents")
    pid = state["project_id"]

    test("List patents (no filter)", "GET", "/api/patents", expected_status=200)
    test("List patents by project",  "GET", f"/api/patents?project_id={pid}" if pid else "/api/patents?project_id=none",
         expected_status=200)

    resp = test(
        "Create patent",
        "POST", "/api/patents",
        payload={
            "patent_id": f"US{int(time.time())}B2",
            "title": "Test Patent — Neural Network Training Method",
            "assignee": "Test Corp",
            "inventors": ["Alice Smith", "Bob Jones"],
            "priority_date": "2023-01-01",
            "publication_date": "2024-06-15",
            "jurisdictions": ["US", "EP"],
            "ipc": ["G06N3/08"],
            "abstract": "A method for training neural networks with reduced computation.",
            "claims_summary": "1. A method comprising training a neural network...",
            "link": "https://patents.google.com/patent/example",
            "project_ids": [pid] if pid else ["proj_test_001"]
        },
        expected_status=200,
        extract_id="patent_id",
        store_as="patent_id"
    )
    if resp:
        state["patent_id"] = resp.json().get("patent_id", state["patent_id"])

    patent_id = state["patent_id"]
    test("Get patent by ID",
         "GET", f"/api/patents/{patent_id}" if patent_id else "/api/patents/none",
         expected_status=200, skip=patent_id is None, skip_reason="patent creation failed")


def test_publications():
    header("📚  Publications")
    pid = state["project_id"]

    test("List publications (no filter)", "GET", "/api/publications", expected_status=200)
    test("List publications by project",  "GET", f"/api/publications?project_id={pid}" if pid else "/api/publications",
         expected_status=200)

    resp = test(
        "Create publication",
        "POST", "/api/publications",
        payload={
            "pub_id": f"pub_{int(time.time())}",
            "title": "Deep Learning for Patent Analysis",
            "authors": ["Alice Smith", "Carol Lee"],
            "venue": "Nature Machine Intelligence",
            "year": 2024,
            "abstract": "We present a deep learning approach for automated patent analysis.",
            "link": "https://example.com/pub",
            "project_ids": [pid] if pid else ["proj_test_01"]
        },
        expected_status=200,
        extract_id="pub_id",
        store_as="pub_id"
    )
    if resp:
        state["pub_id"] = resp.json().get("pub_id", state["pub_id"])

    pub_id = state["pub_id"]
    test("Get publication by ID",
         "GET", f"/api/publications/{pub_id}" if pub_id else "/api/publications/none",
         expected_status=200, skip=pub_id is None, skip_reason="publication creation failed")


def test_fto_issues():
    header("⚠️   FTO Issues")
    pid = state["project_id"]

    test("List FTO issues by project",
         "GET", f"/api/fto-issues/project/{pid}" if pid else "/api/fto-issues/project/none",
         expected_status=200)

    resp = test(
        "Create FTO issue",
        "POST", "/api/fto-issues",
        payload={
            "project_id": pid or "proj_test_001",
            "jurisdiction": "US",
            "risk_level": 3,
            "patent_refs": ["US9876543B2"],
            "rationale": "BigCorp holds broad claims on transformer-based text classification.",
            "mitigation_options": ["Design around by using alternative tokenization approach."],
            "owner": "legal_team@example.com"
        },
        expected_status=200,
        extract_id="issue_id",
        store_as="issue_id"
    )
    if resp:
        state["issue_id"] = resp.json().get("issue_id", state["issue_id"])

    issue_id = state["issue_id"]
    test("Get FTO issue by ID",
         "GET", f"/api/fto-issues/{issue_id}" if issue_id else "/api/fto-issues/none",
         expected_status=200, skip=issue_id is None, skip_reason="FTO issue creation failed")


def test_tasks():
    header("✅  Tasks")
    pid = state["project_id"]

    test("List tasks by project",
         "GET", f"/api/tasks/project/{pid}" if pid else "/api/tasks/project/none",
         expected_status=200)

    resp = test(
        "Create task",
        "POST", "/api/tasks",
        payload={
            "project_id": pid or "proj_test_001",
            "title": "Review landscape scan results",
            "assignee": "test@example.com",
            "due_date": "2026-04-01",
            "status": "pending"
        },
        expected_status=200,
        extract_id="task_id",
        store_as="task_id"
    )
    if resp:
        state["task_id"] = resp.json().get("task_id", state["task_id"])

    task_id = state["task_id"]
    test("Update task status",
         "PATCH", f"/api/tasks/{task_id}?status=IN_PROGRESS" if task_id else "/api/tasks/none?status=x",
         expected_status=200, skip=task_id is None, skip_reason="task creation failed")


def test_signals():
    header("📡  Monitoring Signals")
    pid = state["project_id"]

    test("List signals", "GET", f"/api/signals?project_id={pid}" if pid else "/api/signals", expected_status=200)

    resp = test(
        "Create signal",
        "POST", "/api/signals",
        payload={
            "type": "patent_filing",
            "title": "BigCorp filed 3 new patents in NLP space",
            "entity": "BigCorp Inc.",
            "summary": "BigCorp filed 3 new patents covering transformer architecture variants.",
            "impact": "High - potential blocking claims for our core product.",
            "recommended_action": "Conduct deep dive into claims and evaluate design-around."
        },
        expected_status=200,
        extract_id="signal_id",
        store_as="signal_id"
    )
    if resp:
        state["signal_id"] = resp.json().get("signal_id", state["signal_id"])


def test_landscape_scans():
    header("🗺️   Landscape Scans")
    pid = state["project_id"]

    test("List landscape scans", "GET", f"/api/landscape-scans?project_id={pid}" if pid else "/api/landscape-scans",
         expected_status=200)

    resp = test(
        "Create landscape scan",
        "POST", "/api/landscape-scans",
        payload={
            "project_id": pid or "proj_test_001",
            "action": "landscape",
            "action_label": "Run Landscape Scan",
            "analysis": "Test analysis text from test runner",
            "confidence": 0.90,
            "execution_ms": 1234,
        },
        expected_status=200,
        extract_id="scan_id",
        store_as="scan_id"
    )
    if resp:
        state["scan_id"] = resp.json().get("scan_id", state["scan_id"])

    scan_id = state["scan_id"]
    test("Get scan by ID",
         "GET", f"/api/landscape-scans/{scan_id}" if scan_id else "/api/landscape-scans/none",
         expected_status=200, skip=scan_id is None, skip_reason="scan creation failed")

    test("Delete landscape scan",
         "DELETE", f"/api/landscape-scans/{scan_id}" if scan_id else "/api/landscape-scans/none",
         expected_status=200, skip=scan_id is None, skip_reason="scan creation failed")


def test_evidence_packs():
    header("📦  Evidence Packs")
    pid = state["project_id"]

    test("List evidence packs", "GET", f"/api/evidence-packs?project_id={pid}" if pid else "/api/evidence-packs",
         expected_status=200)

    resp = test(
        "Create evidence pack",
        "POST", "/api/evidence-packs",
        payload={
            "project_id": pid or "proj_test_001",
            "type": "Prior_Art",
            "version": "v1.0",
            "sections": ["Executive Summary", "Technical Background"],
            "created_by": "Test Runner"
        },
        expected_status=200,
        extract_id="pack_id",
        store_as="pack_id"
    )
    if resp:
        state["pack_id"] = resp.json().get("pack_id", state["pack_id"])

    pack_id = state["pack_id"]
    test("Get evidence pack by ID",
         "GET", f"/api/evidence-packs/{pack_id}" if pack_id else "/api/evidence-packs/none",
         expected_status=200, skip=pack_id is None, skip_reason="pack creation failed")

    test("Delete evidence pack",
         "DELETE", f"/api/evidence-packs/{pack_id}" if pack_id else "/api/evidence-packs/none",
         expected_status=200, skip=pack_id is None, skip_reason="pack creation failed")


def test_gate_decisions():
    header("🚦  Gate Decisions")
    pid = state["project_id"]

    test("List gate decisions", "GET", f"/api/gate-decisions?project_id={pid}" if pid else "/api/gate-decisions",
         expected_status=200)

    resp = test(
        "Create gate decision",
        "POST", "/api/gate-decisions",
        payload={
            "project_id": pid or "proj_test_001",
            "gate": "LandscapeComplete",
            "decision": "approved",
            "rationale": "Landscape scan completed successfully.",
            "approvers": ["VP R&D"]
        },
        expected_status=200,
        extract_id="decision_id",
        store_as="decision_id"
    )
    if resp:
        state["decision_id"] = resp.json().get("decision_id", state["decision_id"])

    decision_id = state["decision_id"]
    test("Delete gate decision",
         "DELETE", f"/api/gate-decisions/{decision_id}" if decision_id else "/api/gate-decisions/none",
         expected_status=200, skip=decision_id is None, skip_reason="decision creation failed")


def test_entities():
    header("🏢  Entities & Key Players")
    pid = state["project_id"]

    test("List entities", "GET", f"/api/entities?project_id={pid}" if pid else "/api/entities",
         expected_status=200)

    resp = test(
        "Create entity",
        "POST", "/api/entities",
        payload={
            "entity_id": f"ent_{int(time.time())}",
            "name": "TestCorp AI Research Lab",
            "type": "company",
            "hq": "San Francisco, USA",
            "website": "https://testcorp.example.com",
            "project_id": pid or "proj_test_01"
        },
        expected_status=200,
        extract_id="entity_id",
        store_as="entity_id"
    )
    if resp:
        state["entity_id"] = resp.json().get("entity_id", state["entity_id"])

    entity_id = state["entity_id"]
    test("Delete entity",
         "DELETE", f"/api/entities/{entity_id}" if entity_id else "/api/entities/none",
         expected_status=200, skip=entity_id is None, skip_reason="entity creation failed")


def test_standards():
    header("📐  Standards & Regulatory")
    pid = state["project_id"]

    test("List standards", "GET", f"/api/standards?project_id={pid}" if pid else "/api/standards",
         expected_status=200)

    resp = test(
        "Create standard",
        "POST", "/api/standards",
        payload={
            "std_id": f"STD_{int(time.time())}",
            "body": "ISO",
            "title": "Test Standard for Machine Learning Systems",
            "version": "2024",
            "date": "2024-01-15",
            "scope": "Defines requirements for ML documentation.",
            "link": "https://www.iso.org/standard/test.html",
            "project_id": pid or "proj_test_01"
        },
        expected_status=200,
        extract_id="std_id",
        store_as="std_id"
    )
    if resp:
        state["std_id"] = resp.json().get("std_id", state["std_id"])

    std_id = state["std_id"]
    test("Delete standard",
         "DELETE", f"/api/standards/{std_id}" if std_id else "/api/standards/none",
         expected_status=200, skip=std_id is None, skip_reason="standard creation failed")


def test_agents(run_agents: bool):
    header("🤖  Agents (IP Research)")
    print(f"  {DIM}Note: Agent tests call OpenAI. Pass --agents flag to enable.{RESET}")

    test_agent("Taxonomy generation",       "research/generate-taxonomy",    {"domain": "Machine Learning", "keywords": ["neural network"]}, run_agents)
    test_agent("Landscape scan",            "research/landscape-scan",       {"domain": "Machine Learning NLP patents", "focus_areas": ["transformers"]}, run_agents)
    test_agent("Novelty search",            "research/novelty-search",       {"claim_text": "A method for training a language model using contrastive learning"}, run_agents)
    test_agent("Rank patents",              "research/rank-patents",          {"criteria": "relevance"}, run_agents)
    test_agent("Build claim map",           "research/claim-map",             {"evidence": "transformer architecture, attention mechanism"}, run_agents)
    test_agent("Draft prior-art pack",      "research/prior-art-pack",        {"invention": "Contrastive learning for language models"}, run_agents)
    test_agent("FTO analysis",              "research/fto-analysis",          {"product": "NLP text classifier", "jurisdiction": "US"}, run_agents)
    test_agent("Standards scan",            "research/standards-scan",        {"domain": "Machine Learning AI systems"}, run_agents)

    header("🤖  Agents (Strategy — Mr. Z)")
    test_agent("Landscape implications",    "strategy/landscape-implications", {"landscape": "NLP patent landscape dominated by BigTech"}, run_agents)
    test_agent("Executive brief",           "strategy/executive-brief",        {"topic": "NLP patent landscape", "audience": "C-suite"}, run_agents)
    test_agent("Build/Buy/Partner",         "strategy/build-buy-partner",      {"technology": "NLP text processing pipeline"}, run_agents)

    header("🤖  Agents (Signal Radar)")
    test("Signal radar — refresh (GET)", "GET", "/api/agents/radar/refresh-signals", expected_status=200)
    test_agent("Signal analysis",           "radar/analyze-signal",            {"signal": {"title": "BigCorp NLP filing", "type": "patent"}}, run_agents)

    header("🤖  Agents (Scouting)")
    test_agent("Find partners",             "scouting/find-partners",          {"technology": "Machine learning for NLP"}, run_agents)

    header("🤖  Agents (Chat)")
    pid = state["project_id"] or "proj_test_001"
    test(
        "Agent chat endpoint",
        "POST", "/api/agents/chat",
        payload={"project_id": pid, "message": "What is a FTO analysis?", "context": "Patent research project"},
        expected_status=200,
        skip=not run_agents,
        skip_reason="use --agents to run (costs OpenAI $)"
    )


def test_cleanup():
    header("🧹  Cleanup — Delete Test Project")
    pid = state["project_id"]
    if pid:
        test("Delete test project", "DELETE", f"/api/projects/{pid}", expected_status=200)
    else:
        print(f"  {YELLOW}SKIP{RESET}  No test project to clean up")


def print_summary():
    total = results["pass"] + results["fail"] + results["skip"]
    header("📊  Test Results")

    print(f"\n  {GREEN}{BOLD}PASS  {results['pass']:>3}{RESET}")
    print(f"  {RED}{BOLD}FAIL  {results['fail']:>3}{RESET}")
    print(f"  {YELLOW}SKIP  {results['skip']:>3}{RESET}")
    print(f"  {DIM}TOTAL {total:>3}{RESET}")

    if failures:
        print(f"\n{BOLD}{RED}  Failed tests:{RESET}")
        for f in failures:
            print(f"  {RED}✗{RESET}  {f['name']}")
            print(f"     {DIM}{f['method']} {f['path']}{RESET}")
            if "error" in f:
                print(f"     {RED}{f['error']}{RESET}")
            elif "body" in f:
                body_str = json.dumps(f['body'])[:200] if isinstance(f['body'], dict) else str(f['body'])[:200]
                print(f"     {RED}Expected {f['expected']}, got {f['got']}: {body_str}{RESET}")

    print()
    if results["fail"] == 0:
        print(f"  {GREEN}{BOLD}✓ All tests passed!{RESET}\n")
        return 0
    else:
        print(f"  {RED}{BOLD}✗ {results['fail']} test(s) failed.{RESET}\n")
        return 1


# ─── Main ────────────────────────────────────────────────────────────────────

def main():
    parser = argparse.ArgumentParser(description="TrakIntel API test suite")
    parser.add_argument("--agents", action="store_true", help="Run agent tests (calls OpenAI, costs $)")
    parser.add_argument("--url", default="http://localhost:8001", help="Backend base URL")
    args = parser.parse_args()

    global BASE_URL
    BASE_URL = args.url.rstrip("/")

    print(f"\n{BOLD}TrakIntel API Test Suite{RESET}")
    print(f"{DIM}Target: {BASE_URL}{RESET}")
    print(f"{DIM}Time:   {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}{RESET}")
    print(f"{DIM}Agents: {'ENABLED (calling OpenAI)' if args.agents else 'DISABLED (pass --agents to enable)'}{RESET}")

    # Run all test sections in order
    test_health()
    test_projects()
    test_patents()
    test_publications()
    test_fto_issues()
    test_tasks()
    test_signals()
    test_landscape_scans()
    test_evidence_packs()
    test_gate_decisions()
    test_entities()
    test_standards()
    test_agents(args.agents)
    test_cleanup()

    return print_summary()


if __name__ == "__main__":
    sys.exit(main())
