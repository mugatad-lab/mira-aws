"""Tests for run_id database isolation."""

import pytest
from pathlib import Path
from app.db_router import get_db_path, get_engine
from app.seed_manager import get_seed_path, copy_to_run
from app.config import RUN_DATABASE_DIR


def test_get_db_path():
    """Test that run_id generates correct database path."""
    run_id = "test-run-123"
    db_path = get_db_path(run_id)
    
    assert db_path == RUN_DATABASE_DIR / f"mira_{run_id}.db"
    assert "seed" not in str(db_path)


def test_seed_path_different_from_run_path():
    """Test that seed path is different from run paths."""
    seed_path = get_seed_path()
    run_path = get_db_path("test-run-456")
    
    assert seed_path != run_path
    assert seed_path.parent != run_path.parent


def test_run_id_isolation():
    """Test that different run_ids get different database engines."""
    run_id_1 = "test-run-isolation-1"
    run_id_2 = "test-run-isolation-2"
    
    engine_1 = get_engine(run_id_1)
    engine_2 = get_engine(run_id_2)
    
    # Engines should be different objects
    assert engine_1 is not engine_2
    
    # Database paths should be different
    path_1 = get_db_path(run_id_1)
    path_2 = get_db_path(run_id_2)
    assert path_1 != path_2
    
    # Both should exist after engine creation
    assert path_1.exists()
    assert path_2.exists()


def test_run_database_is_writable():
    """Test that run databases are writable."""
    run_id = "test-run-writable"
    engine = get_engine(run_id)
    
    # Should be able to write to the database
    from sqlalchemy import text
    with engine.connect() as conn:
        conn.execute(text("CREATE TABLE test_write (id INTEGER)"))
        conn.execute(text("INSERT INTO test_write VALUES (1)"))
        result = conn.execute(text("SELECT * FROM test_write"))
        rows = result.fetchall()
        assert len(rows) == 1
        conn.execute(text("DROP TABLE test_write"))
        conn.commit()


def test_middleware_requires_run_id(client):
    """Test that middleware requires X-Run-ID header."""
    # Request without run_id should fail
    response = client.get("/api/v1/users")
    assert response.status_code == 400
    assert "x-run-id" in response.json()["detail"].lower()


def test_middleware_allows_exempt_paths(client):
    """Test that middleware allows exempt paths without run_id."""
    # Health check should work without run_id
    response = client.get("/health")
    assert response.status_code == 200
    
    # Root should work without run_id
    response = client.get("/")
    assert response.status_code == 200

