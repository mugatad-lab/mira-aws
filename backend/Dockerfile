FROM python:3.11-slim

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    gcc \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements and install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY . .

# Create directories for databases and logs
RUN mkdir -p /app/databases/seed /app/databases/runs /app/logs

# Make scripts executable
RUN chmod +x /app/docker-entrypoint.sh || true
RUN chmod +x /app/scripts/*.sh || true

# Expose port
EXPOSE 8880

# Health check (using urllib which is built-in, no external dependencies)
HEALTHCHECK --interval=10s --timeout=5s --start-period=90s --retries=5 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:8880/health')" || exit 1

# Run the application
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8880", "--reload"]

