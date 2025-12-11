# Mira Backend - Quick Start Guide

## 🚀 Quick Start (5 minutes)

### Step 1: Reset and Populate Database

```bash
cd backend/scripts
bash reset_db.sh
```

When prompted, type `yes` to confirm. This will:

- Remove all existing databases
- Create fresh seed database
- Populate it with fixture data from `backend/fixtures/`

**Expected output:**

```bash

✅ Database reset complete!
The seed database has been recreated and populated with fixture data.

```

### Step 2: Start the Backend

## Option A: Local Development (Recommended for testing)

```bash
cd backend
./setup.sh
```

This will:

- Activate virtual environment
- Start the FastAPI server on port 8880
- Show logs in the terminal

## Option B: Docker

```bash
cd backend
docker compose -f docker-compose.backend.yml up --build
```

### Step 3: Verify Server is Running

Open a new terminal and test the health endpoint:

```bash
curl http://localhost:8880/health
```

**Expected response:**

```json
{"status":"healthy"}
```

## 🧪 Testing the Migration System

### Test 1: Verify Seed Data Was Loaded

```bash
# Check users
curl http://localhost:8880/api/v1/users \
  -H "X-Run-ID: test_run"

# Expected: JSON array with 3 users (John Doe, Jane Smith, Mike Johnson)
```

### Test 2: Verify Organizations

```bash
curl http://localhost:8880/api/v1/organizations \
  -H "X-Run-ID: test_run"

# Expected: JSON array with 2 organizations
```

### Test 3: Verify Projects

```bash
curl http://localhost:8880/api/v1/projects \
  -H "X-Run-ID: test_run"

# Expected: JSON array with 2 projects (MIRA, API)
```

### Test 4: Verify Teams

```bash
curl http://localhost:8880/api/v1/teams \
  -H "X-Run-ID: test_run"

# Expected: JSON array with 2 teams
```

### Test 5: Verify Boards

```bash
curl http://localhost:8880/api/v1/boards \
  -H "X-Run-ID: test_run"

# Expected: JSON array with 2 boards
```

### Test 6: Verify Sprints

```bash
curl http://localhost:8880/api/v1/sprints \
  -H "X-Run-ID: test_run"

# Expected: JSON array with 2 sprints
```

## 🔒 Testing Run ID Isolation

This is the key feature - each `X-Run-ID` gets its own isolated database!

### Test 7: Create Data in Run 1

```bash
# Create a user in run_001
curl -X POST http://localhost:8880/api/v1/users \
  -H "X-Run-ID: run_001" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "alice@example.com",
    "display_name": "Alice Test",
    "role": "member"
  }'

# Expected: Returns the created user with ID
```

### Test 8: Verify Isolation - Run 1 Sees Its Data

```bash
# List users in run_001 (should see Alice + seed data)
curl http://localhost:8880/api/v1/users \
  -H "X-Run-ID: run_001"

# Expected: JSON array with 4 users (3 seed + 1 new)
```

### Test 9: Verify Isolation - Run 2 Doesn't See Run 1's Data

```bash
# List users in run_002 (should only see seed data)
curl http://localhost:8880/api/v1/users \
  -H "X-Run-ID: run_002"

# Expected: JSON array with only 3 users (seed data only)
# Alice from run_001 should NOT appear!
```

### Test 10: Create Data in Run 2

```bash
# Create a different user in run_002
curl -X POST http://localhost:8880/api/v1/users \
  -H "X-Run-ID: run_002" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "bob@example.com",
    "display_name": "Bob Test",
    "role": "admin"
  }'

# Verify run_002 now has 4 users
curl http://localhost:8880/api/v1/users \
  -H "X-Run-ID: run_002"

# Verify run_001 still only has its own data
curl http://localhost:8880/api/v1/users \
  -H "X-Run-ID: run_001"
```

## 📊 Inspecting the Database Directly

### Check Seed Database

