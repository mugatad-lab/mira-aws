"""FastAPI application entrypoint for Mira backend."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import logging

from app.config import (
    API_V1_PREFIX,
    CORS_ORIGINS,
    CORS_ALLOW_CREDENTIALS,
    CORS_ALLOW_METHODS,
    CORS_ALLOW_HEADERS,
)
from app.seed_manager import initialize_seed

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan manager for startup and shutdown events."""
    # Startup: Initialize seed database
    logger.info("Starting Mira backend...")
    try:
        initialize_seed()
        logger.info("✅ Seed database initialized")
    except Exception as e:
        logger.error(f"Failed to initialize seed database: {e}")
        raise
    
    yield
    
    # Shutdown
    logger.info("Shutting down Mira backend...")


# Create FastAPI application
app = FastAPI(
    title="Mira API",
    description="Project management backend with run_id isolation",
    version="0.1.0",
    lifespan=lifespan,
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=CORS_ALLOW_CREDENTIALS,
    allow_methods=CORS_ALLOW_METHODS,
    allow_headers=CORS_ALLOW_HEADERS,
    expose_headers=["*"],
)

# Import and add run_id middleware
from app.middleware.run_id import run_id_middleware
app.middleware("http")(run_id_middleware)


@app.get("/")
async def root():
    """Root endpoint."""
    return {"message": "Mira API", "version": "0.1.0"}


@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy"}


# API routers
from app.api.v1 import (
    users, organizations, teams, projects, boards, sprints, tickets, epics,
    search, backlogs, labels, statuses, comments, work,
    linked_work_items, child_work_items, web_links, attachments, forms
)

app.include_router(users.router, prefix=API_V1_PREFIX, tags=["users"])
app.include_router(organizations.router, prefix=API_V1_PREFIX, tags=["organizations"])
app.include_router(teams.router, prefix=API_V1_PREFIX, tags=["teams"])
app.include_router(projects.router, prefix=API_V1_PREFIX, tags=["projects"])
app.include_router(boards.router, prefix=API_V1_PREFIX, tags=["boards"])
app.include_router(sprints.router, prefix=API_V1_PREFIX, tags=["sprints"])
app.include_router(tickets.router, prefix=API_V1_PREFIX, tags=["tickets"])
app.include_router(epics.router, prefix=API_V1_PREFIX, tags=["epics"])
app.include_router(search.router, prefix=API_V1_PREFIX, tags=["search"])
app.include_router(backlogs.router, prefix=API_V1_PREFIX, tags=["backlogs"])
app.include_router(labels.router, prefix=API_V1_PREFIX, tags=["labels"])
app.include_router(statuses.router, prefix=API_V1_PREFIX, tags=["statuses"])
app.include_router(comments.router, prefix=API_V1_PREFIX, tags=["comments"])
app.include_router(work.router, prefix=API_V1_PREFIX, tags=["work"])
app.include_router(linked_work_items.router, prefix=API_V1_PREFIX, tags=["linked-work-items"])
app.include_router(child_work_items.router, prefix=API_V1_PREFIX, tags=["child-work-items"])
app.include_router(web_links.router, prefix=API_V1_PREFIX, tags=["web-links"])
app.include_router(attachments.router, prefix=API_V1_PREFIX, tags=["attachments"])
app.include_router(forms.router, prefix=API_V1_PREFIX, tags=["forms"])

