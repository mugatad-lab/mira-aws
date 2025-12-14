# MIRA REST API Contract

This document describes the REST API endpoints for the MIRA project management application.

**Base URL**: `/api/v1`

---

## Table of Contents

- [Tickets API](#tickets-api)
- [Projects API](#projects-api)
- [Teams API](#teams-api)
- [Users API](#users-api)
- [Boards API](#boards-api)
- [Sprints API](#sprints-api)
- [Backlogs API](#backlogs-api)
- [Labels API](#labels-api)
- [Statuses API](#statuses-api)
- [Comments API](#comments-api)
- [Epics API](#epics-api)
- [Forms API](#forms-api)
- [Pages API](#pages-api)
- [Work Logs API](#work-logs-api)
- [Attachments API](#attachments-api)
- [History API](#history-api)
- [Search API](#search-api)
- [Common Types](#common-types)

---

## Tickets API

### List Tickets

**GET** `/api/v1/tickets`

**Query Parameters**:

- `projectId` (optional): Filter by project
- `sprintId` (optional): Filter by sprint
- `status` (optional): Filter by status
- `assigneeId` (optional): Filter by assignee

**Response** `200 OK`:

{

"tickets": \[

    {

      "id": "TICKET-123",

      "title": "Implement user authentication",

      "description": "Add OAuth2 support",

      "type": "task",

      "status": "in-progress",

      "priority": "High",

      "assignee": {

        "id": "USR-1",

        "name": "John Doe",

        "email": "john@example.com"

      },

      "reporter": {

        "id": "USR-2",

        "name": "Jane Smith",

        "email": "jane@example.com"

      },

      "projectId": "PRJ-1",

      "boardId": "BRD-1",

      "sprintId": "SPR-5",

      "storyPoints": 5,

      "labels": \[

        {

          "id": "LBL-1",

          "name": "backend",

          "color": "\#3b82f6"

        }

      \],

      "createdAt": "2024-01-01T10:00:00Z",

      "updatedAt": "2024-01-02T14:30:00Z"

    }

\],

"total": 1

}

---

### Get Ticket

**GET** `/api/v1/tickets/{ticketId}`

**Response** `200 OK`:

{

"id": "TICKET-123",

"title": "Implement user authentication",

"description": "Add OAuth2 support",

"type": "task",

"status": "in-progress",

"priority": "High",

"assignee": {

    "id": "USR-1",

    "name": "John Doe",

    "email": "john@example.com",

    "avatar": "https://...",

    "initials": "JD"

},

"reporter": {

    "id": "USR-2",

    "name": "Jane Smith",

    "email": "jane@example.com"

},

"projectId": "PRJ-1",

"boardId": "BRD-1",

"sprintId": "SPR-5",

"parentId": null,

"subtasks": \["TICKET-124", "TICKET-125"\],

"storyPoints": 5,

"dueDate": "2024-01-15T23:59:59Z",

"startDate": "2024-01-01T00:00:00Z",

"timeSpent": 120,

"timeEstimate": 300,

"labels": \[\],

"watchers": \[\],

"votes": \[\],

"webLinks": \[\],

"attachments": \[\],

"linkedWorkItems": \[\],

"comments": \[\],

"isArchived": false,

"createdAt": "2024-01-01T10:00:00Z",

"updatedAt": "2024-01-02T14:30:00Z"

}

---

### Create Ticket

**POST** `/api/v1/tickets`

**Request Body**:

{

"title": "Implement user authentication",

"description": "Add OAuth2 support",

"type": "task",

"priority": "High",

"assigneeId": "USR-1",

"reporterId": "USR-2",

"projectId": "PRJ-1",

"boardId": "BRD-1",

"sprintId": "SPR-5",

"parentId": null,

"storyPoints": 5,

"dueDate": "2024-01-15T23:59:59Z",

"startDate": "2024-01-01T00:00:00Z",

"labelIds": \["LBL-1", "LBL-2"\]

}

**Response** `201 Created`:

{

"id": "TICKET-123",

"title": "Implement user authentication",

"description": "Add OAuth2 support",

"type": "task",

"status": "todo",

"priority": "High",

"assignee": { "id": "USR-1", "name": "John Doe" },

"reporter": { "id": "USR-2", "name": "Jane Smith" },

"projectId": "PRJ-1",

"boardId": "BRD-1",

"sprintId": "SPR-5",

"storyPoints": 5,

"createdAt": "2024-01-01T10:00:00Z",

"updatedAt": "2024-01-01T10:00:00Z"

}

---

### Update Ticket

**PATCH** `/api/v1/tickets/{ticketId}`

**Request Body**:

{

"title": "Updated title",

"priority": "Highest",

"status": "in-progress",

"assigneeId": "USR-3"

}

**Response** `200 OK`:

{

"id": "TICKET-123",

"title": "Updated title",

"priority": "Highest",

"status": "in-progress",

"updatedAt": "2024-01-02T14:30:00Z"

}

---

### Delete Ticket

**DELETE** `/api/v1/tickets/{ticketId}`

**Response** `204 No Content`

---

### Assign Ticket

**POST** `/api/v1/tickets/{ticketId}/assign`

**Request Body**:

{

"assigneeId": "USR-1"

}

**Response** `200 OK`:

{

"id": "TICKET-123",

"assignee": {

    "id": "USR-1",

    "name": "John Doe",

    "email": "john@example.com"

},

"updatedAt": "2024-01-02T14:30:00Z"

}

---

### Unassign Ticket

**DELETE** `/api/v1/tickets/{ticketId}/assign`

**Response** `200 OK`:

{

"id": "TICKET-123",

"assignee": null,

"updatedAt": "2024-01-02T14:30:00Z"

}

---

### Add Label to Ticket

**POST** `/api/v1/tickets/{ticketId}/labels`

**Request Body**:

{

"labelId": "LBL-1"

}

**Response** `200 OK`:

{

"id": "TICKET-123",

"labels": \[

    {

      "id": "LBL-1",

      "name": "urgent",

      "color": "\#ff0000"

    }

\]

}

---

### Remove Label from Ticket

**DELETE** `/api/v1/tickets/{ticketId}/labels/{labelId}`

**Response** `204 No Content`

---

### Add Watcher to Ticket

**POST** `/api/v1/tickets/{ticketId}/watchers`

**Request Body**:

{

"userId": "USR-3"

}

**Response** `200 OK`:

{

"id": "TICKET-123",

"watchers": \[

    {

      "id": "USR-3",

      "name": "Bob Johnson",

      "email": "bob@example.com"

    }

\]

}

---

### Remove Watcher from Ticket

**DELETE** `/api/v1/tickets/{ticketId}/watchers/{userId}`

**Response** `204 No Content`

---

### Move Ticket to Sprint

**PATCH** `/api/v1/tickets/{ticketId}/sprint`

**Request Body**:

{

"sprintId": "SPR-5"

}

**Response** `200 OK`:

{

"id": "TICKET-123",

"sprintId": "SPR-5",

"updatedAt": "2024-01-02T14:30:00Z"

}

---

### Remove Ticket from Sprint

**DELETE** `/api/v1/tickets/{ticketId}/sprint`

**Response** `200 OK`:

{

"id": "TICKET-123",

"sprintId": null,

"updatedAt": "2024-01-02T14:30:00Z"

}

---

### Assign Ticket to Epic

**PATCH** `/api/v1/tickets/{ticketId}/epic`

**Request Body**:

{

"epicId": "EPC-1"

}

**Response** `200 OK`:

{

"id": "TICKET-123",

"epicId": "EPC-1",

"updatedAt": "2024-01-02T14:30:00Z"

}

---

### Add Web Link to Ticket

**POST** `/api/v1/tickets/{ticketId}/weblinks`

**Request Body**:

{

"url": "<https://docs.example.com/spec>",

"description": "Feature specification"

}

**Response** `201 Created`:

{

"id": "WL-1",

"url": "<https://docs.example.com/spec>",

"description": "Feature specification",

"ticketId": "TICKET-123",

"createdAt": "2024-01-02T14:30:00Z"

}

---

### Vote on Ticket

**POST** `/api/v1/tickets/{ticketId}/votes`

**Response** `201 Created`:

{

"id": "VOTE-1",

"user": {

    "id": "USR-1",

    "name": "John Doe"

},

"ticketId": "TICKET-123",

"createdAt": "2024-01-02T14:30:00Z"

}

---

### Remove Vote from Ticket

**DELETE** `/api/v1/tickets/{ticketId}/votes`

**Response** `204 No Content`

---

## Projects API

### Project Access Levels

Projects support three access levels that control who can view and edit project content:

| Access Level | Value       | Description                                                                                                                                           |
| ------------ | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Private**  | `"private"` | Only admins and people added to the project can search for, view, create, or edit its issues.                                                         |
| **Limited**  | `"limited"` | Anyone with access to the Mira site can search for, view, and comment on project issues. Only people added to the project can create and edit issues. |
| **Open**     | `"open"`    | Anyone with access to the Mira site can search for, view, create, and edit project issues. (Default)                                                  |

---

### List Projects

**GET** `/api/v1/projects`

**Query Parameters**:

- `isActive` (optional): Filter by active status

**Response** `200 OK`:

{

"projects": \[

    {

      "id": "PRJ-1",

      "name": "E-Commerce Platform",

      "key": "ECOM",

      "description": "Online shopping platform",

      "isActive": true,

      "category": "software",

      "lead": {

        "id": "USR-1",

        "name": "John Doe"

      },

      "memberCount": 5,

      "ticketCount": 25,

      "createdAt": "2024-01-01T10:00:00Z",

      "updatedAt": "2024-01-02T14:30:00Z"

    }

\],

"total": 1

}

---

### Get Project

**GET** `/api/v1/projects/{projectId}`

**Response** `200 OK`:

{

"id": "PRJ-1",

"name": "E-Commerce Platform",

"key": "ECOM",

"description": "Online shopping platform",

"isActive": true,

"access": "open", // "open" | "limited" | "private"

"category": "software",

"lead": {

    "id": "USR-1",

    "name": "John Doe",

    "email": "john@example.com"

},

"members": \[

    {

      "id": "USR-1",

      "name": "John Doe",

      "email": "john@example.com",

      "role": "admin"

    }

\],

"boards": \[

    {

      "id": "BRD-1",

      "name": "Main Board"

    }

\],

"sprints": \[\],

"iconUrl": null,

"createdAt": "2024-01-01T10:00:00Z",

"updatedAt": "2024-01-02T14:30:00Z"

}

---

### Create Project

**POST** `/api/v1/projects`

**Request Body**:

{

"name": "E-Commerce Platform",

"key": "ECOM",

"description": "Online shopping platform",

"category": "software",

"leadId": "USR-1",

"memberIds": \["USR-1", "USR-2", "USR-3"\]

}

**Response** `201 Created`:

{

"id": "PRJ-1",

"name": "E-Commerce Platform",

"key": "ECOM",

"description": "Online shopping platform",

"isActive": true,

"category": "software",

"lead": {

    "id": "USR-1",

    "name": "John Doe"

},

"members": \[\],

"boards": \[

    {

      "id": "BRD-1",

      "name": "E-Commerce Platform Board"

    }

\],

"createdAt": "2024-01-01T10:00:00Z",

"updatedAt": "2024-01-01T10:00:00Z"

}

---

### Update Project

**PATCH** `/api/v1/projects/{projectId}`

**Headers** (required for changing access level):

| Header      | Description                                                                       |
| ----------- | --------------------------------------------------------------------------------- |
| `X-User-Id` | The ID of the user making the request. Required when changing the `access` field. |

**Authorization**:

- Changing the `access` field requires the user to be a **project admin**.
- Other fields (name, description, category) can be updated without admin privileges.

**Request Body**:

{

"name": "Updated Project Name",

"description": "New description",

"access": "private", // Valid values: "open", "limited", "private"

"category": "business"

}

**Response** `200 OK`:

{

"id": "PRJ-1",

"name": "Updated Project Name",

"description": "New description",

"access": "private",

"category": "business",

"updatedAt": "2024-01-02T14:30:00Z"

}

**Error Responses**:

- `401 Unauthorized`: X-User-Id header not provided when trying to change access level
- `403 Forbidden`: User is not a project admin (when trying to change access level)

---

### Delete Project

**DELETE** `/api/v1/projects/{projectId}`

**Response** `204 No Content`

---

### Add Member to Project

**POST** `/api/v1/projects/{projectId}/members`

**Request Body**:

{

"userId": "USR-3",

"role": "member"

}

**Response** `201 Created`:

{

"id": "USR-3",

"name": "Bob Johnson",

"email": "<bob@example.com>",

"role": "member",

"addedAt": "2024-01-02T14:30:00Z"

}

---

### Remove Member from Project

**DELETE** `/api/v1/projects/{projectId}/members/{userId}`

**Response** `204 No Content`

---

### Update Member Role

**PATCH** `/api/v1/projects/{projectId}/members/{userId}`

**Request Body**:

{

"role": "admin"

}

**Response** `200 OK`:

{

"id": "USR-3",

"name": "Bob Johnson",

"role": "admin",

"updatedAt": "2024-01-02T14:30:00Z"

}

---

## Teams API

### List Teams

**GET** `/api/v1/teams`

**Response** `200 OK`:

{

"teams": \[

    {

      "id": "TEAM-1",

      "name": "Backend Team",

      "description": "Server-side development team",

      "memberCount": 3,

      "projectCount": 2,

      "createdAt": "2024-01-01T10:00:00Z",

      "updatedAt": "2024-01-02T14:30:00Z"

    }

\],

"total": 1

}

---

### Get Team

**GET** `/api/v1/teams/{teamId}`

**Response** `200 OK`:

{

"id": "TEAM-1",

"name": "Backend Team",

"description": "Server-side development team",

"members": \[

    {

      "id": "USR-1",

      "name": "John Doe",

      "email": "john@example.com"

    }

\],

"projects": \[

    {

      "id": "PRJ-1",

      "name": "E-Commerce Platform"

    }

\],

"tickets": \[\],

"createdAt": "2024-01-01T10:00:00Z",

"updatedAt": "2024-01-02T14:30:00Z"

}

---

### Create Team

**POST** `/api/v1/teams`

**Request Body**:

{

"name": "Backend Team",

"description": "Server-side development team",

"memberIds": \["USR-1", "USR-2", "USR-3"\],

"projectIds": \["PRJ-1", "PRJ-2"\]

}

**Response** `201 Created`:

{

"id": "TEAM-1",

"name": "Backend Team",

"description": "Server-side development team",

"members": \[\],

"projects": \[\],

"createdAt": "2024-01-01T10:00:00Z",

"updatedAt": "2024-01-01T10:00:00Z"

}

---

### Update Team

**PATCH** `/api/v1/teams/{teamId}`

**Request Body**:

{

"name": "Senior Backend Team",

"description": "Updated description"

}

**Response** `200 OK`:

{

"id": "TEAM-1",

"name": "Senior Backend Team",

"description": "Updated description",

"updatedAt": "2024-01-02T14:30:00Z"

}

---

### Delete Team

**DELETE** `/api/v1/teams/{teamId}`

**Response** `204 No Content`

---

### Add Member to Team

**POST** `/api/v1/teams/{teamId}/members`

**Request Body**:

{

"userId": "USR-4"

}

**Response** `201 Created`:

{

"id": "USR-4",

"name": "Alice Brown",

"email": "<alice@example.com>",

"addedAt": "2024-01-02T14:30:00Z"

}

---

### Remove Member from Team

**DELETE** `/api/v1/teams/{teamId}/members/{userId}`

**Response** `204 No Content`

---

### Add Project to Team

**POST** `/api/v1/teams/{teamId}/projects`

**Request Body**:

{

"projectId": "PRJ-3"

}

**Response** `201 Created`:

{

"id": "PRJ-3",

"name": "Mobile App",

"addedAt": "2024-01-02T14:30:00Z"

}

---

### Remove Project from Team

**DELETE** `/api/v1/teams/{teamId}/projects/{projectId}`

**Response** `204 No Content`

---

## Users API

### List Users

**GET** `/api/v1/users`

**Query Parameters**:

- `isActive` (optional): Filter by active status
- `role` (optional): Filter by role

**Response** `200 OK`:

{

"users": \[

    {

      "id": "USR-1",

      "name": "John Doe",

      "email": "john@example.com",

      "avatar": "https://...",

      "initials": "JD",

      "role": "member",

      "isActive": true,

      "lastLoginAt": "2024-01-02T14:00:00Z",

      "createdAt": "2024-01-01T10:00:00Z",

      "updatedAt": "2024-01-02T14:30:00Z"

    }

\],

"total": 1

}

---

### Get User

**GET** `/api/v1/users/{userId}`

**Response** `200 OK`:

{

"id": "USR-1",

"name": "John Doe",

"email": "<john@example.com>",

"avatar": "https://...",

"initials": "JD",

"role": "member",

"isActive": true,

"lastLoginAt": "2024-01-02T14:00:00Z",

"createdAt": "2024-01-01T10:00:00Z",

"updatedAt": "2024-01-02T14:30:00Z"

}

---

### Create User

**POST** `/api/v1/users`

**Request Body**:

{

"name": "John Doe",

"email": "<john@example.com>",

"role": "member",

"avatar": "https://..."

}

**Response** `201 Created`:

{

"id": "USR-1",

"name": "John Doe",

"email": "<john@example.com>",

"avatar": "https://...",

"initials": "JD",

"role": "member",

"isActive": true,

"createdAt": "2024-01-01T10:00:00Z",

"updatedAt": "2024-01-01T10:00:00Z"

}

---

### Update User

**PATCH** `/api/v1/users/{userId}`

**Request Body**:

{

"name": "John Smith",

"role": "admin",

"isActive": false

}

**Response** `200 OK`:

{

"id": "USR-1",

"name": "John Smith",

"role": "admin",

"isActive": false,

"updatedAt": "2024-01-02T14:30:00Z"

}

---

### Delete User

**DELETE** `/api/v1/users/{userId}`

**Response** `204 No Content`

---

## Boards API

### List Boards

**GET** `/api/v1/boards`

**Query Parameters**:

- `projectId` (optional): Filter by project

**Response** `200 OK`:

{

"boards": \[

    {

      "id": "BRD-1",

      "name": "Sprint Board",

      "projectId": "PRJ-1",

      "description": "Main development board",

      "type": "scrum",

      "columnCount": 4,

      "activeSprintCount": 1,

      "createdAt": "2024-01-01T10:00:00Z",

      "updatedAt": "2024-01-02T14:30:00Z"

    }

\],

"total": 1

}

---

### Get Board

**GET** `/api/v1/boards/{boardId}`

**Response** `200 OK`:

{

"id": "BRD-1",

"name": "Sprint Board",

"projectId": "PRJ-1",

"description": "Main development board",

"type": "scrum",

"activeSprints": \[

    {

      "id": "SPR-5",

      "name": "Sprint 23",

      "status": "in-progress"

    }

\],

"boardColumns": \[

    {

      "id": "COL-1",

      "name": "To Do",

      "type": "todo"

    },

    {

      "id": "COL-2",

      "name": "In Progress",

      "type": "in-progress"

    },

    {

      "id": "COL-3",

      "name": "Done",

      "type": "done"

    }

\],

"createdAt": "2024-01-01T10:00:00Z",

"updatedAt": "2024-01-02T14:30:00Z"

}

---

### Create Board

**POST** `/api/v1/boards`

**Request Body**:

{

"name": "Sprint Board",

"projectId": "PRJ-1",

"description": "Main development board",

"type": "scrum"

}

**Response** `201 Created`:

{

"id": "BRD-1",

"name": "Sprint Board",

"projectId": "PRJ-1",

"description": "Main development board",

"type": "scrum",

"boardColumns": \[\],

"activeSprints": \[\],

"createdAt": "2024-01-01T10:00:00Z",

"updatedAt": "2024-01-01T10:00:00Z"

}

---

### Update Board

**PATCH** `/api/v1/boards/{boardId}`

**Request Body**:

{

"name": "Updated Board Name",

"description": "New description"

}

**Response** `200 OK`:

{

"id": "BRD-1",

"name": "Updated Board Name",

"description": "New description",

"updatedAt": "2024-01-02T14:30:00Z"

}

---

### Delete Board

**DELETE** `/api/v1/boards/{boardId}`

**Response** `204 No Content`

---

### Create Board Column

**POST** `/api/v1/boards/{boardId}/columns`

**Request Body**:

{

"name": "In Review",

"type": "in-progress",

"order": 2,

"color": "#3B82F6",

"isDefault": false

}

**Response** `201 Created`:

{

"id": "COL-4",

"name": "In Review",

"type": "in-progress",

"color": "#3B82F6",

"order": 2,

"isDefault": false,

"createdAt": "2024-01-02T14:30:00Z",

"updatedAt": "2024-01-02T14:30:00Z"

}

---

### Create Board Columns (Batch)

**POST** `/api/v1/boards/{boardId}/columns/batch`

Creates multiple board columns in a single request. This is more efficient than creating columns individually and avoids race conditions.

**Request Body**:

{

"columns": \[

    {

      "name": "To Do",

      "type": "todo",

      "order": 1,

      "color": "#6B7280",

      "isDefault": false

    },

    {

      "name": "In Progress",

      "type": "in-progress",

      "order": 2,

      "color": "#3B82F6",

      "isDefault": false

    },

    {

      "name": "Testing",

      "type": "testing",

      "order": 3,

      "color": "#F59E0B",

      "isDefault": false

    },

    {

      "name": "Done",

      "type": "done",

      "order": 4,

      "color": "#10B981",

      "isDefault": false

    }

\]

}

**Response** `201 Created`:

\[

{

    "id": "COL-1",

    "name": "To Do",

    "type": "todo",

    "color": "#6B7280",

    "order": 1,

    "isDefault": false,

    "createdAt": "2024-01-02T14:30:00Z",

    "updatedAt": "2024-01-02T14:30:00Z"

},

{

    "id": "COL-2",

    "name": "In Progress",

    "type": "in-progress",

    "color": "#3B82F6",

    "order": 2,

    "isDefault": false,

    "createdAt": "2024-01-02T14:30:00Z",

    "updatedAt": "2024-01-02T14:30:00Z"

},

{

    "id": "COL-3",

    "name": "Testing",

    "type": "testing",

    "color": "#F59E0B",

    "order": 3,

    "isDefault": false,

    "createdAt": "2024-01-02T14:30:00Z",

    "updatedAt": "2024-01-02T14:30:00Z"

},

{

    "id": "COL-4",

    "name": "Done",

    "type": "done",

    "color": "#10B981",

    "order": 4,

    "isDefault": false,

    "createdAt": "2024-01-02T14:30:00Z",

    "updatedAt": "2024-01-02T14:30:00Z"

}

\]

---

### Update Board Column

**PATCH** `/api/v1/boards/{boardId}/columns/{columnId}`

**Request Body** (all fields optional):

{

"name": "Code Review",

"color": "#8B5CF6",

"order": 3,

"isDefault": false

}

**Response** `200 OK`:

{

"id": "COL-4",

"name": "Code Review",

"type": "in-progress",

"color": "#8B5CF6",

"order": 3,

"isDefault": false,

"createdAt": "2024-01-02T14:30:00Z",

"updatedAt": "2024-01-02T14:30:00Z"

}

---

### Delete Board Column

**DELETE** `/api/v1/boards/{boardId}/columns/{columnId}`

**Response** `204 No Content`

---

## Sprints API

### List Sprints

**GET** `/api/v1/sprints`

**Query Parameters**:

- `boardId` (optional): Filter by board
- `status` (optional): Filter by status

**Response** `200 OK`:

{

"sprints": \[

    {

      "id": "SPR-5",

      "name": "Sprint 23",

      "goal": "Complete user authentication",

      "startDate": "2024-01-01T00:00:00Z",

      "endDate": "2024-01-14T23:59:59Z",

      "boardId": "BRD-1",

      "status": "in-progress",

      "ticketCount": 12,

      "createdAt": "2023-12-28T10:00:00Z",

      "updatedAt": "2024-01-01T00:00:00Z"

    }

\],

"total": 1

}

---

### Get Sprint

**GET** `/api/v1/sprints/{sprintId}`

**Response** `200 OK`:

{

"id": "SPR-5",

"name": "Sprint 23",

"goal": "Complete user authentication",

"startDate": "2024-01-01T00:00:00Z",

"endDate": "2024-01-14T23:59:59Z",

"boardId": "BRD-1",

"status": "in-progress",

"tickets": \[

    {

      "id": "TICKET-123",

      "title": "Implement user authentication"

    }

\],

"createdAt": "2023-12-28T10:00:00Z",

"updatedAt": "2024-01-01T00:00:00Z"

}

---

### Create Sprint

**POST** `/api/v1/sprints`

**Request Body**:

{

"name": "Sprint 23",

"goal": "Complete user authentication",

"startDate": "2024-01-01T00:00:00Z",

"endDate": "2024-01-14T23:59:59Z",

"boardId": "BRD-1"

}

**Response** `201 Created`:

{

"id": "SPR-5",

"name": "Sprint 23",

"goal": "Complete user authentication",

"startDate": "2024-01-01T00:00:00Z",

"endDate": "2024-01-14T23:59:59Z",

"boardId": "BRD-1",

"status": "upcoming",

"tickets": \[\],

"createdAt": "2023-12-28T10:00:00Z",

"updatedAt": "2023-12-28T10:00:00Z"

}

---

### Update Sprint

**PATCH** `/api/v1/sprints/{sprintId}`

**Request Body**:

{

"name": "Sprint 23 \- Extended",

"endDate": "2024-01-21T23:59:59Z"

}

**Response** `200 OK`:

{

"id": "SPR-5",

"name": "Sprint 23 \- Extended",

"endDate": "2024-01-21T23:59:59Z",

"updatedAt": "2024-01-02T14:30:00Z"

}

---

### Delete Sprint

**DELETE** `/api/v1/sprints/{sprintId}`

**Response** `204 No Content`

---

### Start Sprint

**POST** `/api/v1/sprints/{sprintId}/start`

**Response** `200 OK`:

{

"id": "SPR-5",

"name": "Sprint 23",

"status": "in-progress",

"startDate": "2024-01-01T00:00:00Z",

"updatedAt": "2024-01-01T00:00:00Z"

}

---

### Complete Sprint

**POST** `/api/v1/sprints/{sprintId}/complete`

**Response** `200 OK`:

{

"id": "SPR-5",

"name": "Sprint 23",

"status": "completed",

"endDate": "2024-01-14T23:59:59Z",

"updatedAt": "2024-01-14T23:59:59Z"

}

---

### Add Ticket to Sprint

**POST** `/api/v1/sprints/{sprintId}/tickets`

**Request Body**:

{

"ticketId": "TICKET-123"

}

**Response** `201 Created`:

{

"sprintId": "SPR-5",

"ticket": {

    "id": "TICKET-123",

    "title": "Implement user authentication"

},

"addedAt": "2024-01-02T14:30:00Z"

}

---

### Remove Ticket from a Sprint

**DELETE** `/api/v1/sprints/{sprintId}/tickets/{ticketId}`

**Response** `204 No Content`

---

## Labels API

### List Labels

**GET** `/api/v1/labels`

**Response** `200 OK`:

{

"labels": \[

    {

      "id": "LBL-1",

      "name": "urgent",

      "color": "\#ff0000",

      "description": "High priority items",

      "isDefault": false,

      "createdAt": "2024-01-01T10:00:00Z",

      "updatedAt": "2024-01-02T14:30:00Z"

    }

\],

"total": 1

}

---

### Create Label

**POST** `/api/v1/labels`

**Request Body**:

{

"name": "urgent",

"color": "\#ff0000",

"description": "High priority items",

"isDefault": false

}

**Response** `201 Created`:

{

"id": "LBL-1",

"name": "urgent",

"color": "\#ff0000",

"description": "High priority items",

"isDefault": false,

"createdAt": "2024-01-01T10:00:00Z",

"updatedAt": "2024-01-01T10:00:00Z"

}

---

### Update Label

**PATCH** `/api/v1/labels/{labelId}`

**Request Body**:

{

"name": "critical",

"color": "\#cc0000"

}

**Response** `200 OK`:

{

"id": "LBL-1",

"name": "critical",

"color": "\#cc0000",

"updatedAt": "2024-01-02T14:30:00Z"

}

---

### Delete Label

**DELETE** `/api/v1/labels/{labelId}`

**Response** `204 No Content`

---

## Statuses API

### List Statuses

**GET** `/api/v1/statuses`

**Response** `200 OK`:

{

"statuses": \[

    {

      "id": "STS-1",

      "name": "Code Review",

      "category": "in-progress",

      "color": "\#ffa500",

      "order": 2,

      "isDefault": false,

      "createdAt": "2024-01-01T10:00:00Z",

      "updatedAt": "2024-01-02T14:30:00Z"

    }

\],

"total": 1

}

---

### Create Status

**POST** `/api/v1/statuses`

**Request Body**:

{

"name": "Code Review",

"category": "in-progress",

"color": "\#ffa500",

"order": 2

}

**Response** `201 Created`:

{

"id": "STS-1",

"name": "Code Review",

"category": "in-progress",

"color": "\#ffa500",

"order": 2,

"isDefault": false,

"createdAt": "2024-01-01T10:00:00Z",

"updatedAt": "2024-01-01T10:00:00Z"

}

---

### Update Status

**PATCH** `/api/v1/statuses/{statusId}`

**Request Body**:

{

"name": "In Review",

"order": 3

}

**Response** `200 OK`:

{

"id": "STS-1",

"name": "In Review",

"order": 3,

"updatedAt": "2024-01-02T14:30:00Z"

}

---

### Delete Status

**DELETE** `/api/v1/statuses/{statusId}`

**Response** `204 No Content`

---

## Comments API

### List Comments

**GET** `/api/v1/tickets/{ticketId}/comments`

**Response** `200 OK`:

{

"comments": \[

    {

      "id": "COM-1",

      "author": {

        "id": "USR-1",

        "name": "John Doe"

      },

      "content": "This looks good to merge",

      "ticketId": "TICKET-123",

      "parentId": null,

      "isEdited": false,

      "isDeleted": false,

      "createdAt": "2024-01-02T14:00:00Z",

      "updatedAt": "2024-01-02T14:00:00Z"

    }

\],

"total": 1

}

---

### Create Comment

**POST** `/api/v1/tickets/{ticketId}/comments`

**Request Body**:

{

"content": "This looks good to merge",

"parentId": null

}

**Response** `201 Created`:

{

"id": "COM-1",

"author": {

    "id": "USR-1",

    "name": "John Doe"

},

"content": "This looks good to merge",

"ticketId": "TICKET-123",

"parentId": null,

"isEdited": false,

"isDeleted": false,

"createdAt": "2024-01-02T14:00:00Z",

"updatedAt": "2024-01-02T14:00:00Z"

}

---

### Update Comment

**PATCH** `/api/v1/comments/{commentId}`

**Request Body**:

{

"content": "Updated comment text"

}

**Response** `200 OK`:

{

"id": "COM-1",

"content": "Updated comment text",

"isEdited": true,

"editedAt": "2024-01-02T15:00:00Z",

"updatedAt": "2024-01-02T15:00:00Z"

}

---

### Delete Comment (Hard Delete)

**DELETE** `/api/v1/comments/{commentId}`

**Response** `204 No Content`

---

### Delete Comment (Soft Delete)

**POST** `/api/v1/comments/{commentId}/soft-delete`

**Response** `200 OK`:

{

"id": "COM-1",

"isDeleted": true,

"updatedAt": "2024-01-02T15:00:00Z"

}

---

## Epics API

### List Epics

**GET** `/api/v1/epics`

**Query Parameters**:

- `projectId` (optional): Filter by project

**Response** `200 OK`:

{

"epics": \[

    {

      "id": "EPC-1",

      "name": "User Authentication System",

      "projectId": "PRJ-1",

      "ticketCount": 5,

      "createdAt": "2024-01-01T10:00:00Z",

      "updatedAt": "2024-01-02T14:30:00Z"

    }

\],

"total": 1

}

---

### Get Epic

**GET** `/api/v1/epics/{epicId}`

**Response** `200 OK`:

{

"id": "EPC-1",

"name": "User Authentication System",

"projectId": "PRJ-1",

"description": "Complete authentication system",

"tickets": \["TICKET-123", "TICKET-124"\],

"startDate": "2024-01-01T00:00:00Z",

"dueDate": "2024-02-01T23:59:59Z",

"assignee": null,

"reporter": {

    "id": "USR-1",

    "name": "John Doe"

},

"timeSpent": 240,

"timeEstimate": 600,

"createdAt": "2024-01-01T10:00:00Z",

"updatedAt": "2024-01-02T14:30:00Z"

}

---

### Create Epic

**POST** `/api/v1/epics`

**Request Body**:

{

"name": "User Authentication System",

"projectId": "PRJ-1",

"description": "Complete authentication system",

"reporterId": "USR-1"

}

**Response** `201 Created`:

{

"id": "EPC-1",

"name": "User Authentication System",

"projectId": "PRJ-1",

"description": "Complete authentication system",

"tickets": \[\],

"createdAt": "2024-01-01T10:00:00Z",

"updatedAt": "2024-01-01T10:00:00Z"

}

---

### Update Epic

**PATCH** `/api/v1/epics/{epicId}`

**Request Body**:

{

"name": "Authentication & Authorization System",

"dueDate": "2024-02-15T23:59:59Z"

}

**Response** `200 OK`:

{

"id": "EPC-1",

"name": "Authentication & Authorization System",

"dueDate": "2024-02-15T23:59:59Z",

"updatedAt": "2024-01-02T14:30:00Z"

}

---

### Delete Epic

**DELETE** `/api/v1/epics/{epicId}`

**Response** `204 No Content`

---

## Forms API

### List Forms

**GET** `/api/v1/forms`

**Query Parameters**:

- `projectId` (optional): Filter by project
- `type` (optional): Filter by ticket type
- `isActive` (optional): Filter by active status

**Response** `200 OK`:

{

"forms": \[

    {

      "id": "FORM-1",

      "name": "Bug Report Form",

      "type": "bug",

      "projectId": "PRJ-1",

      "isActive": true,

      "submissionCount": 25,

      "fieldCount": 5,

      "createdAt": "2024-01-01T10:00:00Z",

      "updatedAt": "2024-01-02T14:30:00Z"

    }

\],

"total": 1

}

---

### Get Form

**GET** `/api/v1/forms/{formId}`

**Response** `200 OK`:

{

"id": "FORM-1",

"name": "Bug Report Form",

"description": "Template for bug reports",

"type": "bug",

"project": {

    "id": "PRJ-1",

    "name": "E-Commerce Platform"

},

"fields": \[

    {

      "id": "FIELD-1",

      "label": "Steps to Reproduce",

      "type": "textarea",

      "required": true,

      "order": 1,

      "isCustom": true

    }

\],

"isActive": true,

"submissionCount": 25,

"createdAt": "2024-01-01T10:00:00Z",

"updatedAt": "2024-01-02T14:30:00Z"

}

---

### Create Form

**POST** `/api/v1/forms`

**Request Body**:

{

"name": "Bug Report Form",

"description": "Template for bug reports",

"type": "bug",

"projectId": "PRJ-1",

"fields": \[

    {

      "label": "Steps to Reproduce",

      "type": "textarea",

      "required": true,

      "order": 1,

      "isCustom": true

    }

\]

}

**Response** `201 Created`:

{

"id": "FORM-1",

"name": "Bug Report Form",

"type": "bug",

"projectId": "PRJ-1",

"isActive": true,

"submissionCount": 0,

"createdAt": "2024-01-01T10:00:00Z",

"updatedAt": "2024-01-01T10:00:00Z"

}

---

### Update Form

**PATCH** `/api/v1/forms/{formId}`

**Request Body**:

{

"name": "Updated Bug Report Form",

"fields": \[

    {

      "id": "FIELD-1",

      "label": "How to Reproduce",

      "type": "textarea",

      "required": true,

      "order": 1

    }

\]

}

**Response** `200 OK`:

{

"id": "FORM-1",

"name": "Updated Bug Report Form",

"updatedAt": "2024-01-02T14:30:00Z"

}

---

### Delete Form

**DELETE** `/api/v1/forms/{formId}`

**Response** `204 No Content`

---

### Activate Form

**POST** `/api/v1/forms/{formId}/activate`

**Response** `200 OK`:

{

"id": "FORM-1",

"isActive": true,

"updatedAt": "2024-01-02T14:30:00Z"

}

---

### Deactivate Form

**POST** `/api/v1/forms/{formId}/deactivate`

**Response** `200 OK`:

{

"id": "FORM-1",

"isActive": false,

"updatedAt": "2024-01-02T14:30:00Z"

}

---

## Pages API

### List Pages

**GET** `/api/v1/pages`

**Query Parameters**:

- `projectId` (optional): Filter by project
- `status` (optional): Filter by status

**Response** `200 OK`:

{

"pages": \[

    {

      "id": "PAGE-1",

      "title": "API Documentation",

      "status": "published",

      "projectId": "PRJ-1",

      "authorId": "USR-1",

      "viewCount": 42,

      "createdAt": "2024-01-01T10:00:00Z",

      "updatedAt": "2024-01-02T14:30:00Z"

    }

\],

"total": 1

}

---

### Get Page

**GET** `/api/v1/pages/{pageId}`

**Response** `200 OK`:

{

"id": "PAGE-1",

"title": "API Documentation",

"content": "\# API Endpoints...",

"status": "published",

"author": {

    "id": "USR-1",

    "name": "John Doe"

},

"projectId": "PRJ-1",

"parent": null,

"children": \[\],

"template": null,

"lastEditedBy": {

    "id": "USR-2",

    "name": "Jane Smith"

},

"lastEditedAt": "2024-01-02T14:00:00Z",

"isStarred": false,

"viewCount": 42,

"mentions": \[\],

"tags": \[\],

"createdAt": "2024-01-01T10:00:00Z",

"updatedAt": "2024-01-02T14:30:00Z"

}

---

### Create Page

**POST** `/api/v1/pages`

**Request Body**:

{

"title": "API Documentation",

"content": "\# API Endpoints...",

"status": "draft",

"projectId": "PRJ-1",

"parentId": null,

"template": null

}

**Response** `201 Created`:

{

"id": "PAGE-1",

"title": "API Documentation",

"content": "\# API Endpoints...",

"status": "draft",

"projectId": "PRJ-1",

"createdAt": "2024-01-01T10:00:00Z",

"updatedAt": "2024-01-01T10:00:00Z"

}

---

### Update Page

**PATCH** `/api/v1/pages/{pageId}`

**Request Body**:

{

"title": "Updated API Documentation",

"content": "\# Updated API Endpoints..."

}

**Response** `200 OK`:

{

"id": "PAGE-1",

"title": "Updated API Documentation",

"content": "\# Updated API Endpoints...",

"lastEditedAt": "2024-01-02T14:30:00Z",

"updatedAt": "2024-01-02T14:30:00Z"

}

---

### Delete Page

**DELETE** `/api/v1/pages/{pageId}`

**Response** `204 No Content`

---

### Publish Page

**POST** `/api/v1/pages/{pageId}/publish`

**Response** `200 OK`:

{

"id": "PAGE-1",

"status": "published",

"updatedAt": "2024-01-02T14:30:00Z"

}

---

### Archive Page

**POST** `/api/v1/pages/{pageId}/archive`

**Response** `200 OK`:

{

"id": "PAGE-1",

"status": "archived",

"updatedAt": "2024-01-02T14:30:00Z"

}

---

## Work Logs API

### List Work Logs

**GET** `/api/v1/tickets/{ticketId}/worklogs`

**Response** `200 OK`:

{

"workLogs": \[

    {

      "id": "WORK-1",

      "author": {

        "id": "USR-1",

        "name": "John Doe"

      },

      "timeSpent": "4h",

      "timeRemaining": "2h",

      "workDescription": "Implemented OAuth2 flow",

      "ticketId": "TICKET-123",

      "createdAt": "2024-01-02T14:00:00Z",

      "updatedAt": "2024-01-02T14:00:00Z"

    }

\],

"total": 1

}

---

### Add Work Log

**POST** `/api/v1/tickets/{ticketId}/worklogs`

**Request Body**:

{

"timeSpent": "4h",

"timeRemaining": "2h",

"workDescription": "Implemented OAuth2 flow",

"dateStarted": "2024-01-02T10:00:00Z"

}

**Response** `201 Created`:

{

"id": "WORK-1",

"author": {

    "id": "USR-1",

    "name": "John Doe"

},

"timeSpent": "4h",

"timeRemaining": "2h",

"workDescription": "Implemented OAuth2 flow",

"ticketId": "TICKET-123",

"createdAt": "2024-01-02T14:00:00Z",

"updatedAt": "2024-01-02T14:00:00Z"

}

---

### Update Work Log

**PATCH** `/api/v1/worklogs/{workLogId}`

**Request Body**:

{

"timeSpent": "5h",

"timeRemaining": "1h"

}

**Response** `200 OK`:

{

"id": "WORK-1",

"timeSpent": "5h",

"timeRemaining": "1h",

"updatedAt": "2024-01-02T15:00:00Z"

}

---

### Delete Work Log

**DELETE** `/api/v1/worklogs/{workLogId}`

**Response** `204 No Content`

---

## Attachments API

### List Attachments

**GET** `/api/v1/tickets/{ticketId}/attachments`

**Response** `200 OK`:

{

"attachments": \[

    {

      "id": "ATT-1",

      "name": "screenshot.png",

      "size": "1.2MB",

      "type": "image/png",

      "url": "https://...",

      "thumbnailUrl": "https://...",

      "uploader": {

        "id": "USR-1",

        "name": "John Doe"

      },

      "ticketId": "TICKET-123",

      "createdAt": "2024-01-02T14:00:00Z"

    }

\],

"total": 1

}

---

### Upload Attachment

**POST** `/api/v1/tickets/{ticketId}/attachments`

**Content-Type**: `multipart/form-data`

**Request Body**:

file: \[binary data\]

**Response** `201 Created`:

{

"id": "ATT-1",

"name": "screenshot.png",

"size": "1.2MB",

"type": "image/png",

"url": "https://...",

"thumbnailUrl": "https://...",

"uploader": {

    "id": "USR-1",

    "name": "John Doe"

},

"ticketId": "TICKET-123",

"createdAt": "2024-01-02T14:00:00Z"

}

---

### Delete Attachment

**DELETE** `/api/v1/attachments/{attachmentId}`

**Response** `204 No Content`

---

## History API

### List History

**GET** `/api/v1/tickets/{ticketId}/history`

**Response** `200 OK`:

{

"history": \[

    {

      "id": "HIST-1",

      "author": {

        "id": "USR-1",

        "name": "John Doe"

      },

      "action": "change\_status",

      "field": "status",

      "oldValue": "in-progress",

      "newValue": "done",

      "ticketId": "TICKET-123",

      "createdAt": "2024-01-02T14:00:00Z"

    }

\],

"total": 1

}

---

## Search API

### Global Search

**GET** `/api/v1/search`

**Query Parameters**:

- `q` (required): Search query string
- `types` (optional): Comma-separated list of types to search (ticket, project, user, team, epic). If not specified, searches all types.
- `limit` (optional): Maximum number of results per type (default: 20, min: 1, max: 100)

**Response** `200 OK`:

{

"query": "authentication",

"results": \[

    {

      "id": "TICKET-123",

      "type": "ticket",

      "title": "Implement user authentication",

      "description": "Add OAuth2 support",

      "url": "/tickets/123"

    },

    {

      "id": "PRJ-1",

      "type": "project",

      "title": "E-Commerce Platform",

      "description": "Online shopping platform with authentication",

      "url": "/projects/1"

    },

    {

      "id": "USR-1",

      "type": "user",

      "title": "John Doe",

      "description": "john@example.com",

      "url": "/users/1"

    },

    {

      "id": "TEAM-1",

      "type": "team",

      "title": "Backend Team",

      "description": "Server-side development team",

      "url": "/teams/1"

    },

    {

      "id": "EPC-1",

      "type": "epic",

      "title": "User Authentication System",

      "description": "Complete authentication system",

      "url": "/epics/1"

    }

\],

"total": 5

}

---

## Common Types

### TicketType

- `task`
- `bug`
- `story`
- `epic`
- `subtask`
- `request`
- `feature`

### TicketPriority

- `Highest`
- `High`
- `Medium`
- `Low`
- `Lowest`

### StatusCategory

- `todo`
- `bugs`
- `in-progress`
- `done`
- `testing`

### UserRole

- `admin`
- `member`
- `viewer`

### ProjectCategory

- `software`
- `business`
- `marketing`

### SprintStatus

- `upcoming`
- `in-progress`
- `completed`
- `deleted`

### PageStatus

- `draft`
- `published`
- `archived`

---

## Error Responses

### 400 Bad Request

{

"error": "Bad Request",

"message": "Invalid input data",

"details": {

    "field": "title",

    "issue": "Title is required"

}

}

### 401 Unauthorized

{

"error": "Unauthorized",

"message": "Authentication required"

}

### 403 Forbidden

{

"error": "Forbidden",

"message": "You don't have permission to access this resource"

}

### 404 Not Found

{

"error": "Not Found",

"message": "Ticket with ID 'TICKET-999' not found"

}

### 500 Internal Server Error

{

"error": "Internal Server Error",

"message": "An unexpected error occurred"

}
