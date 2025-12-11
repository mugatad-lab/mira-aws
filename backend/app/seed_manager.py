"""Seed database management for run_id isolation.

This module handles the creation and copying of the seed database,
which serves as the read-only template for all run-specific databases.
"""

from pathlib import Path
import shutil
import os
import logging
from sqlalchemy import create_engine, text

logger = logging.getLogger(__name__)

# Get the project root directory
from app.config import PROJECT_ROOT, SEED_DATABASE_PATH


def get_seed_path() -> Path:
    """Get the path to the seed database.
    
    Returns:
        Path object pointing to the seed database file.
    """
    return SEED_DATABASE_PATH


def ensure_seed_readonly():
    """Ensure seed database is read-only, checkpointing WAL if needed.
    
    This function should be called after all initialization/migration
    scripts complete to ensure the seed database is properly configured
    as read-only with DELETE journal mode.
    """
    seed_path = get_seed_path()
    if not seed_path.exists():
        return
    
    import stat
    mode = seed_path.stat().st_mode
    is_readonly = not (mode & stat.S_IWRITE)
    
    if not is_readonly:
        # Temporarily make writable for checkpoint and journal mode change
        os.chmod(seed_path, 0o644)
        
        # Checkpoint WAL and switch to DELETE mode
        engine = create_engine(f"sqlite:///{seed_path}")
        with engine.connect() as conn:
            # Checkpoint WAL if it exists
            conn.execute(text("PRAGMA wal_checkpoint(TRUNCATE)"))
            # Switch to DELETE journal mode
            conn.execute(text("PRAGMA journal_mode=DELETE"))
            conn.commit()
        engine.dispose()
        
        # Remove WAL/SHM files if they exist
        wal_path = seed_path.parent / f"{seed_path.name}-wal"
        shm_path = seed_path.parent / f"{seed_path.name}-shm"
        if wal_path.exists():
            wal_path.unlink()
        if shm_path.exists():
            shm_path.unlink()
        
        # Set to read-only
        os.chmod(seed_path, 0o444)


def initialize_seed():
    """Initialize the seed database if it doesn't exist.
    
    Creates the seed database directory and sets up the database
    with DELETE journal mode (better for read-only databases) and 
    proper SQLite settings. Sets read-only permissions on the seed 
    database file after schema creation.
    """
    seed_path = get_seed_path()
    if seed_path.exists():
        # Ensure it's read-only even if it already exists
        ensure_seed_readonly()
        logger.info(f"Seed database already exists at {seed_path}")
        return
    
    seed_path.parent.mkdir(parents=True, exist_ok=True)
    logger.info(f"Creating seed database at {seed_path}")
    
    # Create engine and apply schema
    engine = create_engine(f"sqlite:///{seed_path}")
    with engine.connect() as conn:
        # Use DELETE journal mode (better for read-only databases)
        # WAL mode requires write access for checkpointing
        conn.execute(text("PRAGMA journal_mode=DELETE"))
        conn.execute(text("PRAGMA synchronous=NORMAL"))
        conn.execute(text("PRAGMA busy_timeout=30000"))
        conn.commit()
    
    # Import Base and create all tables
    from app.database import Base
    Base.metadata.create_all(engine)
    
    # Create _run_metadata table for per-run tracking
    with engine.connect() as conn:
        conn.execute(text("""
            CREATE TABLE IF NOT EXISTS _run_metadata (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """))
        conn.commit()
    
    engine.dispose()
    
    # Keep database writable for migration
    logger.info("Running data migration from fixtures...")
    import subprocess
    import sys
    
    # Use BASE_DIR instead of PROJECT_ROOT/backend since in Docker, backend code is at /app
    from app.config import BASE_DIR
    migration_script = BASE_DIR / "scripts" / "migrate_data.py"
    if migration_script.exists():
        try:
            # Ensure database is writable before migration
            os.chmod(seed_path, 0o644)
            
            result = subprocess.run(
                [sys.executable, str(migration_script)],
                cwd=BASE_DIR,
                capture_output=True,
                text=True,
                timeout=60
            )
            if result.returncode == 0:
                logger.info("✅ Data migration completed successfully")
                # Print migration output for visibility
                for line in result.stdout.splitlines():
                    if line.strip():  # Only log non-empty lines
                        logger.info(f"  {line}")
            else:
                logger.error(f"❌ Data migration failed with exit code {result.returncode}")
                if result.stdout:
                    logger.error(f"  stdout: {result.stdout}")
                if result.stderr:
                    logger.error(f"  stderr: {result.stderr}")
        except subprocess.TimeoutExpired:
            logger.error("❌ Data migration timed out after 60 seconds")
        except Exception as e:
            logger.error(f"❌ Error running data migration: {e}")
            import traceback
            logger.error(traceback.format_exc())
    else:
        logger.warning(f"⚠️  Migration script not found at {migration_script}")
    
    # Set read-only permissions on seed database after migration
    os.chmod(seed_path, 0o444)
    logger.info(f"✅ Seed database created and set to read-only at {seed_path}")


