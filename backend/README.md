# Mira Backend

FastAPI + SQLAlchemy + SQLite backend with run_id isolation for the Mira project management application.

## Architecture

This backend implements per-run database isolation, mirroring the deskzen-aws architecture:

- **Seed Database**: Read-only template database (`databases/seed/mira_seed.db`)
- **Run Databases**: Per-run isolated databases (`databases/runs/mira_{run_id}.db`)
- **run_id Header**: Frontend passes `X-Run-ID` header for database routing
- **SQLite WAL**: Write-Ahead Logging for concurrent access
- **StaticPool**: Single connection reuse per run_id

## Setup

### Prerequisites

- Python 3.9+
- pip or virtualenv

### Installation

```bash
# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt
```

## Running

### Quick Start (Recommended)

```bash
# From backend directory
./setup.sh
```

This script will:
1. Create a virtual environment (if needed)
2. Install all dependencies
3. Create necessary directories
4. Start the server at `http://localhost:8880`

### Manual Development Server

```bash
# From backend directory
source venv/bin/activate
python run.py
```

Server will start at `http://localhost:8880`

- API docs: `http://localhost:8880/docs`
- Health check: `http://localhost:8880/health`

### Docker

```bash
# From project root
docker compose up backend
```

Or build and run standalone:

```bash
cd backend
docker build -t mira-backend .
docker run -p 8880:8880 -v $(pwd)/../databases:/app/databases mira-backend
```

### Testing

```bash
# Run all tests
pytest

# Run with coverage
pytest --cov=app --cov-report=html

# Run specific test file
pytest tests/test_api_users.py

# Run specific test
pytest tests/test_api_users.py::test_create_user
```

## API Endpoints

All endpoints require `X-Run-ID` header (except health check and docs).

### Users
- `GET /api/v1/users` - List users
- `GET /api/v1/users/{user_id}` - Get user
- `POST /api/v1/users` - Create user
- `PATCH /api/v1/users/{user_id}` - Update user
- `DELETE /api/v1/users/{user_id}` - Delete user

### Organizations
- `GET /api/v1/organizations` - List organizations
- `GET /api/v1/organizations/{org_id}` - Get organization
- `POST /api/v1/organizations` - Create organization
- `PATCH /api/v1/organizations/{org_id}` - Update organization

### Teams
- `GET /api/v1/teams` - List teams
- `GET /api/v1/teams/{team_id}` - Get team
- `POST /api/v1/teams` - Create team
- `PATCH /api/v1/teams/{team_id}` - Update team
- `POST /api/v1/teams/{team_id}/members` - Add team member
- `DELETE /api/v1/teams/{team_id}/members/{user_id}` - Remove team member

### Projects
- `GET /api/v1/projects` - List projects
- `GET /api/v1/projects/{project_id}` - Get project
- `POST /api/v1/projects` - Create project
- `PATCH /api/v1/projects/{project_id}` - Update project

### Boards
- `GET /api/v1/boards` - List boards
- `GET /api/v1/boards/{board_id}` - Get board
- `POST /api/v1/boards` - Create board
- `PATCH /api/v1/boards/{board_id}` - Update board

### Sprints
- `GET /api/v1/boards/{board_id}/sprints` - List sprints for board
- `GET /api/v1/sprints/{sprint_id}` - Get sprint
- `POST /api/v1/boards/{board_id}/sprints` - Create sprint
- `PATCH /api/v1/sprints/{sprint_id}` - Update sprint
- `POST /api/v1/sprints/{sprint_id}/start` - Start sprint
- `POST /api/v1/sprints/{sprint_id}/complete` - Complete sprint

### Tickets
- `GET /api/v1/projects/{project_id}/tickets` - List tickets for project
- `GET /api/v1/tickets/{ticket_id}` - Get ticket
- `POST /api/v1/projects/{project_id}/tickets` - Create ticket
- `PATCH /api/v1/tickets/{ticket_id}` - Update ticket
- `POST /api/v1/tickets/{ticket_id}/move` - Move ticket
- `DELETE /api/v1/tickets/{ticket_id}` - Delete ticket

## Database Structure

### Core Tables
- `users` - Application users
- `organizations` - Top-level organizational units
- `teams` - Groups within organizations
- `team_members` - Team membership association
- `projects` - Work projects
- `boards` - Kanban/Scrum boards
- `sprints` - Time-boxed iterations
- `tickets` - Work items

### Metadata Table
- `_run_metadata` - Per-run metadata (run_id, created_at, etc.)

## run_id Isolation

Each `run_id` gets its own isolated SQLite database:

1. Frontend generates/retrieves `run_id` and includes in `X-Run-ID` header
2. Middleware extracts `run_id` and attaches to `request.state.run_id`
3. `get_db()` dependency creates session for run-specific database
4. If run database doesn't exist, it's copied from seed database
5. All operations use the isolated run database

## Development

### Project Structure

```
backend/
├── app/
│   ├── api/
│   │   └── v1/          # API endpoints
│   ├── middleware/      # run_id middleware
│   ├── models/          # SQLAlchemy models
│   ├── schemas/         # Pydantic schemas
│   ├── config.py        # Configuration
│   ├── database.py      # Database setup
│   ├── db_router.py     # run_id routing
│   ├── seed_manager.py  # Seed database management
│   └── main.py          # FastAPI app
├── tests/               # Test suite
├── requirements.txt     # Dependencies
└── run.py              # Development server
```

### Adding New Endpoints

1. Create model in `app/models/`
2. Create schema in `app/schemas/`
3. Create router in `app/api/v1/`
4. Include router in `app/main.py`
5. Add tests in `tests/`

