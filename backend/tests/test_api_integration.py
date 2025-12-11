"""Integration tests for API workflows."""

import pytest


def test_full_workflow(client_with_run_id):
    """Test a full workflow: org → team → project → board → sprint → ticket."""
    client = client_with_run_id
    
    # 1. Create organization
    org_data = {
        "name": "Test Org",
        "slug": "test-org",
        "description": "Test organization",
    }
    org_response = client.post("/api/v1/organizations", json=org_data)
    assert org_response.status_code == 201
    org_id = org_response.json()["id"]
    
    # 2. Create user (for team membership and ticket assignment)
    user_data = {
        "email": "workflow@example.com",
        "display_name": "Workflow User",
    }
    user_response = client.post("/api/v1/users", json=user_data)
    assert user_response.status_code == 201
    user_id = user_response.json()["id"]
    
    # 3. Create team
    team_data = {
        "organization_id": org_id,
        "name": "Test Team",
        "description": "Test team",
    }
    team_response = client.post("/api/v1/teams", json=team_data)
    assert team_response.status_code == 201
    team_id = team_response.json()["id"]
    
    # 4. Add user to team
    member_data = {"user_id": user_id, "role": "member"}
    member_response = client.post(f"/api/v1/teams/{team_id}/members", json=member_data)
    assert member_response.status_code == 201
    
    # 5. Create project
    project_data = {
        "organization_id": org_id,
        "team_id": team_id,
        "key": "TEST",
        "name": "Test Project",
        "lead_id": user_id,
    }
    project_response = client.post("/api/v1/projects", json=project_data)
    assert project_response.status_code == 201
    project_id = project_response.json()["id"]
    
    # 6. Create board
    board_data = {
        "project_id": project_id,
        "name": "Test Board",
        "type": "scrum",
        "is_default": True,
    }
    board_response = client.post("/api/v1/boards", json=board_data)
    assert board_response.status_code == 201
    board_id = board_response.json()["id"]
    
    # 7. Create sprint
    sprint_data = {
        "board_id": board_id,
        "name": "Sprint 1",
        "goal": "Complete initial features",
    }
    sprint_response = client.post(f"/api/v1/boards/{board_id}/sprints", json=sprint_data)
    assert sprint_response.status_code == 201
    sprint_id = sprint_response.json()["id"]
    
    # 8. Create ticket
    ticket_data = {
        "project_id": project_id,
        "board_id": board_id,
        "sprint_id": sprint_id,
        "summary": "Test ticket",
        "description": "This is a test ticket",
        "type": "task",
        "priority": "medium",
        "reporter_id": user_id,
        "assignee_id": user_id,
    }
    ticket_response = client.post(f"/api/v1/projects/{project_id}/tickets", json=ticket_data)
    assert ticket_response.status_code == 201
    ticket_id = ticket_response.json()["id"]
    
    # 9. Verify ticket was created with correct sequence number
    ticket_get_response = client.get(f"/api/v1/tickets/{ticket_id}")
    assert ticket_get_response.status_code == 200
    ticket_data_retrieved = ticket_get_response.json()
    assert ticket_data_retrieved["sequence_num"] == 1
    assert ticket_data_retrieved["project_id"] == project_id
    
    # 10. List tickets for project
    tickets_list_response = client.get(f"/api/v1/projects/{project_id}/tickets")
    assert tickets_list_response.status_code == 200
    tickets_list = tickets_list_response.json()
    assert tickets_list["total"] == 1
    
    # 11. Update ticket status
    ticket_update_data = {"status": "in-progress"}
    ticket_update_response = client.patch(f"/api/v1/tickets/{ticket_id}", json=ticket_update_data)
    assert ticket_update_response.status_code == 200
    assert ticket_update_response.json()["status"] == "in-progress"

