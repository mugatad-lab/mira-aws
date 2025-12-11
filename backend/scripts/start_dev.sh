#!/bin/bash
# Development server startup script

set -e

echo "🚀 Starting Mira Backend (Development Mode)"
echo ""

# Check if virtual environment exists
if [ ! -d "venv" ]; then
    echo "📦 Creating virtual environment..."
    python3 -m venv venv
fi

# Activate virtual environment
echo "🔧 Activating virtual environment..."
source venv/bin/activate

# Install/update dependencies
echo "📥 Installing dependencies..."
pip install --upgrade pip -q
pip install -r requirements.txt -q

echo ""
echo "✅ Setup complete!"
echo ""
echo "🌐 Starting server at http://localhost:8880"
echo "📚 API docs at http://localhost:8880/docs"
echo ""

# Start the server
python run.py

