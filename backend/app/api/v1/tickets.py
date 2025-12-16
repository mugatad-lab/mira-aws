"""Tickets API endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional, List, cast

from app.database import get_db
from app.models.ticket import Ticket
from app.models.project import Project
from app.schemas.ticket import (
    TicketCreate,
    TicketUpdate,
    TicketRead,
    TicketListResponse,
    TicketMoveRequest,
    TicketSprintUpdateRequest,
)

router = APIRouter()


@router.get("/tickets", response_model=TicketListResponse)
def list_tickets(
    project_id: Optional[int] = Query(None, alias="projectId", description="Filter by project ID"),
    board_id: Optional[int] = Query(None, alias="boardId", description="Filter by board ID"),
    sprint_id: Optional[int] = Query(None, alias="sprintId", description="Filter by sprint ID"),
    status: Optional[str] = Query(None, description="Filter by status"),
    assignee_id: Optional[int] = Query(None, alias="assigneeId", description="Filter by assignee ID"),
    q: Optional[str] = Query(None, description="Search query"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
):
    """List all tickets with optional filters."""
    query = db.query(Ticket)
    
    if project_id:
        query = query.filter(Ticket.project_id == project_id)
    
    if board_id:
        query = query.filter(Ticket.board_id == board_id)
    
    if sprint_id:
        query = query.filter(Ticket.sprint_id == sprint_id)
    
    if status:
        query = query.filter(Ticket.status == status)
    
    if assignee_id:
        query = query.filter(Ticket.assignee_id == assignee_id)
    
    if q:
        query = query.filter(
            (Ticket.summary.ilike(f"%{q}%")) | (Ticket.description.ilike(f"%{q}%"))
        )
    
    total = query.count()
    tickets = query.offset(skip).limit(limit).all()
    
    # Pydantic will convert Ticket models to TicketRead via from_attributes=True
    return TicketListResponse(tickets=cast(List[TicketRead], tickets), total=total)


@router.get("/tickets/{ticket_id}", response_model=TicketRead)
def get_ticket(ticket_id: int, db: Session = Depends(get_db)):
    """Get a single ticket by ID."""
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket


@router.post("/tickets", response_model=TicketRead, status_code=201)
def create_ticket(ticket_data: TicketCreate, db: Session = Depends(get_db)):
    """Create a new ticket."""
    # Verify project exists
    project = db.query(Project).filter(Project.id == ticket_data.project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Exclude 'title' as it's mapped to 'summary' in the schema validator
    ticket_dict = ticket_data.model_dump(exclude={"title"})
    
    # Get next sequence number for this project
    max_seq = (
        db.query(Ticket.sequence_num)
        .filter(Ticket.project_id == ticket_data.project_id)
        .order_by(Ticket.sequence_num.desc())
        .first()
    )
    next_seq = (max_seq[0] + 1) if max_seq else 1
    ticket_dict["sequence_num"] = next_seq
    
    ticket = Ticket(**ticket_dict)
    db.add(ticket)
    db.commit()
    db.refresh(ticket)
    return ticket


@router.patch("/tickets/{ticket_id}", response_model=TicketRead)
def update_ticket(ticket_id: int, ticket_data: TicketUpdate, db: Session = Depends(get_db)):
    """Update a ticket."""
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    # Exclude 'title' as it's mapped to 'summary' in the schema validator
    update_data = ticket_data.model_dump(exclude_unset=True, exclude={"title"})
    for field, value in update_data.items():
        setattr(ticket, field, value)
    
    db.commit()
    db.refresh(ticket)
    return ticket


@router.post("/tickets/move", response_model=TicketRead)
def move_ticket(move_data: TicketMoveRequest, db: Session = Depends(get_db)):
    """Move a ticket between boards/sprints."""
    ticket = db.query(Ticket).filter(Ticket.id == move_data.ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    if move_data.board_id is not None:
        ticket.board_id = move_data.board_id
    
    if move_data.sprint_id is not None:
        ticket.sprint_id = move_data.sprint_id
    
    if move_data.rank is not None:
        ticket.rank = move_data.rank
    
    db.commit()
    db.refresh(ticket)
    return ticket


@router.patch("/tickets/{ticket_id}/sprint", response_model=TicketRead)
def update_ticket_sprint(
    ticket_id: int,
    sprint_data: TicketSprintUpdateRequest,
    db: Session = Depends(get_db),
):
    """Assign a ticket to a sprint."""
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    ticket.sprint_id = sprint_data.sprintId
    db.commit()
    db.refresh(ticket)
    return ticket


@router.delete("/tickets/{ticket_id}/sprint", response_model=TicketRead)
def remove_ticket_from_sprint(ticket_id: int, db: Session = Depends(get_db)):
    """Remove a ticket from its sprint."""
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    ticket.sprint_id = None
    db.commit()
    db.refresh(ticket)
    return ticket


@router.delete("/tickets/{ticket_id}", status_code=204)
def delete_ticket(ticket_id: int, db: Session = Depends(get_db)):
    """Delete a ticket."""
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    db.delete(ticket)
    db.commit()
    return None

