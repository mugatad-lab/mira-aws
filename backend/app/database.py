"""Database connection setup and session management for SQLAlchemy."""

from fastapi import Request
from sqlalchemy.orm import sessionmaker, declarative_base
from sqlalchemy import create_engine, text
from sqlalchemy.pool import StaticPool
from pathlib import Path
import os
import logging

logger = logging.getLogger(__name__)

# Base class for all SQLAlchemy models.
Base = declarative_base()

# Seed database engine and session (used by initialization scripts)
_seed_engine = None


def _get_seed_engine():
    """Get or create a SQLAlchemy engine for the seed database.
    
    This is used by initialization scripts to set up the seed database
    that serves as a template for run-specific databases.
    
    Returns:
        SQLAlchemy engine instance configured for the seed database.
    """
    global _seed_engine
    if _seed_engine is None:
        from app.seed_manager import get_seed_path
        seed_path = get_seed_path()
        seed_path.parent.mkdir(parents=True, exist_ok=True)
        # Make seed database writable temporarily for initialization
        if seed_path.exists():
            os.chmod(seed_path, 0o644)
        _seed_engine = create_engine(
            f"sqlite:///{seed_path}",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool
        )
        # Ensure WAL mode and settings are applied on first connection
        with _seed_engine.connect() as conn:
            conn.execute(text("PRAGMA journal_mode=WAL"))
            conn.execute(text("PRAGMA synchronous=NORMAL"))
            conn.execute(text("PRAGMA busy_timeout=30000"))
            conn.commit()
    return _seed_engine


def get_db(request: Request):
    """FastAPI dependency that provides a database session with automatic cleanup.
    
    Creates a session for the run-specific database based on run_id
    extracted from the request state by middleware.
    
    Args:
        request: FastAPI request object with run_id in state.
    
    Yields:
        Database session instance for the run-specific database.
        
    Note:
        Session is automatically closed after request completion.
    
    Raises:
        AttributeError: If run_id is not set in request.state (middleware issue).
        ValueError: If database path resolves to seed database (should never happen).
    """
    # Ensure run_id is set by middleware
    if not hasattr(request.state, 'run_id') or not request.state.run_id:
        raise AttributeError(
            "run_id not found in request.state. "
            "Ensure run_id_middleware is properly configured and runs before get_db."
        )
    
    run_id = request.state.run_id
    
    # Verify we're not accidentally using the seed database
    from app.db_router import get_db_path, get_engine
    from app.seed_manager import get_seed_path
    db_path = get_db_path(run_id)
    seed_path = get_seed_path()
    
    # Critical safety check: ensure we're not using seed database
    if db_path.resolve() == seed_path.resolve():
        raise ValueError(
            f"CRITICAL: Database path for run_id {run_id} resolves to seed database! "
            f"This should never happen. db_path={db_path}, seed_path={seed_path}. "
            f"Request path: {request.url.path}"
        )
    
    engine = get_engine(run_id)
    
    # Final verification: check that the engine's database URL points to the run database
    engine_url = str(engine.url)
    expected_db_path_str = str(db_path)
    if expected_db_path_str not in engine_url:
        logger.error(
            f"Engine URL mismatch: engine_url={engine_url}, "
            f"expected_db_path={expected_db_path_str}, "
            f"run_id={run_id}, request_path={request.url.path}"
        )
        raise ValueError(
            f"Database engine URL does not match expected run database path. "
            f"engine_url={engine_url}, expected_path={expected_db_path_str}"
        )
    
    SessionLocal = sessionmaker(bind=engine)
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# For backward compatibility with initialization scripts
# Lazy initialization using __getattr__ to avoid creating engine on import
def __getattr__(name):
    """Lazy loading of seed database engine and SessionLocal for scripts."""
    if name == 'engine':
        return _get_seed_engine()
    elif name == 'SessionLocal':
        return sessionmaker(bind=_get_seed_engine())
    raise AttributeError(f"module '{__name__}' has no attribute '{name}'")

