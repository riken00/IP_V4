"""
Backend API Tests for TrakIntel - IP Validation Suite
Tests: Projects, Tasks, FTO Issues, Patents, Signals, Publications endpoints
"""

import pytest
import requests
import os

# Get BASE_URL from environment - public endpoint for testing
BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestHealthEndpoint:
    """Health check endpoint tests"""
    
    def test_health_check(self):
        """Test health check returns healthy status"""
        response = requests.get(f"{BASE_URL}/api/health")
        assert response.status_code == 200
        data = response.json()
        assert data.get("status") == "healthy"
        print(f"✓ Health check passed: {data}")


class TestProjectsAPI:
    """Research projects CRUD tests"""
    
    def test_get_all_projects(self):
        """Test GET /api/projects returns list of projects"""
        response = requests.get(f"{BASE_URL}/api/projects")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) >= 2  # Should have seeded projects
        print(f"✓ Get projects returned {len(data)} projects")
        
        # Verify data structure
        if data:
            project = data[0]
            assert "project_id" in project
            assert "name" in project
            assert "domain" in project
            assert "status" in project
            print(f"✓ Project structure validated: {project['name']}")
    
    def test_get_single_project(self):
        """Test GET /api/projects/{project_id} returns single project"""
        response = requests.get(f"{BASE_URL}/api/projects/proj_001")
        assert response.status_code == 200
        data = response.json()
        assert data["project_id"] == "proj_001"
        assert data["name"] == "AI Guardrail Systems"
        print(f"✓ Get single project: {data['name']}")
    
    def test_get_nonexistent_project(self):
        """Test GET /api/projects/{invalid_id} returns 404"""
        response = requests.get(f"{BASE_URL}/api/projects/invalid_project_id")
        assert response.status_code == 404
        print("✓ Nonexistent project returns 404")


class TestTasksAPI:
    """Tasks CRUD tests with persistence verification"""
    
    def test_get_tasks_by_project(self):
        """Test GET /api/tasks/project/{project_id}"""
        response = requests.get(f"{BASE_URL}/api/tasks/project/proj_001")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Get tasks returned {len(data)} tasks for proj_001")
        
        # Verify task structure
        if data:
            task = data[0]
            assert "task_id" in task
            assert "title" in task
            assert "project_id" in task
            assert "assignee" in task
            assert "status" in task
            print(f"✓ Task structure validated: {task['title']}")
    
    def test_create_task_and_verify_persistence(self):
        """Test POST /api/tasks creates task and persists to MongoDB"""
        task_payload = {
            "project_id": "proj_001",
            "title": "TEST_Task_Persistence_Check",
            "assignee": "pytest_runner",
            "due_date": "2025-04-01",
            "status": "pending"
        }
        
        # CREATE task
        create_response = requests.post(
            f"{BASE_URL}/api/tasks",
            json=task_payload,
            headers={"Content-Type": "application/json"}
        )
        assert create_response.status_code == 200
        created_task = create_response.json()
        
        # Verify response structure
        assert "task_id" in created_task
        assert created_task["title"] == task_payload["title"]
        assert created_task["assignee"] == task_payload["assignee"]
        assert created_task["project_id"] == task_payload["project_id"]
        print(f"✓ Task created: {created_task['task_id']}")
        
        # GET to verify persistence
        get_response = requests.get(f"{BASE_URL}/api/tasks/project/proj_001")
        assert get_response.status_code == 200
        tasks = get_response.json()
        
        # Find created task in list
        found_task = next((t for t in tasks if t["task_id"] == created_task["task_id"]), None)
        assert found_task is not None, f"Created task {created_task['task_id']} not found in GET response"
        assert found_task["title"] == task_payload["title"]
        print(f"✓ Task persistence verified: {found_task['task_id']}")
    
    def test_get_tasks_empty_project(self):
        """Test GET /api/tasks/project/{project_id} with no tasks"""
        response = requests.get(f"{BASE_URL}/api/tasks/project/nonexistent_project")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) == 0
        print("✓ Empty project returns empty task list")


class TestFTOIssuesAPI:
    """FTO Issues endpoint tests"""
    
    def test_get_fto_issues_by_project(self):
        """Test GET /api/fto-issues/project/{project_id}"""
        response = requests.get(f"{BASE_URL}/api/fto-issues/project/proj_001")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Get FTO issues returned {len(data)} issues for proj_001")
        
        # Verify FTO issue structure
        if data:
            issue = data[0]
            assert "issue_id" in issue
            assert "project_id" in issue
            assert "risk_level" in issue
            assert "patent_refs" in issue
            assert "mitigation_options" in issue
            assert "status" in issue
            print(f"✓ FTO issue structure validated: {issue['issue_id']}")
    
    def test_fto_issues_empty_project(self):
        """Test FTO issues for project with no issues"""
        response = requests.get(f"{BASE_URL}/api/fto-issues/project/proj_002")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ FTO issues for proj_002: {len(data)} issues")


class TestPatentsAPI:
    """Patents endpoint tests"""
    
    def test_get_all_patents(self):
        """Test GET /api/patents returns patents list"""
        response = requests.get(f"{BASE_URL}/api/patents")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Get patents returned {len(data)} patents")
        
        # Verify patent structure
        if data:
            patent = data[0]
            assert "patent_id" in patent
            assert "title" in patent
            assert "assignee" in patent
            assert "jurisdictions" in patent
            assert "relevance_score" in patent
            assert "confidence" in patent
            print(f"✓ Patent structure validated: {patent['patent_id']}")
    
    def test_get_patents_with_project_filter(self):
        """Test GET /api/patents?project_id=proj_001"""
        response = requests.get(f"{BASE_URL}/api/patents?project_id=proj_001")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Get filtered patents returned {len(data)} patents for proj_001")


class TestSignalsAPI:
    """Signals/Alerts endpoint tests"""
    
    def test_get_signals(self):
        """Test GET /api/signals returns signals list"""
        response = requests.get(f"{BASE_URL}/api/signals")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Get signals returned {len(data)} signals")
        
        # Verify signal structure
        if data:
            signal = data[0]
            assert "signal_id" in signal
            assert "title" in signal
            assert "type" in signal
            assert "impact" in signal
            assert "entity" in signal
            assert "recommended_action" in signal
            print(f"✓ Signal structure validated: {signal['signal_id']}")
    
    def test_get_signals_with_limit(self):
        """Test GET /api/signals?limit=1"""
        response = requests.get(f"{BASE_URL}/api/signals?limit=1")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) <= 1
        print(f"✓ Get signals with limit returned {len(data)} signal(s)")


class TestPublicationsAPI:
    """Publications endpoint tests"""
    
    def test_get_publications(self):
        """Test GET /api/publications returns list"""
        response = requests.get(f"{BASE_URL}/api/publications")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Get publications returned {len(data)} publications")


class TestAPIRootEndpoints:
    """Root API endpoints tests"""
    
    def test_api_root(self):
        """Test GET /api/ returns API info"""
        response = requests.get(f"{BASE_URL}/api/")
        assert response.status_code == 200
        data = response.json()
        assert "message" in data
        print(f"✓ API root: {data}")


# Run pytest with this as main
if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
