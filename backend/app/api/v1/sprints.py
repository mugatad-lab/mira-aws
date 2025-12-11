"""Sprints API endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional
from datetime import datetime

from app.database import get_db
from app.models.sprint import Sprint
from app.models.enums import SprintStatus
from app.schemas.sprint import SprintCreate, SprintUpdate, SprintRead, SprintListResponse

router = APIRouter()


@router.get("/boards/{board_id}/sprints", response_model=SprintListResponse)
def list_sprints_for_board(
    board_id: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
):
    """List sprints for a specific board."""
    query = db.query(Sprint).filter(Sprint.board_id == board_id)
    total = query.count()
    sprints = query.offset(skip).limit(limit).all()
    
    return SprintListResponse(sprints=sprints, total=total)


@router.get("/sprints/{sprint_id}", response_model=SprintRead)
def get_sprint(sprint_id: int, db: Session = Depends(get_db)):
    """Get a single sprint by ID."""
    sprint = db.query(Sprint).filter(Sprint.id == sprint_id).first()
    if not sprint:
        raise HTTPException(status_code=404, detail="Sprint not found")
    return sprint


@router.post("/boards/{board_id}/sprints", response_model=SprintRead, status_code=201)
def create_sprint(board_id: int, sprint_data: SprintCreate, db: Session = Depends(get_db)):
    """Create a new sprint for a board."""
    # Override board_id from path
    sprint_dict = sprint_data.model_dump()
    sprint_dict["board_id"] = board_id
    
    sprint = Sprint(**sprint_dict)
    db.add(sprint)
    db.commit()
    db.refresh(sprint)
    return sprint


@router.patch("/sprints/{sprint_id}", response_model=SprintRead)
def update_sprint(sprint_id: int, sprint_data: SprintUpdate, db: Session = Depends(get_db)):
    """Update a sprint."""
    sprint = db.query(Sprint).filter(Sprint.id == sprint_id).first()
    if not sprint:
        raise HTTPException(status_code=404, detail="Sprint not found")
    
    update_data = sprint_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(sprint, field, value)
    
    db.commit()
    db.refresh(sprint)
    return sprint


@router.post("/sprints/{sprint_id}/start", response_model=SprintRead)
def start_sprint(sprint_id: int, db: Session = Depends(get_db)):
    """Start a sprint."""
    sprint = db.query(Sprint).filter(Sprint.id == sprint_id).first()
    if not sprint:
        raise HTTPException(status_code=404, detail="Sprint not found")
    
    if sprint.status != SprintStatus.PLANNED:
        raise HTTPException(status_code=400, detail="Sprint must be in planned status to start")
    
    sprint.status = SprintStatus.ACTIVE
    sprint.start_date = datetime.utcnow()
    
    db.commit()
    db.refresh(sprint)
    return sprint


@router.post("/sprints/{sprint_id}/complete", response_model=SprintRead)
def complete_sprint(sprint_id: int, db: Session = Depends(get_db)):
    """Complete a sprint."""
    sprint = db.query(Sprint).filter(Sprint.id == sprint_id).first()
    if not sprint:
        raise HTTPException(status_code=404, detail="Sprint not found")
    
    if sprint.status != SprintStatus.ACTIVE:
        raise HTTPException(status_code=400, detail="Sprint must be active to complete")
    
    sprint.status = SprintStatus.COMPLETED
    sprint.completed_at = datetime.utcnow()
    
    # TODO: Move incomplete tickets back to backlog or next sprint
    
    db.commit()
    db.refresh(sprint)
    return sprint


@router.delete("/sprints/{sprint_id}", status_code=204)
def delete_sprint(sprint_id: int, db: Session = Depends(get_db)):
    """Delete a sprint."""
    sprint = db.query(Sprint).filter(Sprint.id == sprint_id).first()
    if not sprint:
        raise HTTPException(status_code=404, detail="Sprint not found")
    
    db.delete(sprint)
    db.commit()
    return None

