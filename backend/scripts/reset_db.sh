#!/bin/bash
# Reset all databases - seed and run databases
# Similar to deskzen-aws reset_db.sh

set -e

# Get script directory
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
BACKEND_DIR="$(dirname "$SCRIPT_DIR")"
PROJECT_ROOT="$(dirname "$BACKEND_DIR")"

echo "================================"
echo "Mira Backend - Database Reset"
echo "================================"
echo ""
echo "This will:"
echo "  1. Remove all run databases"
echo "  2. Remove the seed database"
echo "  3. Recreate tables"
echo "  4. Seed data from fixtures"
echo "  5. Re-initialize the seed"
echo ""
read -p "Are you sure you want to continue? (yes/no): " confirm

if [ "$confirm" != "yes" ]; then
    echo "❌ Reset cancelled"
    exit 0
fi

echo ""
echo "🧹 Step 1: Cleaning up databases..."

# Remove all run databases
if [ -d "$PROJECT_ROOT/databases/runs" ]; then
    echo "   - Removing run databases..."
    rm -rf "$PROJECT_ROOT/databases/runs"/*
    echo "   ✅ Run databases removed"
else
    echo "   ℹ️  No run databases found"
fi

# Remove seed database
if [ -d "$PROJECT_ROOT/databases/seed" ]; then
    echo "   - Removing seed database..."
    rm -rf "$PROJECT_ROOT/databases/seed"/*
    echo "   ✅ Seed database removed"
else
    echo "   ℹ️  No seed database found"
fi

# Recreate directories
mkdir -p "$PROJECT_ROOT/databases/seed"
mkdir -p "$PROJECT_ROOT/databases/runs"
echo "   ✅ Directories recreated"

echo ""
echo "🔧 Step 2: Re-initializing seed database..."
cd "$BACKEND_DIR"

# Check if virtual environment exists
if [ -d "venv" ]; then
    source venv/bin/activate
    echo "   ✅ Activated virtual environment"
else
    echo "   ⚠️  No virtual environment found. Using system Python."
fi

# Run Python to initialize seed (this will also run migration)
echo "   - Creating tables..."
echo "   - Running data migration from fixtures..."
python -c "from app.seed_manager import initialize_seed; initialize_seed()"

echo ""
echo "================================"
echo "✅ Database reset complete!"
echo "================================"
echo ""
echo "The seed database has been recreated and populated with fixture data."
echo "Run databases will be created automatically when accessed with X-Run-ID headers."
echo ""
echo "To start the server:"
echo "  cd backend"
echo "  ./setup.sh"
echo ""
