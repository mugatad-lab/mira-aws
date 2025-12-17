"""Linked Work Items API endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional

from app.database import get_db
from app.models.linked_work_item import LinkedWorkItem
from app.models.ticket import Ticket
from app.schemas.linked_work_item import (
    LinkedWorkItemCreate,
    LinkedWorkItemUpdate,
    LinkedWorkItemRead,
    LinkedWorkItemListResponse,
)

router = APIRouter()


@router.get("/linked-work-items", response_model=LinkedWorkItemListResponse)
def list_linked_work_items(
    ticket_id: Optional[int] = Query(None, alias="ticketId", description="Filter by ticket ID (source or target)"),
    source_ticket_id: Optional[int] = Query(None, alias="sourceTicketId", description="Filter by source ticket ID"),
    target_ticket_id: Optional[int] = Query(None, alias="targetTicketId", description="Filter by target ticket ID"),
    link_type: Optional[str] = Query(None, alias="linkType", description="Filter by link type"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
):
    """List linked work items with optional filters."""
    query = db.query(LinkedWorkItem)
    
    if ticket_id:
        query = query.filter(
            (LinkedWorkItem.source_ticket_id == ticket_id) |
            (LinkedWorkItem.target_ticket_id == ticket_id)
        )
    
    if source_ticket_id:
        query = query.filter(LinkedWorkItem.source_ticket_id == source_ticket_id)
    
    if target_ticket_id:
        query = query.filter(LinkedWorkItem.target_ticket_id == target_ticket_id)
    
    if link_type:
        query = query.filter(LinkedWorkItem.link_type == link_type)
    
    total = query.count()
    links = query.offset(skip).limit(limit).all()
    link_reads = [LinkedWorkItemRead.from_orm(link) for link in links]
    return LinkedWorkItemListResponse(links=link_reads, total=total)


@router.get("/linked-work-items/{link_id}", response_model=LinkedWorkItemRead)
def get_linked_work_item(link_id: int, db: Session = Depends(get_db)):
    """Get a single linked work item by ID."""
    link = db.query(LinkedWorkItem).filter(LinkedWorkItem.id == link_id).first()
    if not link:
        raise HTTPException(status_code=404, detail="Linked work item not found")
    return link


@router.get("/tickets/{ticket_id}/linked-work-items", response_model=LinkedWorkItemListResponse)
def get_ticket_linked_work_items(
    ticket_id: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
):
    """Get all linked work items for a specific ticket."""
    # Verify ticket exists
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    query = db.query(LinkedWorkItem).filter(
        (LinkedWorkItem.source_ticket_id == ticket_id) |
        (LinkedWorkItem.target_ticket_id == ticket_id)
    )
    
    total = query.count()
    links = query.offset(skip).limit(limit).all()
    link_reads = [LinkedWorkItemRead.from_orm(link) for link in links]
    return LinkedWorkItemListResponse(links=link_reads, total=total)


@router.post("/linked-work-items", response_model=LinkedWorkItemRead, status_code=201)
def create_linked_work_item(link_data: LinkedWorkItemCreate, db: Session = Depends(get_db)):
    """Create a new linked work item."""
    # Verify both tickets exist
    source_ticket = db.query(Ticket).filter(Ticket.id == link_data.source_ticket_id).first()
    if not source_ticket:
        raise HTTPException(status_code=404, detail="Source ticket not found")
    
    target_ticket = db.query(Ticket).filter(Ticket.id == link_data.target_ticket_id).first()
    if not target_ticket:
        raise HTTPException(status_code=404, detail="Target ticket not found")
    
    # Prevent linking a ticket to itself
    if link_data.source_ticket_id == link_data.target_ticket_id:
        raise HTTPException(status_code=400, detail="Cannot link a ticket to itself")
    
    # Check if link already exists
    existing_link = db.query(LinkedWorkItem).filter(
        LinkedWorkItem.source_ticket_id == link_data.source_ticket_id,
        LinkedWorkItem.target_ticket_id == link_data.target_ticket_id,
        LinkedWorkItem.link_type == link_data.link_type
    ).first()
    
    if existing_link:
        raise HTTPException(status_code=400, detail="This link already exists")
    
    link = LinkedWorkItem(**link_data.model_dump())
    db.add(link)
    db.commit()
    db.refresh(link)
    return link


@router.patch("/linked-work-items/{link_id}", response_model=LinkedWorkItemRead)
def update_linked_work_item(
    link_id: int,
    link_data: LinkedWorkItemUpdate,
    db: Session = Depends(get_db),
):
    """Update a linked work item."""
    link = db.query(LinkedWorkItem).filter(LinkedWorkItem.id == link_id).first()
    if not link:
        raise HTTPException(status_code=404, detail="Linked work item not found")
    
    update_data = link_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(link, field, value)
    
    db.commit()
    db.refresh(link)
    return link


@router.delete("/linked-work-items/{link_id}", status_code=204)
def delete_linked_work_item(link_id: int, db: Session = Depends(get_db)):
    """Delete a linked work item."""
    link = db.query(LinkedWorkItem).filter(LinkedWorkItem.id == link_id).first()
    if not link:
        raise HTTPException(status_code=404, detail="Linked work item not found")
    
    db.delete(link)
    db.commit()
    return None