```bash
cd backend
source venv/bin/activate

python -c "
import sqlite3
conn = sqlite3.connect('../databases/seed/mira_seed.db')
cursor = conn.cursor()

print('📊 Seed Database Contents:')
print('=' * 50)

tables = ['users', 'organizations', 'teams', 'projects', 'boards', 'sprints', 'tickets']
for table in tables:
    cursor.execute(f'SELECT COUNT(*) FROM {table}')
    count = cursor.fetchone()[0]
    print(f'{table:20} {count:>5} rows')

conn.close()
"
```

### Check Run Databases

```bash
# List all run databases
ls -lh databases/runs/

# Inspect a specific run database
cd backend
source venv/bin/activate

python -c "
import sqlite3
conn = sqlite3.connect('../databases/runs/mira_run_001.db')
cursor = conn.cursor()

cursor.execute('SELECT COUNT(*) FROM users')
count = cursor.fetchone()[0]
print(f'Users in run_001: {count}')

cursor.execute('SELECT email, display_name FROM users')
for row in cursor.fetchall():
    print(f'  - {row[1]} ({row[0]})')

conn.close()
"
```

## 🎯 Full Workflow Example

Here's a complete example showing the full workflow:

```bash
# 1. Reset database
cd backend/scripts
bash reset_db.sh
# Type: yes

# 2. Start backend (in a separate terminal)
cd backend
./setup.sh

# 3. In another terminal, test the API
# Get seed users
curl http://localhost:8880/api/v1/users -H "X-Run-ID: demo"

# Create a project in run_001
curl -X POST http://localhost:8880/api/v1/projects \
  -H "X-Run-ID: run_001" \
  -H "Content-Type: application/json" \
  -d '{
    "organization_id": 1,
    "team_id": 1,
    "key": "DEMO",
    "name": "Demo Project",
    "description": "A demo project",
    "status": "active",
    "lead_id": 1
  }'

# Verify it's in run_001
curl http://localhost:8880/api/v1/projects -H "X-Run-ID: run_001"

# Verify it's NOT in run_002 (different database!)
curl http://localhost:8880/api/v1/projects -H "X-Run-ID: run_002"
```

## 🔍 Using the API Documentation

FastAPI provides interactive API documentation:

1. Start the backend server
2. Open your browser to: `http://localhost:8880/docs`
3. You'll see:
   - Interactive API documentation
   - Try it out buttons for each endpoint
   - Request/response schemas

**To test with run ID:**

- Click on any endpoint
- Click "Try it out"
- Add header: `X-Run-ID: test_run`
- Click "Execute"

## 🐛 Troubleshooting

### Problem: "attempt to write a readonly database"

**Solution:**

```bash
cd backend/scripts
bash reset_db.sh
```

### Problem: Server won't start

**Check if port 8880 is in use:**

```bash
lsof -i :8880
```

**Kill the process if needed:**

```bash
kill -9 <PID>
```

### Problem: No data in database

**Verify fixtures exist:**

```bash
ls -la backend/fixtures/
```

**Run migration manually:**

```bash
cd backend
source venv/bin/activate
python scripts/migrate_data.py
```

### Problem: "Module not found" errors

**Ensure virtual environment is activated:**

```bash
cd backend
source venv/bin/activate
```

**Reinstall dependencies:**

```bash
pip install -r requirements.txt
```

## 📝 Next Steps

1. **Explore the API**: Visit `http://localhost:8880/docs`
2. **Add More Fixtures**: Edit files in `backend/fixtures/`
3. **Test CRUD Operations**: Create, read, update, delete entities
4. **Test Relationships**: Create tickets linked to projects, assign users, etc.
5. **Test Multiple Runs**: Create data in different run IDs and verify isolation

## 🎉 Success Indicators

You'll know everything is working when:

✅ `curl http://localhost:8880/health` returns `{"status":"healthy"}`
✅ `curl http://localhost:8880/api/v1/users -H "X-Run-ID: test"` returns 3 users
✅ Creating data in `run_001` doesn't appear in `run_002`
✅ Each run ID gets its own database file in `databases/runs/`
✅ Seed database is read-only at `databases/seed/mira_seed.db`

Happy testing! 🚀
