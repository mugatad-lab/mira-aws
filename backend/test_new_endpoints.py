"""Test script for new API endpoints."""

import httpx
import json
from pathlib import Path

BASE_URL = "http://localhost:8000/api/v1"
HEADERS = {"X-Run-Id": "test-run-new-endpoints"}

def print_test(name: str):
    """Print test section header."""
    print(f"\n{'='*60}")
    print(f"Testing: {name}")
    print('='*60)

def print_result(method: str, url: str, status: int, data: dict = None):
    """Print test result."""
    status_emoji = "✅" if 200 <= status < 300 else "❌"
    print(f"{status_emoji} {method} {url} -> {status}")
    if data and status < 300:
        print(f"   Response: {json.dumps(data, indent=2)[:200]}...")

def test_linked_work_items():
    """Test linked work items endpoints."""
    print_test("Linked Work Items")
    
    with httpx.Client(base_url=BASE_URL, headers=HEADERS) as client:
        # Create a link
        response = client.post("/linked-work-items", json={
            "source_ticket_id": 1,
            "target_ticket_id": 2,
            "link_type": "blocks"
        })
        print_result("POST", "/linked-work-items", response.status_code, 
        response.json() if response.status_code == 201 else None)
        
        if response.status_code == 201:
            link_id = response.json()["id"]
            
            # Get the link
            response = client.get(f"/linked-work-items/{link_id}")
            print_result("GET", f"/linked-work-items/{link_id}", response.status_code,
            response.json() if response.status_code == 200 else None)
            
            # List links for ticket
            response = client.get("/tickets/1/linked-work-items")
            print_result("GET", "/tickets/1/linked-work-items", response.status_code,
                        response.json() if response.status_code == 200 else None)
            
            # Update link
            response = client.patch(f"/linked-work-items/{link_id}", json={
                "link_type": "relates to"
            })
            print_result("PATCH", f"/linked-work-items/{link_id}", response.status_code)
            
            # Delete link
            response = client.delete(f"/linked-work-items/{link_id}")
            print_result("DELETE", f"/linked-work-items/{link_id}", response.status_code)

def test_child_work_items():
    """Test child work items endpoints."""
    print_test("Child Work Items")
    
    with httpx.Client(base_url=BASE_URL, headers=HEADERS) as client:
        # Create a child relationship
        response = client.post("/child-work-items", json={
            "parent_ticket_id": 1,
            "child_ticket_id": 3,
            "order": 0
        })
        print_result("POST", "/child-work-items", response.status_code,
                    response.json() if response.status_code == 201 else None)
        
        if response.status_code == 201:
            child_id = response.json()["id"]
            
            # Get children of ticket
            response = client.get("/tickets/1/children")
            print_result("GET", "/tickets/1/children", response.status_code,
                        response.json() if response.status_code == 200 else None)
            
            # Get parents of ticket
            response = client.get("/tickets/3/parents")
            print_result("GET", "/tickets/3/parents", response.status_code,
                        response.json() if response.status_code == 200 else None)
            
            # Update order
            response = client.patch(f"/child-work-items/{child_id}", json={
                "order": 1
            })
            print_result("PATCH", f"/child-work-items/{child_id}", response.status_code)
            
            # Delete child relationship
            response = client.delete(f"/child-work-items/{child_id}")
            print_result("DELETE", f"/child-work-items/{child_id}", response.status_code)

def test_web_links():
    """Test web links endpoints."""
    print_test("Web Links")
    
    with httpx.Client(base_url=BASE_URL, headers=HEADERS) as client:
        # Create a web link
        response = client.post("/web-links", json={
            "ticket_id": 1,
            "url": "https://github.com/example/repo",
            "title": "GitHub Repository",
            "description": "Main repository for the project"
        })
        print_result("POST", "/web-links", response.status_code,
                    response.json() if response.status_code == 201 else None)
        
        if response.status_code == 201:
            link_id = response.json()["id"]
            
            # Get web links for ticket
            response = client.get("/tickets/1/web-links")
            print_result("GET", "/tickets/1/web-links", response.status_code,
                        response.json() if response.status_code == 200 else None)
            
            # Update web link
            response = client.patch(f"/web-links/{link_id}", json={
                "title": "Updated Repository Link"
            })
            print_result("PATCH", f"/web-links/{link_id}", response.status_code)
            
            # Delete web link
            response = client.delete(f"/web-links/{link_id}")
            print_result("DELETE", f"/web-links/{link_id}", response.status_code)

