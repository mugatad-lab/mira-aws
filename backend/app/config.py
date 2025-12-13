"""Application configuration constants for database and API settings."""

import os
from pathlib import Path

# Base directory for the backend application (parent of app directory).
BASE_DIR = Path(__file__).resolve().parent.parent

# Project root (parent of backend directory)
PROJECT_ROOT = BASE_DIR.parent

# Database paths
SEED_DATABASE_PATH = PROJECT_ROOT / "databases" / "seed" / "mira_seed.db"
RUN_DATABASE_DIR = PROJECT_ROOT / "databases" / "runs"
ARCHIVE_DIR = PROJECT_ROOT / "databases" / "archives"

# SQLite Configuration
SQLITE_JOURNAL_MODE = "WAL"
SQLITE_SYNCHRONOUS = "NORMAL"
SQLITE_BUSY_TIMEOUT = 30000  # milliseconds

# Cleanup Settings
CLEANUP_TIMEOUT_HOURS = 24
CLEANUP_INTERVAL_SECONDS = 3600  # 1 hour

# API Configuration
API_V1_PREFIX = "/api/v1"

# CORS Configuration
CORS_ORIGINS = [
    "http://localhost:3000",
    "http://localhost:3001",
    "http://localhost:5173",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:3001",
    "http://127.0.0.1:5173",
    "http://0.0.0.0:5173",
]

# Allow all origins in development (can be restricted in production)
CORS_ALLOW_CREDENTIALS = True
CORS_ALLOW_METHODS = ["*"]
CORS_ALLOW_HEADERS = ["*"]

