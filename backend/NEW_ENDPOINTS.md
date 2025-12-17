# New API Endpoints Documentation

This document describes the new API endpoints added to support linked work items, child work items, web links, attachments, and forms.

## Base URL

All endpoints are prefixed with `/api/v1`

## 1. Linked Work Items

Endpoints for managing relationships between tickets (e.g., "blocks", "relates to", "duplicates").

### Endpoints

- `GET /api/v1/linked-work-items` - List all linked work items with optional filters
  - Query params: `ticketId`, `sourceTicketId`, `targetTicketId`, `linkType`, `skip`, `limit`
  
- `GET /api/v1/linked-work-items/{link_id}` - Get a specific linked work item
  
- `GET /api/v1/tickets/{ticket_id}/linked-work-items` - Get all links for a ticket
  
- `POST /api/v1/linked-work-items` - Create a new link between tickets
  - Body: `{ "source_ticket_id": 1, "target_ticket_id": 2, "link_type": "blocks" }`
  
- `PATCH /api/v1/linked-work-items/{link_id}` - Update a linked work item
  - Body: `{ "link_type": "relates to" }`
  
- `DELETE /api/v1/linked-work-items/{link_id}` - Delete a linked work item

### Link Types
Common link types include:
- `blocks` - Source ticket blocks the target ticket
- `is blocked by` - Source ticket is blocked by the target
- `relates to` - General relationship
- `duplicates` - Source duplicates the target
- `is duplicated by` - Source is duplicated by the target

## 2. Child Work Items

Endpoints for managing parent-child relationships between tickets.

### Endpoints

- `GET /api/v1/child-work-items` - List all child work items with optional filters
  - Query params: `parentTicketId`, `childTicketId`, `skip`, `limit`
  
- `GET /api/v1/child-work-items/{child_item_id}` - Get a specific child work item
  
- `GET /api/v1/tickets/{ticket_id}/children` - Get all children of a ticket
  
- `GET /api/v1/tickets/{ticket_id}/parents` - Get all parents of a ticket
  
- `POST /api/v1/child-work-items` - Create a parent-child relationship
  - Body: `{ "parent_ticket_id": 1, "child_ticket_id": 2, "order": 0 }`
  
- `PATCH /api/v1/child-work-items/{child_item_id}` - Update a child work item
  - Body: `{ "order": 1 }`
  
- `DELETE /api/v1/child-work-items/{child_item_id}` - Delete a child work item

## 3. Web Links

Endpoints for managing external web links associated with tickets.

### Endpoints

- `GET /api/v1/web-links` - List all web links with optional filters
  - Query params: `ticketId`, `skip`, `limit`
  
- `GET /api/v1/web-links/{link_id}` - Get a specific web link
  
- `GET /api/v1/tickets/{ticket_id}/web-links` - Get all web links for a ticket
  
- `POST /api/v1/web-links` - Create a new web link
  - Body: `{ "ticket_id": 1, "url": "https://example.com", "title": "Example", "description": "Optional description" }`
  
- `PATCH /api/v1/web-links/{link_id}` - Update a web link
  - Body: `{ "title": "New Title", "url": "https://newurl.com" }`
  
- `DELETE /api/v1/web-links/{link_id}` - Delete a web link

## 4. Attachments

Endpoints for managing file attachments associated with tickets.

### Endpoints

- `GET /api/v1/attachments` - List all attachments with optional filters
  - Query params: `ticketId`, `skip`, `limit`
  
- `GET /api/v1/attachments/{attachment_id}` - Get a specific attachment
  
- `GET /api/v1/tickets/{ticket_id}/attachments` - Get all attachments for a ticket
  
- `POST /api/v1/attachments/upload` - Upload a new attachment
  - Content-Type: `multipart/form-data`
  - Form fields:
    - `ticket_id` (int, required)
    - `uploaded_by_id` (int, required)
    - `file` (file, required)
  
- `POST /api/v1/attachments` - Create an attachment record without uploading
  - Body: `{ "ticket_id": 1, "filename": "doc.pdf", "file_path": "/path/to/file", "file_size": 1024, "mime_type": "application/pdf", "uploaded_by_id": 1 }`
  
- `PATCH /api/v1/attachments/{attachment_id}` - Update an attachment
  - Body: `{ "filename": "new_name.pdf" }`
  
