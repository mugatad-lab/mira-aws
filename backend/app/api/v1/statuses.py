"""Statuses API endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional, List, cast

from app.database import get_db
from app.models.status import Status
from app.models.enums import TicketStatus
from app.schemas.status import (
    StatusCreate,
    StatusUpdate,
    StatusRead,
    StatusListResponse,
)

router = APIRouter()


@router.get("/statuses", response_model=StatusListResponse)
def list_statuses(
    category: Optional[TicketStatus] = Query(None, description="Filter by status category"),
    q: Optional[str] = Query(None, description="Search query"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
):
    """List all statuses with optional filters."""
    query = db.query(Status)
    
    if category:
        query = query.filter(Status.category == category)
    
    if q:
        query = query.filter(Status.name.ilike(f"%{q}%"))
    
    # Order by order field if available, then by name
    query = query.order_by(Status.order.asc().nulls_last(), Status.name.asc())
    
    total = query.count()
    statuses = query.offset(skip).limit(limit).all()
    
    # Pydantic will convert Status models to StatusRead via from_attributes=True
    return StatusListResponse(statuses=cast(List[StatusRead], statuses), total=total)


@router.get("/statuses/{status_id}", response_model=StatusRead)
def get_status(status_id: int, db: Session = Depends(get_db)):
    """Get a single status by ID."""
    status = db.query(Status).filter(Status.id == status_id).first()
    if not status:
        raise HTTPException(status_code=404, detail="Status not found")
    return status


@router.post("/statuses", response_model=StatusRead, status_code=201)
def create_status(status_data: StatusCreate, db: Session = Depends(get_db)):
    """Create a new status."""
    # Check if status name already exists
    existing = db.query(Status).filter(Status.name == status_data.name).first()
    if existing:
        raise HTTPException(status_code=400, detail="Status with this name already exists")
    
    status = Status(**status_data.model_dump())
    db.add(status)
    db.commit()
    db.refresh(status)
    return status


@router.patch("/statuses/{status_id}", response_model=StatusRead)
def update_status(status_id: int, status_data: StatusUpdate, db: Session = Depends(get_db)):
    """Update a status."""
    status = db.query(Status).filter(Status.id == status_id).first()
    if not status:
        raise HTTPException(status_code=404, detail="Status not found")
    
    # Check if new name conflicts with existing status
    if status_data.name and status_data.name != status.name:
        existing = db.query(Status).filter(Status.name == status_data.name).first()
        if existing:
            raise HTTPException(status_code=400, detail="Status with this name already exists")
    
    update_data = status_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(status, field, value)
    
    db.commit()
    db.refresh(status)
    return status


@router.delete("/statuses/{status_id}", status_code=204)
def delete_status(status_id: int, db: Session = Depends(get_db)):
    """Delete a status."""
    status = db.query(Status).filter(Status.id == status_id).first()
    if not status:
        raise HTTPException(status_code=404, detail="Status not found")
    
    db.delete(status)
    db.commit()
    return None

