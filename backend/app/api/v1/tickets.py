"""Tickets API endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional, List, cast

from app.database import get_db
from app.models.ticket import Ticket
from app.models.ticket_label import TicketLabel
from app.models.label import Label
from app.models.project import Project
from app.schemas.ticket import (
    TicketCreate,
    TicketUpdate,
    TicketRead,
    TicketListResponse,
    TicketMoveRequest,
    TicketSprintUpdateRequest,
)
from app.schemas.label import LabelRead

router = APIRouter()


def _enrich_ticket_with_labels(ticket: Ticket, db: Session) -> TicketRead:
    """Helper function to enrich ticket with labels."""
    # Get labels for this ticket by joining through TicketLabel
    from sqlalchemy.orm import joinedload
    # Refresh ticket to ensure we have the latest data
    db.refresh(ticket)
    
    # Get labels for this ticket
    label_associations = db.query(TicketLabel).filter(TicketLabel.ticket_id == ticket.id).all()
    labels = []
    for assoc in label_associations:
        label = db.query(Label).filter(Label.id == assoc.label_id).first()
        if label:
            labels.append(LabelRead.model_validate(label))
    
    # Create ticket dict with all fields
    ticket_dict = {
        "id": ticket.id,
        "project_id": ticket.project_id,
        "board_id": ticket.board_id,
        "sprint_id": ticket.sprint_id,
        "epic_id": ticket.epic_id,
        "sequence_num": ticket.sequence_num,
        "summary": ticket.summary,
        "description": ticket.description,
        "type": ticket.type,
        "priority": ticket.priority,
        "status": ticket.status,
        "reporter_id": ticket.reporter_id,
        "assignee_id": ticket.assignee_id,
        "requester_id": ticket.requester_id,
        "team_id": ticket.team_id,
        "story_points": ticket.story_points,
        "rank": ticket.rank,
        "due_date": ticket.due_date,
        "start_date": ticket.start_date,
        "created_at": ticket.created_at,
        "updated_at": ticket.updated_at,
        "labels": labels
    }
    return TicketRead.model_validate(ticket_dict)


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
    
    # Enrich tickets with labels
    enriched_tickets = [_enrich_ticket_with_labels(ticket, db) for ticket in tickets]
    
    return TicketListResponse(tickets=enriched_tickets, total=total)


@router.get("/tickets/{ticket_id}", response_model=TicketRead)
def get_ticket(ticket_id: int, db: Session = Depends(get_db)):
    """Get a single ticket by ID."""
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return _enrich_ticket_with_labels(ticket, db)


@router.post("/tickets", response_model=TicketRead, status_code=201)
def create_ticket(ticket_data: TicketCreate, db: Session = Depends(get_db)):
    """Create a new ticket."""
    # Verify project exists
    project = db.query(Project).filter(Project.id == ticket_data.project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Exclude 'title' (mapped to summary) and 'labelIds' (handled separately)
    ticket_dict = ticket_data.model_dump(exclude={"title", "labelIds"})
    
    # Ensure summary is set (from title if needed)
    if not ticket_dict.get("summary") and ticket_data.title:
        ticket_dict["summary"] = ticket_data.title
    
    # Get next sequence number for this project
    max_seq = (
        db.query(Ticket.sequence_num)
        .filter(Ticket.project_id == ticket_data.project_id)
        .order_by(Ticket.sequence_num.desc())
        .first()
    )
    next_seq = (max_seq[0] + 1) if max_seq else 1
    ticket_dict["sequence_num"] = next_seq
    
    # Create ticket
    ticket = Ticket(**ticket_dict)
    db.add(ticket)
    db.flush()  # Flush to get ticket.id
    
    # Handle labels if provided
    if ticket_data.labelIds:
        for label_id in ticket_data.labelIds:
            # Verify label exists
            label = db.query(Label).filter(Label.id == label_id).first()
            if label:
                ticket_label = TicketLabel(ticket_id=ticket.id, label_id=label_id)
                db.add(ticket_label)
    
    db.commit()
    db.refresh(ticket)
    return _enrich_ticket_with_labels(ticket, db)


@router.patch("/tickets/{ticket_id}", response_model=TicketRead)
def update_ticket(ticket_id: int, ticket_data: TicketUpdate, db: Session = Depends(get_db)):
    """Update a ticket."""
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    # Exclude 'title' (mapped to summary) and 'labelIds' (handled separately)
    update_data = ticket_data.model_dump(exclude_unset=True, exclude={"title", "labelIds"})
    
    # Handle title/summary mapping
    if ticket_data.title and not ticket_data.summary:
        update_data["summary"] = ticket_data.title
    for field, value in update_data.items():
        if hasattr(ticket, field):
            setattr(ticket, field, value)
    
    # Handle labels if provided
    if ticket_data.labelIds is not None:
        # Remove existing label associations
        db.query(TicketLabel).filter(TicketLabel.ticket_id == ticket_id).delete()
        
        # Add new label associations
        for label_id in ticket_data.labelIds:
            # Verify label exists
            label = db.query(Label).filter(Label.id == label_id).first()
            if label:
                ticket_label = TicketLabel(ticket_id=ticket_id, label_id=label_id)
                db.add(ticket_label)
    
    db.commit()
    db.refresh(ticket)
    return _enrich_ticket_with_labels(ticket, db)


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
    return _enrich_ticket_with_labels(ticket, db)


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
    return _enrich_ticket_with_labels(ticket, db)


@router.delete("/tickets/{ticket_id}/sprint", response_model=TicketRead)
def remove_ticket_from_sprint(ticket_id: int, db: Session = Depends(get_db)):
    """Remove a ticket from its sprint."""
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    ticket.sprint_id = None
    db.commit()
    db.refresh(ticket)
    return _enrich_ticket_with_labels(ticket, db)


@router.delete("/tickets/{ticket_id}", status_code=204)
def delete_ticket(ticket_id: int, db: Session = Depends(get_db)):
    """Delete a ticket."""
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    db.delete(ticket)
    db.commit()
    return None

