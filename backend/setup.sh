#!/bin/bash
# Backend setup and startup script

set -e

echo "🚀 Mira Backend Setup"
echo ""

# Check if virtual environment exists
if [ ! -d "venv" ]; then
    echo "📦 Creating virtual environment..."
    python3 -m venv venv
fi

# Activate virtual environment
echo "🔧 Activating virtual environment..."
source venv/bin/activate

# Upgrade pip
echo "⬆️  Upgrading pip..."
pip install --upgrade pip -q

# Install dependencies
echo "📥 Installing dependencies..."
pip install -r requirements.txt -q

# Create necessary directories
echo "📁 Creating directories..."
mkdir -p ../databases/seed
mkdir -p ../databases/runs
mkdir -p logs

echo ""
echo "✅ Setup complete!"
echo ""
echo "🌐 Starting server at http://localhost:8880"
echo "📚 API docs at http://localhost:8880/docs"
echo "💚 Health check at http://localhost:8880/health"
echo ""
echo "Press Ctrl+C to stop the server"
echo ""

# Start the server
python run.py
