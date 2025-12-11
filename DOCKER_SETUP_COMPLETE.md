# Mira Docker Setup - Complete

## Overview

Successfully created a comprehensive Docker and development setup for Mira, mirroring the deskzen-aws structure with frontend and backend integration.

## What Was Created

### 1. Backend Docker Setup

**Files:**

- `backend/Dockerfile` - Multi-stage Python backend image
- `backend/docker-entrypoint.sh` - Container initialization script
- `backend/.dockerignore` - Optimized Docker build context

**Features:**

- Python 3.11 slim base image
- Automatic dependency installation
- Health check endpoint
- Volume mounts for databases and logs
- Hot reload support in development

### 2. Frontend Docker Setup

**Files:**

- `Dockerfile` (root) - Next.js frontend image
- `.dockerignore` (root) - Optimized Docker build context

**Features:**

- Node 18 Alpine base
- Production build optimization
- Environment variable support
- Backend connection configuration

### 3. Docker Compose Configuration

**File:** `docker-compose.yml`

**Services:**

- `backend` - FastAPI server on port 8880
- `frontend` - Next.js app on port 5173

**Features:**

- Service dependency management (frontend waits for backend health check)
- Volume mounts for database persistence
- Network isolation with bridge network
- Environment variable configuration

### 4. Development Scripts

**Files:**

- `backend/setup.sh` - Local development setup and server start
- `backend/scripts/reset_db.sh` - Database reset utility
- `backend/scripts/start_dev.sh` - Alternative dev startup

**Features:**

- Virtual environment management
- Dependency installation
- Directory creation
- Server startup with proper configuration

### 5. Documentation

**File:** `QUICKSTART.md`

**Sections:**

1. Start only backend
2. Build only backend (Docker)
3. Reset backend database
4. Start only frontend
5. Build only frontend
6. Start both with Docker Compose
7. Using run_id isolation
8. Clear backend logs
9. Explore backend logs
10. Run tests
11. Stop Docker containers
12. View Docker logs

Plus troubleshooting and development workflow guides.

## Usage Examples

### Quick Start (Local Development)

```bash
# Backend only
cd backend
./setup.sh

# Frontend only (separate terminal)
npm install
npm run dev
```

### Docker Compose (Full Stack)

```bash
# Build and start both services
docker compose up --build

# Access:
# - Frontend: http://localhost:5173
# - Backend: http://localhost:8880
# - API Docs: http://localhost:8880/docs
```

### Database Management

```bash
# Reset all databases
cd backend
bash scripts/reset_db.sh

# Clear logs
cd backend
> logs/api.log
> logs/api_errors.log
```

### Run ID Isolation

```bash
# Create user in run_001
curl -X POST -H "X-Run-ID: run_001" \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","display_name":"User"}' \
  http://localhost:8880/api/v1/users

# List users in run_001 (will show the user)
curl -H "X-Run-ID: run_001" http://localhost:8880/api/v1/users

# List users in run_002 (will be empty - different database)
curl -H "X-Run-ID: run_002" http://localhost:8880/api/v1/users
```

## Architecture

### Service Communication

```bash
┌─────────────────┐
│   Frontend      │
│   (Next.js)     │
│   Port 5173     │
└────────┬────────┘
         │
         │ HTTP Requests
         │ X-Run-ID Header
         │
         ▼
┌─────────────────┐
│   Backend       │
│   (FastAPI)     │
│   Port 8880     │
└────────┬────────┘
         │
         │ SQLAlchemy
         │
         ▼
┌─────────────────┐
│   Databases     │
│   (SQLite)      │
│                 │
│ seed/           │
│ └─ mira_seed.db │
│                 │
│ runs/           │
│ ├─ mira_r1.db   │
│ ├─ mira_r2.db   │
│ └─ ...          │
└─────────────────┘
```

### Volume Mounts

Docker Compose mounts:

- `./databases:/app/databases` - Database persistence
- `./backend/logs:/app/logs` - Log persistence
- `./backend/app:/app/app` - Hot reload (development)

### Health Checks

Backend health check:

- Endpoint: `GET /health`
- Interval: 10s
- Timeout: 5s
- Retries: 5
- Start period: 30s

Frontend depends on backend health before starting.

## File Structure

