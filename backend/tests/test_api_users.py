"""Tests for Users API."""

import pytest


def test_create_user(client_with_run_id):
    """Test creating a user."""
    user_data = {
        "email": "test@example.com",
        "display_name": "Test User",
        "role": "member",
    }
    
    response = client_with_run_id.post("/api/v1/users", json=user_data)
    assert response.status_code == 201
    
    data = response.json()
    assert data["email"] == user_data["email"]
    assert data["display_name"] == user_data["display_name"]
    assert "id" in data
    assert "created_at" in data


def test_list_users(client_with_run_id):
    """Test listing users."""
    # Create a user first
    user_data = {
        "email": "list@example.com",
        "display_name": "List User",
    }
    client_with_run_id.post("/api/v1/users", json=user_data)
    
    # List users
    response = client_with_run_id.get("/api/v1/users")
    assert response.status_code == 200
    
    data = response.json()
    assert "users" in data
    assert "total" in data
    assert data["total"] >= 1


def test_get_user(client_with_run_id):
    """Test getting a single user."""
    # Create a user
    user_data = {
        "email": "get@example.com",
        "display_name": "Get User",
    }
    create_response = client_with_run_id.post("/api/v1/users", json=user_data)
    user_id = create_response.json()["id"]
    
    # Get the user
    response = client_with_run_id.get(f"/api/v1/users/{user_id}")
    assert response.status_code == 200
    
    data = response.json()
    assert data["id"] == user_id
    assert data["email"] == user_data["email"]


def test_update_user(client_with_run_id):
    """Test updating a user."""
    # Create a user
    user_data = {
        "email": "update@example.com",
        "display_name": "Original Name",
    }
    create_response = client_with_run_id.post("/api/v1/users", json=user_data)
    user_id = create_response.json()["id"]
    
    # Update the user
    update_data = {"display_name": "Updated Name"}
    response = client_with_run_id.patch(f"/api/v1/users/{user_id}", json=update_data)
    assert response.status_code == 200
    
    data = response.json()
    assert data["display_name"] == "Updated Name"


def test_delete_user(client_with_run_id):
    """Test deleting a user."""
    # Create a user
    user_data = {
        "email": "delete@example.com",
        "display_name": "Delete User",
    }
    create_response = client_with_run_id.post("/api/v1/users", json=user_data)
    user_id = create_response.json()["id"]
    
    # Delete the user
    response = client_with_run_id.delete(f"/api/v1/users/{user_id}")
    assert response.status_code == 204
    
    # Verify user is gone
    get_response = client_with_run_id.get(f"/api/v1/users/{user_id}")
    assert get_response.status_code == 404


def test_run_id_isolation_users():
    """Test that users created in one run_id are not visible in another.
    
    Note: This test uses real run_id isolation (not the test client fixture)
    to verify that different run_ids actually get different databases.
    """
    from fastapi.testclient import TestClient
    from app.main import app
    
    # Create client without test database override
    with TestClient(app) as client:
        # Create user in run_id_1
        client.headers["X-Run-ID"] = "isolation-test-1"
        user_data = {
            "email": "isolation1@example.com",
            "display_name": "Isolation User 1",
        }
        response1 = client.post("/api/v1/users", json=user_data)
        assert response1.status_code == 201
        user_id = response1.json()["id"]
        
        # Switch to run_id_2
        client.headers["X-Run-ID"] = "isolation-test-2"
        
        # Try to get the user from run_id_1 - should not exist
        response2 = client.get(f"/api/v1/users/{user_id}")
        assert response2.status_code == 404
        
        # List users in run_id_2 - should be empty
        response3 = client.get("/api/v1/users")
        assert response3.status_code == 200
        assert response3.json()["total"] == 0

