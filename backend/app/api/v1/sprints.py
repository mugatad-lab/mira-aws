"""Sprints API endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import Optional
from datetime import datetime

from app.database import get_db
from app.models.sprint import Sprint
from app.models.ticket import Ticket
from app.models.board import Board
from app.models.enums import SprintStatus
from app.schemas.sprint import (
    SprintCreate,
    SprintUpdate,
    SprintRead,
    SprintListResponse,
    SprintListRead,
    TicketSummary,
    SprintTicketAddRequest,
    SprintTicketAddResponse,
)

router = APIRouter()


@router.get("/sprints", response_model=SprintListResponse)
def list_sprints(
    boardId: Optional[int] = Query(None, description="Filter by board ID"),
    status: Optional[str] = Query(None, description="Filter by status"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
):
    """List sprints with optional filters."""
    query = db.query(Sprint)
    
    if boardId:
        query = query.filter(Sprint.board_id == boardId)
    
    if status:
        try:
            status_enum = SprintStatus(status)
            query = query.filter(Sprint.status == status_enum)
        except ValueError:
            raise HTTPException(status_code=400, detail=f"Invalid status: {status}")
    
    total = query.count()
    sprints = query.offset(skip).limit(limit).all()
    
    # Build enriched sprint list
    sprints_list = []
    for sprint in sprints:
        # Count tickets
        ticket_count = db.query(func.count(Ticket.id)).filter(
            Ticket.sprint_id == sprint.id
        ).scalar() or 0
        
        # Map status enum to string
        status_str = sprint.status.value if hasattr(sprint.status, 'value') else str(sprint.status)
        # Map status values to contract format
        status_map = {
            "planned": "upcoming",
            "active": "in-progress",
            "completed": "completed",
            "closed": "completed"
        }
        status_str = status_map.get(status_str, status_str)
        
        sprints_list.append(SprintListRead(
            id=sprint.id,
            name=sprint.name,
            goal=sprint.goal,
            startDate=sprint.start_date,
            endDate=sprint.end_date,
            boardId=sprint.board_id,
            status=status_str,
            ticketCount=ticket_count,
            createdAt=sprint.created_at,
            updatedAt=sprint.updated_at
        ))
    
    return SprintListResponse(sprints=sprints_list, total=total)


@router.get("/sprints/{sprint_id}", response_model=SprintRead)
def get_sprint(sprint_id: int, db: Session = Depends(get_db)):
    """Get a single sprint by ID."""
    sprint = db.query(Sprint).filter(Sprint.id == sprint_id).first()
    if not sprint:
        raise HTTPException(status_code=404, detail="Sprint not found")
    
    # Get tickets
    tickets = []
    for ticket in sprint.tickets:
        tickets.append(TicketSummary(
            id=ticket.id,
            title=ticket.summary
        ))
    
    # Map status enum to string
    status_str = sprint.status.value if hasattr(sprint.status, 'value') else str(sprint.status)
    status_map = {
        "planned": "upcoming",
        "active": "in-progress",
        "completed": "completed",
        "closed": "completed"
    }
    status_str = status_map.get(status_str, status_str)
    
    return SprintRead(
        id=sprint.id,
        name=sprint.name,
        goal=sprint.goal,
        startDate=sprint.start_date,
        endDate=sprint.end_date,
        boardId=sprint.board_id,
        status=status_str,
        tickets=tickets,
        createdAt=sprint.created_at,
        updatedAt=sprint.updated_at
    )


@router.post("/sprints", response_model=SprintRead, status_code=201)
def create_sprint(sprint_data: SprintCreate, db: Session = Depends(get_db)):
    """Create a new sprint."""
    # Verify board exists
    board = db.query(Board).filter(Board.id == sprint_data.boardId).first()
    if not board:
        raise HTTPException(status_code=404, detail="Board not found")
    
    # Create sprint
    sprint_dict = {
        "name": sprint_data.name,
        "goal": sprint_data.goal,
        "board_id": sprint_data.boardId,
        "start_date": sprint_data.startDate,
        "end_date": sprint_data.endDate,
        "status": SprintStatus.PLANNED
    }
    sprint = Sprint(**sprint_dict)
    db.add(sprint)
    db.commit()
    db.refresh(sprint)
    
    # Return enriched sprint data
    return get_sprint(sprint.id, db)


@router.patch("/sprints/{sprint_id}", response_model=SprintRead)
def update_sprint(sprint_id: int, sprint_data: SprintUpdate, db: Session = Depends(get_db)):
    """Update a sprint."""
    sprint = db.query(Sprint).filter(Sprint.id == sprint_id).first()
    if not sprint:
        raise HTTPException(status_code=404, detail="Sprint not found")
    
    update_data = sprint_data.model_dump(exclude_unset=True)
    # Map camelCase to snake_case
    field_map = {
        "startDate": "start_date",
        "endDate": "end_date"
    }
    
    for field, value in update_data.items():
        db_field = field_map.get(field, field)
        setattr(sprint, db_field, value)
    
    db.commit()
    db.refresh(sprint)
    
    # Return enriched sprint data
    return get_sprint(sprint.id, db)


@router.delete("/sprints/{sprint_id}", status_code=204)
def delete_sprint(sprint_id: int, db: Session = Depends(get_db)):
    """Delete a sprint."""
    sprint = db.query(Sprint).filter(Sprint.id == sprint_id).first()
    if not sprint:
        raise HTTPException(status_code=404, detail="Sprint not found")
    
    db.delete(sprint)
    db.commit()
    return None


@router.post("/sprints/{sprint_id}/start", response_model=SprintRead)
def start_sprint(sprint_id: int, db: Session = Depends(get_db)):
    """Start a sprint."""
    sprint = db.query(Sprint).filter(Sprint.id == sprint_id).first()
    if not sprint:
        raise HTTPException(status_code=404, detail="Sprint not found")
    
    # If already active, just return the current sprint (idempotent behavior)
    if sprint.status == SprintStatus.ACTIVE:
        return get_sprint(sprint.id, db)
    
    # Only planned sprints can be started
    if sprint.status not in [SprintStatus.PLANNED]:
        current_status = sprint.status.value if hasattr(sprint.status, 'value') else str(sprint.status)
        raise HTTPException(
            status_code=400, 
            detail=f"Sprint cannot be started. Current status is '{current_status}'. Only sprints in 'planned' status can be started."
        )
    
    sprint.status = SprintStatus.ACTIVE
    sprint.start_date = datetime.utcnow()
    
    db.commit()
    db.refresh(sprint)
    
    # Return enriched sprint data
    return get_sprint(sprint.id, db)


@router.post("/sprints/{sprint_id}/complete", response_model=SprintRead)
def complete_sprint(sprint_id: int, db: Session = Depends(get_db)):
    """Complete a sprint."""
    sprint = db.query(Sprint).filter(Sprint.id == sprint_id).first()
    if not sprint:
        raise HTTPException(status_code=404, detail="Sprint not found")
    
    # If already completed, just return the current sprint (idempotent behavior)
    if sprint.status == SprintStatus.COMPLETED:
        return get_sprint(sprint.id, db)
    
    # Only active sprints can be completed
    if sprint.status != SprintStatus.ACTIVE:
        current_status = sprint.status.value if hasattr(sprint.status, 'value') else str(sprint.status)
        raise HTTPException(
            status_code=400, 
            detail=f"Sprint cannot be completed. Current status is '{current_status}'. Only sprints in 'active' status can be completed."
        )
    
    sprint.status = SprintStatus.COMPLETED
    sprint.completed_at = datetime.utcnow()
    if sprint.end_date is None:
        sprint.end_date = datetime.utcnow()
    
    db.commit()
    db.refresh(sprint)
    
    # Return enriched sprint data
    return get_sprint(sprint.id, db)


@router.post("/sprints/{sprint_id}/tickets", response_model=SprintTicketAddResponse, status_code=201)
def add_ticket_to_sprint(
    sprint_id: int,
    ticket_data: SprintTicketAddRequest,
    db: Session = Depends(get_db),
):
    """Add a ticket to a sprint."""
    # Verify sprint exists
    sprint = db.query(Sprint).filter(Sprint.id == sprint_id).first()
    if not sprint:
        raise HTTPException(status_code=404, detail="Sprint not found")
    
    # Verify ticket exists
    ticket = db.query(Ticket).filter(Ticket.id == ticket_data.ticketId).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    # Add ticket to sprint
    ticket.sprint_id = sprint_id
    db.commit()
    db.refresh(ticket)
    
    return SprintTicketAddResponse(
        sprintId=sprint_id,
        ticket=TicketSummary(
            id=ticket.id,
            title=ticket.summary
        ),
        addedAt=datetime.utcnow()
    )


@router.delete("/sprints/{sprint_id}/tickets/{ticket_id}", status_code=204)
def remove_ticket_from_sprint(
    sprint_id: int,
    ticket_id: int,
    db: Session = Depends(get_db),
):
    """Remove a ticket from a sprint."""
    # Verify sprint exists
    sprint = db.query(Sprint).filter(Sprint.id == sprint_id).first()
    if not sprint:
        raise HTTPException(status_code=404, detail="Sprint not found")
    
    # Verify ticket exists and belongs to this sprint
    ticket = db.query(Ticket).filter(
        Ticket.id == ticket_id,
        Ticket.sprint_id == sprint_id
    ).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found or does not belong to this sprint")
    
    # Remove ticket from sprint
    ticket.sprint_id = None
    db.commit()
    return None


@router.post("/sprints/{sprint_id}/reset", response_model=SprintRead)
def reset_sprint(sprint_id: int, db: Session = Depends(get_db)):
    """Reset a sprint back to planned status (for testing/development)."""
    sprint = db.query(Sprint).filter(Sprint.id == sprint_id).first()
    if not sprint:
        raise HTTPException(status_code=404, detail="Sprint not found")
    
    # Reset sprint to planned status
    sprint.status = SprintStatus.PLANNED
    sprint.start_date = None
    sprint.completed_at = None
    
    db.commit()
    db.refresh(sprint)
    
    return get_sprint(sprint.id, db)
