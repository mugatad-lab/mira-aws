"""Epics API endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import Optional

from app.database import get_db
from app.models.epic import Epic
from app.models.ticket import Ticket
from app.models.project import Project
from app.models.user import User
from app.schemas.epic import (
    EpicCreate,
    EpicUpdate,
    EpicRead,
    EpicListResponse,
    EpicListRead,
    UserSummary,
)

router = APIRouter()


@router.get("/epics", response_model=EpicListResponse)
def list_epics(
    projectId: Optional[int] = Query(None, description="Filter by project ID"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
):
    """List epics with optional filters."""
    query = db.query(Epic)
    
    if projectId:
        query = query.filter(Epic.project_id == projectId)
    
    total = query.count()
    epics = query.offset(skip).limit(limit).all()
    
    # Build enriched epic list
    epics_list = []
    for epic in epics:
        # Count tickets
        ticket_count = db.query(func.count(Ticket.id)).filter(
            Ticket.epic_id == epic.id
        ).scalar() or 0
        
        epics_list.append(EpicListRead(
            id=epic.id,  # type: ignore
            name=epic.name,  # type: ignore
            description=epic.description,  # type: ignore
            projectId=epic.project_id,  # type: ignore
            ticketCount=ticket_count,
            createdAt=epic.created_at,  # type: ignore
            updatedAt=epic.updated_at  # type: ignore
        ))
    
    return EpicListResponse(epics=epics_list, total=total)


@router.get("/epics/{epic_id}", response_model=EpicRead)
def get_epic(epic_id: int, db: Session = Depends(get_db)):
    """Get a single epic by ID."""
    epic = db.query(Epic).filter(Epic.id == epic_id).first()
    if not epic:
        raise HTTPException(status_code=404, detail="Epic not found")
    
    # Get tickets (as IDs)
    ticket_ids = []
    for ticket in epic.tickets:
        # Generate ticket key
        ticket_key = ticket.key if hasattr(ticket, 'key') else f"TICKET-{ticket.id}"
        ticket_ids.append(ticket_key)
    
    # Get assignee
    assignee = None
    if epic.assignee_id:
        assignee_user = db.query(User).filter(User.id == epic.assignee_id).first()
        if assignee_user:
            assignee = UserSummary(
                id=assignee_user.id,  # type: ignore
                name=assignee_user.display_name  # type: ignore
            )
    
    # Get reporter
    reporter = None
    if epic.reporter_id:
        reporter_user = db.query(User).filter(User.id == epic.reporter_id).first()
        if reporter_user:
            reporter = UserSummary(
                id=reporter_user.id,  # type: ignore
                name=reporter_user.display_name  # type: ignore
            )
    
    return EpicRead(
        id=epic.id,  # type: ignore
        name=epic.name,  # type: ignore
        description=epic.description,  # type: ignore
        projectId=epic.project_id,  # type: ignore
        tickets=ticket_ids,
        startDate=epic.start_date,  # type: ignore
        dueDate=epic.due_date,  # type: ignore
        assignee=assignee,
        reporter=reporter,
        timeSpent=epic.time_spent,  # type: ignore
        timeEstimate=epic.time_estimate,  # type: ignore
        createdAt=epic.created_at,  # type: ignore
        updatedAt=epic.updated_at  # type: ignore
    )


@router.post("/epics", response_model=EpicRead, status_code=201)
def create_epic(epic_data: EpicCreate, db: Session = Depends(get_db)):
    """Create a new epic."""
    # Verify project exists
    project = db.query(Project).filter(Project.id == epic_data.projectId).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Verify reporter exists
    reporter = db.query(User).filter(User.id == epic_data.reporterId).first()
    if not reporter:
        raise HTTPException(status_code=404, detail="Reporter not found")
    
    # Create epic
    epic_dict = {
        "name": epic_data.name,
        "description": epic_data.description,
        "project_id": epic_data.projectId,
        "reporter_id": epic_data.reporterId,
        "time_spent": 0.0,
        "time_estimate": 0.0
    }
    epic = Epic(**epic_dict)
    db.add(epic)
    db.commit()
    db.refresh(epic)
    
    # Return enriched epic data
    return get_epic(epic.id, db)


@router.patch("/epics/{epic_id}", response_model=EpicRead)
def update_epic(epic_id: int, epic_data: EpicUpdate, db: Session = Depends(get_db)):
    """Update an epic."""
    epic = db.query(Epic).filter(Epic.id == epic_id).first()
    if not epic:
        raise HTTPException(status_code=404, detail="Epic not found")
    
    update_data = epic_data.model_dump(exclude_unset=True)
    # Map camelCase to snake_case
    field_map = {
        "startDate": "start_date",
        "dueDate": "due_date"
    }
    
    for field, value in update_data.items():
        db_field = field_map.get(field, field)
        setattr(epic, db_field, value)
    
    db.commit()
    db.refresh(epic)
    
    # Return enriched epic data
    return get_epic(epic.id, db)


@router.delete("/epics/{epic_id}", status_code=204)
def delete_epic(epic_id: int, db: Session = Depends(get_db)):
    """Delete an epic."""
    epic = db.query(Epic).filter(Epic.id == epic_id).first()
    if not epic:
        raise HTTPException(status_code=404, detail="Epic not found")
    
    db.delete(epic)
    db.commit()
    return None
