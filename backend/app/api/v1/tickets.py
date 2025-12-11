"""Tickets API endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional

from app.database import get_db
from app.models.ticket import Ticket
from app.models.project import Project
from app.models.enums import TicketStatus
from app.schemas.ticket import TicketCreate, TicketUpdate, TicketRead, TicketListResponse

router = APIRouter()


@router.get("/projects/{project_id}/tickets", response_model=TicketListResponse)
def list_tickets_for_project(
    project_id: int,
    board_id: Optional[int] = Query(None, description="Filter by board ID"),
    sprint_id: Optional[int] = Query(None, description="Filter by sprint ID"),
    status: Optional[TicketStatus] = Query(None, description="Filter by status"),
    assignee_id: Optional[int] = Query(None, description="Filter by assignee ID"),
    q: Optional[str] = Query(None, description="Search query"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
):
    """List tickets for a specific project with optional filters."""
    query = db.query(Ticket).filter(Ticket.project_id == project_id)
    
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
    
    return TicketListResponse(tickets=tickets, total=total)


@router.get("/tickets/{ticket_id}", response_model=TicketRead)
def get_ticket(ticket_id: int, db: Session = Depends(get_db)):
    """Get a single ticket by ID."""
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket


@router.post("/projects/{project_id}/tickets", response_model=TicketRead, status_code=201)
def create_ticket(
    project_id: int, ticket_data: TicketCreate, db: Session = Depends(get_db)
):
    """Create a new ticket for a project."""
    # Verify project exists
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Override project_id from path
    ticket_dict = ticket_data.model_dump()
    ticket_dict["project_id"] = project_id
    
    # Get next sequence number for this project
    max_seq = (
        db.query(Ticket.sequence_num)
        .filter(Ticket.project_id == project_id)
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
    
    update_data = ticket_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(ticket, field, value)
    
    db.commit()
    db.refresh(ticket)
    return ticket


@router.post("/tickets/{ticket_id}/move", response_model=TicketRead)
def move_ticket(
    ticket_id: int,
    board_id: Optional[int] = None,
    sprint_id: Optional[int] = None,
    rank: Optional[str] = None,
    db: Session = Depends(get_db),
):
    """Move a ticket between boards/sprints."""
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    if board_id is not None:
        ticket.board_id = board_id
    
    if sprint_id is not None:
        ticket.sprint_id = sprint_id
    
    if rank is not None:
        ticket.rank = rank
    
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

