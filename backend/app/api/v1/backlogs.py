"""Backlogs API endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional, List, cast

from app.database import get_db
from app.models.backlog import Backlog
from app.models.project import Project
from app.models.ticket import Ticket
from app.schemas.backlog import (
    BacklogCreate,
    BacklogUpdate,
    BacklogRead,
    BacklogListResponse,
)
from app.schemas.ticket import TicketRead

router = APIRouter()


@router.get("/backlogs", response_model=BacklogListResponse)
def list_backlogs(
    project_id: Optional[int] = Query(None, alias="projectId", description="Filter by project ID"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
):
    """List all backlogs with optional filters."""
    query = db.query(Backlog)
    
    if project_id:
        query = query.filter(Backlog.project_id == project_id)
    
    total = query.count()
    backlogs = query.offset(skip).limit(limit).all()
    
    # Build backlogs with tickets
    backlogs_with_tickets = []
    for backlog in backlogs:
        tickets = db.query(Ticket).filter(Ticket.backlog_id == backlog.id).all()
        ticket_reads = [TicketRead.model_validate(ticket) for ticket in tickets]
        backlog_dict = {
            "id": backlog.id,
            "name": backlog.name,
            "project_id": backlog.project_id,
            "created_at": backlog.created_at,
            "updated_at": backlog.updated_at,
            "tickets": ticket_reads
        }
        backlogs_with_tickets.append(BacklogRead(**backlog_dict))
    
    return BacklogListResponse(backlogs=backlogs_with_tickets, total=total)


@router.get("/backlogs/{backlog_id}", response_model=BacklogRead)
def get_backlog(backlog_id: int, db: Session = Depends(get_db)):
    """Get a single backlog by ID."""
    backlog = db.query(Backlog).filter(Backlog.id == backlog_id).first()
    if not backlog:
        raise HTTPException(status_code=404, detail="Backlog not found")
    
    tickets = db.query(Ticket).filter(Ticket.backlog_id == backlog_id).all()
    ticket_reads = [TicketRead.model_validate(ticket) for ticket in tickets]
    backlog_dict = {
        "id": backlog.id,
        "name": backlog.name,
        "project_id": backlog.project_id,
        "created_at": backlog.created_at,
        "updated_at": backlog.updated_at,
        "tickets": ticket_reads
    }
    return BacklogRead(**backlog_dict)


@router.post("/backlogs", response_model=BacklogRead, status_code=201)
def create_backlog(backlog_data: BacklogCreate, db: Session = Depends(get_db)):
    """Create a new backlog."""
    # Verify project exists
    project = db.query(Project).filter(Project.id == backlog_data.project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    backlog = Backlog(**backlog_data.model_dump())
    db.add(backlog)
    db.commit()
    db.refresh(backlog)
    
    backlog_dict = {
        "id": backlog.id,
        "name": backlog.name,
        "project_id": backlog.project_id,
        "created_at": backlog.created_at,
        "updated_at": backlog.updated_at,
        "tickets": []
    }
    return BacklogRead(**backlog_dict)


@router.patch("/backlogs/{backlog_id}", response_model=BacklogRead)
def update_backlog(backlog_id: int, backlog_data: BacklogUpdate, db: Session = Depends(get_db)):
    """Update a backlog."""
    backlog = db.query(Backlog).filter(Backlog.id == backlog_id).first()
    if not backlog:
        raise HTTPException(status_code=404, detail="Backlog not found")
    
    update_data = backlog_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(backlog, field, value)
    
    db.commit()
    db.refresh(backlog)
    
    tickets = db.query(Ticket).filter(Ticket.backlog_id == backlog_id).all()
    ticket_reads = [TicketRead.model_validate(ticket) for ticket in tickets]
    backlog_dict = {
        "id": backlog.id,
        "name": backlog.name,
        "project_id": backlog.project_id,
        "created_at": backlog.created_at,
        "updated_at": backlog.updated_at,
        "tickets": ticket_reads
    }
    return BacklogRead(**backlog_dict)


@router.delete("/backlogs/{backlog_id}", status_code=204)
def delete_backlog(backlog_id: int, db: Session = Depends(get_db)):
    """Delete a backlog."""
    backlog = db.query(Backlog).filter(Backlog.id == backlog_id).first()
    if not backlog:
        raise HTTPException(status_code=404, detail="Backlog not found")
    
    db.delete(backlog)
    db.commit()
    return None

