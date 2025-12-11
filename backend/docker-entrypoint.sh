#!/bin/bash
set -e

echo "🚀 Starting Mira Backend Docker Container"
echo ""

# Ensure database directories exist with correct permissions
mkdir -p /app/databases/seed
mkdir -p /app/databases/runs
mkdir -p /app/logs

echo "📁 Database directories ready"
echo "   - Seed: /app/databases/seed"
echo "   - Runs: /app/databases/runs"
echo ""

# The seed database will be initialized on first startup by the FastAPI app
# No need to run migrations here - SQLAlchemy will create tables automatically

echo "✅ Initialization complete"
echo ""
echo "🌐 Starting FastAPI server on port 8880..."
echo ""

# Start the FastAPI application
exec uvicorn app.main:app --host 0.0.0.0 --port 8880 --reload