def test_attachments():
    """Test attachments endpoints."""
    print_test("Attachments")
    
    with httpx.Client(base_url=BASE_URL, headers=HEADERS) as client:
        # Create attachment record (without actual file)
        response = client.post("/attachments", json={
            "ticket_id": 1,
            "filename": "test_document.pdf",
            "file_path": "/uploads/test_document.pdf",
            "file_size": 1024,
            "mime_type": "application/pdf",
            "uploaded_by_id": 1
        })
        print_result("POST", "/attachments", response.status_code,
                    response.json() if response.status_code == 201 else None)
        
        if response.status_code == 201:
            attachment_id = response.json()["id"]
            
            # Get attachments for ticket
            response = client.get("/tickets/1/attachments")
            print_result("GET", "/tickets/1/attachments", response.status_code,
                        response.json() if response.status_code == 200 else None)
            
            # Update attachment
            response = client.patch(f"/attachments/{attachment_id}", json={
                "filename": "updated_document.pdf"
            })
            print_result("PATCH", f"/attachments/{attachment_id}", response.status_code)
            
            # Delete attachment
            response = client.delete(f"/attachments/{attachment_id}")
            print_result("DELETE", f"/attachments/{attachment_id}", response.status_code)

def test_forms():
    """Test forms endpoints."""
    print_test("Forms")
    
    with httpx.Client(base_url=BASE_URL, headers=HEADERS) as client:
        # Create a form
        response = client.post("/forms", json={
            "title": "Bug Report Form",
            "description": "Form for reporting bugs",
            "schema": {
                "fields": [
                    {
                        "name": "severity",
                        "type": "select",
                        "label": "Severity",
                        "options": ["low", "medium", "high", "critical"],
                        "required": True
                    },
                    {
                        "name": "description",
                        "type": "textarea",
                        "label": "Description",
                        "required": True
                    }
                ]
            },
            "is_active": True,
            "project_id": 1,
            "created_by_id": 1
        })
        print_result("POST", "/forms", response.status_code,
                    response.json() if response.status_code == 201 else None)
        
        if response.status_code == 201:
            form_id = response.json()["id"]
            
            # Get form
            response = client.get(f"/forms/{form_id}")
            print_result("GET", f"/forms/{form_id}", response.status_code,
                        response.json() if response.status_code == 200 else None)
            
            # Submit form
            response = client.post("/form-submissions", json={
                "form_id": form_id,
                "data": {
                    "severity": "high",
                    "description": "Application crashes on startup"
                },
                "submitted_by_id": 1,
                "ticket_id": 1
            })
            print_result("POST", "/form-submissions", response.status_code,
                        response.json() if response.status_code == 201 else None)
            
            if response.status_code == 201:
                submission_id = response.json()["id"]
                
                # Get submissions for form
                response = client.get(f"/forms/{form_id}/submissions")
                print_result("GET", f"/forms/{form_id}/submissions", response.status_code,
                            response.json() if response.status_code == 200 else None)
                
                # Delete submission
                response = client.delete(f"/form-submissions/{submission_id}")
                print_result("DELETE", f"/form-submissions/{submission_id}", response.status_code)
            
            # Update form
            response = client.patch(f"/forms/{form_id}", json={
                "is_active": False
            })
            print_result("PATCH", f"/forms/{form_id}", response.status_code)
            
            # Delete form
            response = client.delete(f"/forms/{form_id}")
            print_result("DELETE", f"/forms/{form_id}", response.status_code)

def main():
    """Run all tests."""
    print("\n" + "="*60)
    print("Starting API Tests for New Endpoints")
    print("="*60)
    print(f"Base URL: {BASE_URL}")
    print(f"Run ID: {HEADERS['X-Run-Id']}")
    
    try:
        test_linked_work_items()
        test_child_work_items()
        test_web_links()
        test_attachments()
        test_forms()
        
        print("\n" + "="*60)
        print("✅ All tests completed!")
        print("="*60 + "\n")
    except Exception as e:
        print(f"\n❌ Error during testing: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    main()