def copy_to_run(run_id: str) -> Path:
    """Copy the seed database to a run-specific database.
    
    This function creates a writable copy of the read-only seed database
    for a specific run. The seed database itself is never modified.
    
    Args:
        run_id: Unique identifier for the run.
        
    Returns:
        Path object pointing to the copied database file.
        
    Raises:
        FileNotFoundError: If the seed database doesn't exist.
    """
    seed_path = get_seed_path()
    if not seed_path.exists():
        raise FileNotFoundError(f"Seed database not found at {seed_path}")
    
    # Ensure we're copying to the runs directory, not seed directory
    from app.config import RUN_DATABASE_DIR
    run_path = RUN_DATABASE_DIR / f"mira_{run_id}.db"
    seed_dir = seed_path.parent
    
    # Safety check: ensure run_path is not in seed directory
    if seed_dir in run_path.parents or run_path.parent.resolve() == seed_dir.resolve():
        raise ValueError(
            f"CRITICAL: Attempted to create run database in seed directory! "
            f"This would corrupt the seed database."
        )
    
    run_path.parent.mkdir(parents=True, exist_ok=True)
    
    # Remove any existing WAL/SHM files from a previous run (if they exist)
    # This ensures we start with a clean database copy
    wal_path = run_path.parent / f"{run_path.name}-wal"
    shm_path = run_path.parent / f"{run_path.name}-shm"
    if wal_path.exists():
        try:
            wal_path.unlink()
            logger.info(f"Removed existing WAL file: {wal_path}")
        except Exception as e:
            logger.warning(f"Could not remove existing WAL file {wal_path}: {e}")
    if shm_path.exists():
        try:
            shm_path.unlink()
            logger.info(f"Removed existing SHM file: {shm_path}")
        except Exception as e:
            logger.warning(f"Could not remove existing SHM file {shm_path}: {e}")
    
    # Use copy() instead of copy2() to avoid preserving read-only permissions
    # This ensures the copied database is writable even though seed is read-only
    shutil.copy(seed_path, run_path)
    
    # Make the copied database writable (seed is read-only, but run databases need to be writable)
    import stat
    try:
        os.chmod(run_path, 0o644)
    except OSError as e:
        logger.warning(f"Could not set permissions on {run_path}: {e}")
    
    # Verify the file is writable before attempting to configure it with SQLite
    file_mode = run_path.stat().st_mode
    if not (file_mode & stat.S_IWRITE):
        # Try one more time to make it writable
        try:
            os.chmod(run_path, 0o644)
            file_mode = run_path.stat().st_mode
        except OSError as e:
            logger.warning(f"Second attempt to chmod {run_path} failed: {e}")
        
        # If still not writable, raise an error with helpful message
        if not (file_mode & stat.S_IWRITE):
            error_msg = (
                f"Copied database {run_path} is not writable (mode: {oct(file_mode)}). "
                f"This may be due to file system restrictions. "
                f"Please ensure the 'databases/runs' directory is writable."
            )
            logger.error(error_msg)
            # Try to clean up the unusable file
            try:
                run_path.unlink(missing_ok=True)
            except Exception:
                pass
            raise PermissionError(error_msg)
    
    # Configure the copied database for WAL mode (seed uses DELETE mode)
    engine = create_engine(f"sqlite:///{run_path}")
    try:
        with engine.connect() as conn:
            conn.execute(text("PRAGMA journal_mode=WAL"))
            conn.execute(text("PRAGMA synchronous=NORMAL"))
            conn.execute(text("PRAGMA busy_timeout=30000"))
            conn.commit()
        
        # Insert run metadata
        from datetime import datetime, UTC
        with engine.connect() as conn:
            conn.execute(
                text("INSERT OR REPLACE INTO _run_metadata (key, value) VALUES (:key, :value)"),
                [
                    {"key": "run_id", "value": run_id},
                    {"key": "created_at", "value": datetime.now(UTC).isoformat()},
                ]
            )
            conn.commit()
        
        # After setting WAL mode, ensure any newly created WAL/SHM files are writable
        for aux_file in [wal_path, shm_path]:
            if aux_file.exists():
                try:
                    os.chmod(aux_file, 0o644)
                except OSError as e:
                    logger.warning(f"Could not set permissions on {aux_file}: {e}")
    except Exception as e:
        # If we can't configure the database, log error and re-raise
        logger.error(f"Failed to configure database {run_path} for WAL mode: {e}")
        # Try to remove the file if we can't use it
        try:
            run_path.unlink(missing_ok=True)
            wal_path.unlink(missing_ok=True)
            shm_path.unlink(missing_ok=True)
        except Exception:
            pass
        raise
    finally:
        engine.dispose()
    
    # Verify seed database is still read-only (safety check)
    seed_mode = seed_path.stat().st_mode
    if seed_mode & stat.S_IWRITE:
        logger.warning(
            f"WARNING: Seed database appears writable after copy operation. "
            f"This should not happen."
        )
    
    logger.info(f"✅ Created run database for run_id={run_id} at {run_path}")
    return run_path

