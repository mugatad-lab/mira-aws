"""Child Work Items API endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional

from app.database import get_db
from app.models.child_work_item import ChildWorkItem
from app.models.ticket import Ticket
from app.schemas.child_work_item import (
    ChildWorkItemCreate,
    ChildWorkItemUpdate,
    ChildWorkItemRead,
    ChildWorkItemListResponse,
)

router = APIRouter()


@router.get("/child-work-items", response_model=ChildWorkItemListResponse)
def list_child_work_items(
    parent_ticket_id: Optional[int] = Query(None, alias="parentTicketId", description="Filter by parent ticket ID"),
    child_ticket_id: Optional[int] = Query(None, alias="childTicketId", description="Filter by child ticket ID"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
):
    """List child work items with optional filters."""
    query = db.query(ChildWorkItem)
    
    if parent_ticket_id:
        query = query.filter(ChildWorkItem.parent_ticket_id == parent_ticket_id)
    
    if child_ticket_id:
        query = query.filter(ChildWorkItem.child_ticket_id == child_ticket_id)
    
    total = query.count()
    children = query.order_by(ChildWorkItem.order.asc()).offset(skip).limit(limit).all()
    children_read = [ChildWorkItemRead.from_orm(child) for child in children]
    return ChildWorkItemListResponse(children=children_read, total=total)


@router.get("/child-work-items/{child_item_id}", response_model=ChildWorkItemRead)
def get_child_work_item(child_item_id: int, db: Session = Depends(get_db)):
    """Get a single child work item by ID."""
    child_item = db.query(ChildWorkItem).filter(ChildWorkItem.id == child_item_id).first()
    if not child_item:
        raise HTTPException(status_code=404, detail="Child work item not found")
    return child_item


@router.get("/tickets/{ticket_id}/children", response_model=ChildWorkItemListResponse)
def get_ticket_children(
    ticket_id: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
):
    """Get all child work items for a specific ticket."""
    # Verify ticket exists
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    query = db.query(ChildWorkItem).filter(ChildWorkItem.parent_ticket_id == ticket_id)
    
    total = query.count()
    children = query.order_by(ChildWorkItem.order.asc()).offset(skip).limit(limit).all()
    children_read = [ChildWorkItemRead.from_orm(child) for child in children]
    return ChildWorkItemListResponse(children=children_read, total=total)


@router.get("/tickets/{ticket_id}/parents", response_model=ChildWorkItemListResponse)
def get_ticket_parents(
    ticket_id: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
):
    """Get all parent work items for a specific ticket."""
    # Verify ticket exists
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    query = db.query(ChildWorkItem).filter(ChildWorkItem.child_ticket_id == ticket_id)
    
    total = query.count()
    children = query.offset(skip).limit(limit).all()
    children_read = [ChildWorkItemRead.from_orm(child) for child in children]
    return ChildWorkItemListResponse(children=children_read, total=total)


@router.post("/child-work-items", response_model=ChildWorkItemRead, status_code=201)
def create_child_work_item(child_data: ChildWorkItemCreate, db: Session = Depends(get_db)):
    """Create a new child work item."""
    # Verify both tickets exist
    parent_ticket = db.query(Ticket).filter(Ticket.id == child_data.parent_ticket_id).first()
    if not parent_ticket:
        raise HTTPException(status_code=404, detail="Parent ticket not found")
    
    child_ticket = db.query(Ticket).filter(Ticket.id == child_data.child_ticket_id).first()
    if not child_ticket:
        raise HTTPException(status_code=404, detail="Child ticket not found")
    
    # Prevent setting a ticket as its own child
    if child_data.parent_ticket_id == child_data.child_ticket_id:
        raise HTTPException(status_code=400, detail="Cannot set a ticket as its own child")
    
    # Check if relationship already exists
    existing_child = db.query(ChildWorkItem).filter(
        ChildWorkItem.parent_ticket_id == child_data.parent_ticket_id,
        ChildWorkItem.child_ticket_id == child_data.child_ticket_id
    ).first()
    
    if existing_child:
        raise HTTPException(status_code=400, detail="This child relationship already exists")
    
    # If order not provided, set to max + 1
    if child_data.order is None:
        max_order = db.query(ChildWorkItem.order).filter(
            ChildWorkItem.parent_ticket_id == child_data.parent_ticket_id
        ).order_by(ChildWorkItem.order.desc()).first()
        child_data.order = (max_order[0] + 1) if max_order and max_order[0] is not None else 0
    
    child_item = ChildWorkItem(**child_data.model_dump())
    db.add(child_item)
    db.commit()
    db.refresh(child_item)
    return child_item


@router.patch("/child-work-items/{child_item_id}", response_model=ChildWorkItemRead)
def update_child_work_item(
    child_item_id: int,
    child_data: ChildWorkItemUpdate,
    db: Session = Depends(get_db),
):
    """Update a child work item."""
    child_item = db.query(ChildWorkItem).filter(ChildWorkItem.id == child_item_id).first()
    if not child_item:
        raise HTTPException(status_code=404, detail="Child work item not found")
    
    update_data = child_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(child_item, field, value)
    
    db.commit()
    db.refresh(child_item)
    return child_item


@router.delete("/child-work-items/{child_item_id}", status_code=204)
def delete_child_work_item(child_item_id: int, db: Session = Depends(get_db)):
    """Delete a child work item."""
    child_item = db.query(ChildWorkItem).filter(ChildWorkItem.id == child_item_id).first()
    if not child_item:
        raise HTTPException(status_code=404, detail="Child work item not found")
    
    db.delete(child_item)
    db.commit()
    return None