- `DELETE /api/v1/attachments/{attachment_id}` - Delete an attachment (and file)

### File Storage

- Attachments are stored in `uploads/attachments/` directory
- Files are automatically named with ticket ID prefix to avoid conflicts
- Duplicate filenames are automatically handled with counters

## 5. Forms

Endpoints for managing custom forms and form submissions.

### Form Endpoints

- `GET /api/v1/forms` - List all forms with optional filters
  - Query params: `projectId`, `isActive`, `skip`, `limit`
  
- `GET /api/v1/forms/{form_id}` - Get a specific form
  
- `POST /api/v1/forms` - Create a new form
  - Body: 
    ```json
    {
      "title": "Bug Report Form",
      "description": "Form for reporting bugs",
      "schema": {
        "fields": [
          {
            "name": "severity",
            "type": "select",
            "label": "Severity",
            "options": ["low", "medium", "high", "critical"],
            "required": true
          },
          {
            "name": "description",
            "type": "textarea",
            "label": "Description",
            "required": true
          }
        ]
      },
      "is_active": true,
      "project_id": 1,
      "created_by_id": 1
    }
    ```
  - Note: The `schema` field is used in the API but stored as `form_schema` internally
  
- `PATCH /api/v1/forms/{form_id}` - Update a form
  - Body: `{ "is_active": false }` (or any other field)
  
- `DELETE /api/v1/forms/{form_id}` - Delete a form

### Form Submission Endpoints

- `GET /api/v1/form-submissions` - List all form submissions with optional filters
  - Query params: `formId`, `ticketId`, `submittedById`, `skip`, `limit`
  
- `GET /api/v1/form-submissions/{submission_id}` - Get a specific submission
  
- `GET /api/v1/forms/{form_id}/submissions` - Get all submissions for a form
  
- `POST /api/v1/form-submissions` - Submit a form
  - Body: 
    ```json
    {
      "form_id": 1,
      "data": {
        "severity": "high",
        "description": "Application crashes on startup"
      },
      "submitted_by_id": 1,
      "ticket_id": 42
    }
    ```
  
- `DELETE /api/v1/form-submissions/{submission_id}` - Delete a form submission

## Database Schema

All new tables are automatically created when the seed database is initialized:

- `linked_work_items` - Stores links between tickets
- `child_work_items` - Stores parent-child relationships
- `web_links` - Stores external links
- `attachments` - Stores file attachment metadata
- `forms` - Stores form definitions
- `form_submissions` - Stores form submission data

## Testing with cURL

### Create a Linked Work Item
```bash
curl -X POST http://localhost:8000/api/v1/linked-work-items \
  -H "Content-Type: application/json" \
  -H "X-Run-Id: test-run" \
  -d '{"source_ticket_id": 1, "target_ticket_id": 2, "link_type": "blocks"}'
```

### Upload an Attachment
```bash
curl -X POST http://localhost:8000/api/v1/attachments/upload \
  -H "X-Run-Id: test-run" \
  -F "ticket_id=1" \
  -F "uploaded_by_id=1" \
  -F "file=@/path/to/your/file.pdf"
```

### Create a Form
```bash
curl -X POST http://localhost:8000/api/v1/forms \
  -H "Content-Type: application/json" \
  -H "X-Run-Id: test-run" \
  -d '{
    "title": "Feedback Form",
    "description": "Collect user feedback",
    "schema": {"fields": [{"name": "rating", "type": "number"}]},
    "is_active": true
  }'
```

### Submit a Form
```bash
curl -X POST http://localhost:8000/api/v1/form-submissions \
  -H "Content-Type: application/json" \
  -H "X-Run-Id: test-run" \
  -d '{"form_id": 1, "data": {"rating": 5}, "submitted_by_id": 1}'
```

## Error Handling

All endpoints return appropriate HTTP status codes:
- `200 OK` - Successful GET, PATCH requests
- `201 Created` - Successful POST requests
- `204 No Content` - Successful DELETE requests
- `400 Bad Request` - Invalid input data
- `404 Not Found` - Resource not found
- `500 Internal Server Error` - Server errors

Error responses include a detail message:
```json
{
  "detail": "Ticket not found"
}
```
