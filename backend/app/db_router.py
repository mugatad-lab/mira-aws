"""Database router for run_id-based database isolation.

This module manages dynamic database engine creation based on run_id,
ensuring each run gets its own isolated SQLite database instance.
"""

from pathlib import Path
from sqlalchemy import create_engine, text
from sqlalchemy.pool import StaticPool
from threading import Lock
import os
import stat
import logging

logger = logging.getLogger(__name__)

# Cache of engines per run_id to avoid recreation
_engines = {}

# Lock for synchronizing database file creation
_db_creation_lock = Lock()


def get_db_path(run_id: str) -> Path:
    """Get the path to a run-specific database.
    
    Args:
        run_id: Unique identifier for the run.
        
    Returns:
        Path object pointing to the run-specific database file.
    """
    from app.config import RUN_DATABASE_DIR
    return RUN_DATABASE_DIR / f"mira_{run_id}.db"


def ensure_database_writable(db_path: Path):
    """Ensure database and its WAL/SHM files are writable.
    
    This function checks and fixes permissions on the database file and
    any associated WAL/SHM files to ensure SQLite can write to them.
    
    Args:
        db_path: Path to the database file.
    """
    # Ensure main database file is writable
    if db_path.exists():
        try:
            file_mode = db_path.stat().st_mode
            if not (file_mode & stat.S_IWRITE):
                os.chmod(db_path, 0o644)
                logger.info(f"Fixed permissions on {db_path}")
        except OSError as e:
            logger.warning(f"Could not set permissions on {db_path}: {e}")
    
    # Ensure WAL and SHM files are writable (if they exist)
    wal_path = db_path.parent / f"{db_path.name}-wal"
    shm_path = db_path.parent / f"{db_path.name}-shm"
    
    for aux_file in [wal_path, shm_path]:
        if aux_file.exists():
            try:
                file_mode = aux_file.stat().st_mode
                if not (file_mode & stat.S_IWRITE):
                    os.chmod(aux_file, 0o644)
                    logger.info(f"Fixed permissions on {aux_file}")
            except OSError as e:
                logger.warning(f"Could not set permissions on {aux_file}: {e}")


def get_engine(run_id: str):
    """Get or create a SQLAlchemy engine for a specific run_id.
    
    Creates the run database from seed if it doesn't exist, then
    creates and caches an engine with proper SQLite configuration.
    
    Thread-safe: Uses a lock to prevent race conditions when multiple
    concurrent requests try to create the same database file.
    
    Args:
        run_id: Unique identifier for the run.
        
    Returns:
        SQLAlchemy engine instance configured for the run database.
        
    Raises:
        ValueError: If run_id is None or empty.
    """
    if not run_id:
        raise ValueError("run_id cannot be None or empty")
    
    if run_id in _engines:
        db_path = get_db_path(run_id)
        # Ensure database is still writable (permissions might have changed)
        ensure_database_writable(db_path)
        return _engines[run_id]
    
    db_path = get_db_path(run_id)
    
    # Verify we're not accidentally using the seed database
    from app.seed_manager import get_seed_path
    seed_path = get_seed_path()
    if db_path.resolve() == seed_path.resolve():
        raise ValueError(
            f"Database path for run_id {run_id} resolves to seed database! "
            f"This should never happen. db_path={db_path}, seed_path={seed_path}"
        )
    
    # Synchronize database file creation to prevent race conditions
    with _db_creation_lock:
        # Double-check pattern: another thread may have created the engine
        if run_id in _engines:
            ensure_database_writable(db_path)
            return _engines[run_id]
        
        # Ensure parent directory exists
        db_path.parent.mkdir(parents=True, exist_ok=True)
        
        # Double-check the file exists: another thread may have created it
        if not db_path.exists():
            from app.seed_manager import copy_to_run
            copy_to_run(run_id)
        
        # CRITICAL: Ensure database and WAL/SHM files are writable
        ensure_database_writable(db_path)
        
        engine = create_engine(
            f"sqlite:///{db_path}",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool
        )
        
        # Ensure WAL mode and settings are applied on first connection
        with engine.connect() as conn:
            conn.execute(text("PRAGMA journal_mode=WAL"))
            conn.execute(text("PRAGMA synchronous=NORMAL"))
            conn.execute(text("PRAGMA busy_timeout=30000"))
            conn.commit()
        
        # After setting WAL mode, ensure WAL/SHM files are writable
        ensure_database_writable(db_path)
        
        # Test that the database is actually writable
        try:
            with engine.connect() as test_conn:
                test_conn.execute(text("CREATE TABLE IF NOT EXISTS _write_test (id INTEGER)"))
                test_conn.execute(text("INSERT INTO _write_test (id) VALUES (1)"))
                test_conn.execute(text("DROP TABLE _write_test"))
                test_conn.commit()
        except Exception as e:
            # If write test fails, try to fix permissions and retry once
            logger.warning(f"Write test failed for {db_path}, attempting to fix permissions: {e}")
            ensure_database_writable(db_path)
            try:
                with engine.connect() as test_conn:
                    test_conn.execute(text("CREATE TABLE IF NOT EXISTS _write_test (id INTEGER)"))
                    test_conn.execute(text("INSERT INTO _write_test (id) VALUES (1)"))
                    test_conn.execute(text("DROP TABLE _write_test"))
                    test_conn.commit()
            except Exception as e2:
                error_msg = (
                    f"Database {db_path} is not writable even after permission fix. "
                    f"Original error: {e}, Retry error: {e2}"
                )
                logger.error(error_msg)
                engine.dispose()
                raise PermissionError(error_msg) from e2
        
        # Final verification: ensure we're not using seed database
        if db_path.resolve() == seed_path.resolve():
            raise ValueError(
                f"CRITICAL: Engine created for run_id {run_id} points to seed database! "
                f"db_path={db_path}, seed_path={seed_path}"
            )
        
        _engines[run_id] = engine
        logger.info(f"Created engine for run_id {run_id} at {db_path}")
        return engine