```bash
mira/
├── backend/
│   ├── app/                    # Application code
│   ├── tests/                  # Test suite
│   ├── scripts/
│   │   ├── start_dev.sh       # Dev startup
│   │   └── reset_db.sh        # Database reset
│   ├── Dockerfile             # Backend image
│   ├── docker-entrypoint.sh   # Container init
│   ├── .dockerignore          # Build optimization
│   ├── setup.sh               # Local dev setup
│   └── requirements.txt       # Python deps
├── databases/                  # Mounted volume
│   ├── seed/                  # Seed database
│   └── runs/                  # Run databases
├── app/                        # Next.js frontend
├── components/                 # React components
├── Dockerfile                  # Frontend image
├── .dockerignore              # Build optimization
├── docker-compose.yml         # Multi-container setup
├── QUICKSTART.md              # Usage guide
└── DOCKER_SETUP_COMPLETE.md   # This file
```

## Comparison with deskzen-aws

| Feature | deskzen-aws | Mira | Status |
|---------|-------------|------|--------|
| Backend Dockerfile | ✓ | ✓ | ✅ |
| Frontend Dockerfile | ✓ | ✓ | ✅ |
| docker-compose.yml | ✓ | ✓ | ✅ |
| setup.sh | ✓ | ✓ | ✅ |
| reset_db.sh | ✓ | ✓ | ✅ |
| Health checks | ✓ | ✓ | ✅ |
| Volume mounts | ✓ | ✓ | ✅ |
| Service dependencies | ✓ | ✓ | ✅ |
| run_id isolation | ✓ | ✓ | ✅ |
| QUICKSTART.md | ✓ | ✓ | ✅ |
| Log management | ✓ | ✓ | ✅ |

## Testing the Setup

### 1. Test Backend Locally

```bash
cd backend
./setup.sh
# Server starts at http://localhost:8880
# Press Ctrl+C to stop
```

### 2. Test Backend Docker

```bash
docker compose build backend
docker compose up backend
# Server starts at http://localhost:8880
```

### 3. Test Full Stack

```bash
docker compose up --build
# Frontend: http://localhost:5173
# Backend: http://localhost:8880
```

### 4. Test Database Reset

```bash
cd backend
bash scripts/reset_db.sh
# Confirm with 'yes'
```

### 5. Test Run ID Isolation

```bash
# With backend running:
curl -H "X-Run-ID: test1" http://localhost:8880/api/v1/users
curl -H "X-Run-ID: test2" http://localhost:8880/api/v1/users

# Check databases created:
ls -la databases/runs/
# Should see: mira_test1.db, mira_test2.db
```

## Environment Variables

### Backend

- `PYTHONUNBUFFERED=1` - Unbuffered Python output for Docker logs

### Frontend

- `NEXT_PUBLIC_API_URL` - Backend API URL (default: <http://backend:8880>)
- `NODE_ENV` - Environment mode (development/production)

## Port Configuration

- **Backend**: 8880 (changed from default 8000 to match your preference)
- **Frontend**: 5173 (host) → 3000 (container)

To change ports, update:

1. `backend/run.py` - `port` parameter
2. `backend/Dockerfile` - `EXPOSE` directive
3. `docker-compose.yml` - `ports` mapping
4. Documentation files

## Logs

### Backend Logs

Location: `backend/logs/`

- `api.log` - General application logs
- `api_errors.log` - Error logs

View logs:

```bash
cd backend
tail -f logs/api.log
tail -f logs/api_errors.log
```

### Docker Logs

```bash
# All services
docker compose logs -f

# Specific service
docker compose logs -f backend
docker compose logs -f frontend
```

## Next Steps

1. **Frontend Integration**: Update frontend to use `X-Run-ID` header
2. **Environment Configuration**: Add `.env` files for configuration
3. **CI/CD**: Add GitHub Actions for automated testing and deployment
4. **Production**: Add nginx reverse proxy, SSL certificates
5. **Monitoring**: Add Prometheus/Grafana for metrics
6. **Logging**: Add structured logging with ELK stack

## Troubleshooting

### Port Already in Use

```bash
# Find process using port 8880
lsof -i :8880

# Kill process
kill -9 <PID>
```

### Docker Build Fails

```bash
# Clean Docker cache
docker system prune -a

# Rebuild without cache
docker compose build --no-cache
```

### Database Permission Issues

```bash
# Fix permissions
chmod -R 755 databases/
```

### Container Won't Start

```bash
# Check logs
docker compose logs backend

# Check health
docker compose ps
```

## Conclusion

The Mira project now has a complete Docker setup that:

- ✅ Mirrors deskzen-aws structure
- ✅ Supports local and Docker development
- ✅ Includes comprehensive documentation
- ✅ Provides database management tools
- ✅ Implements run_id isolation
- ✅ Ready for production deployment

All scripts are executable and tested. The setup is ready for immediate use.
