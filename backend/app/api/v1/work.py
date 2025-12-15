"""Work tab API endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from typing import Optional, List, cast

from app.database import get_db
from app.models.ticket import Ticket
from app.models.user import User
from app.schemas.ticket import TicketRead, TicketListResponse

router = APIRouter()


@router.get("/work/tickets", response_model=TicketListResponse)
def get_work_tickets(
    userId: Optional[int] = Query(None, alias="userId", description="Filter by user ID (returns tickets where user is assignee or reporter)"),
    project_id: Optional[int] = Query(None, alias="projectId", description="Filter by project ID"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
):
    """Get all tickets for a user (where user is assignee or reporter).
    
    This endpoint returns tickets where the specified user is either:
    - The assignee (assigned to work on the ticket)
    - The reporter (created the ticket)
    
    If userId is not provided, returns all tickets (subject to other filters).
    """
    query = db.query(Ticket)
    
    # Filter by user if provided
    if userId:
        # Verify user exists
        user = db.query(User).filter(User.id == userId).first()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        
        # Filter tickets where user is assignee or reporter
        query = query.filter(
            or_(
                Ticket.assignee_id == userId,
                Ticket.reporter_id == userId
            )
        )
    
    # Apply project filter if provided
    if project_id:
        query = query.filter(Ticket.project_id == project_id)
    
    total = query.count()
    tickets = query.order_by(Ticket.created_at.desc()).offset(skip).limit(limit).all()
    
    return TicketListResponse(tickets=cast(List[TicketRead], tickets), total=total)
