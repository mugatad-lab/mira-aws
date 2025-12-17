"""Web Links API endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional

from app.database import get_db
from app.models.web_link import WebLink
from app.models.ticket import Ticket
from app.schemas.web_link import (
    WebLinkCreate,
    WebLinkUpdate,
    WebLinkRead,
    WebLinkListResponse,
)

router = APIRouter()


@router.get("/web-links", response_model=WebLinkListResponse)
def list_web_links(
    ticket_id: Optional[int] = Query(None, alias="ticketId", description="Filter by ticket ID"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
):
    """List web links with optional filters."""
    query = db.query(WebLink)
    
    if ticket_id:
        query = query.filter(WebLink.ticket_id == ticket_id)
    
    total = query.count()
    links = query.offset(skip).limit(limit).all()
    link_reads = [WebLinkRead.model_validate(link) for link in links]
    return WebLinkListResponse(links=link_reads, total=total)


@router.get("/web-links/{link_id}", response_model=WebLinkRead)
def get_web_link(link_id: int, db: Session = Depends(get_db)):
    """Get a single web link by ID."""
    link = db.query(WebLink).filter(WebLink.id == link_id).first()
    if not link:
        raise HTTPException(status_code=404, detail="Web link not found")
    return link


@router.get("/tickets/{ticket_id}/web-links", response_model=WebLinkListResponse)
def get_ticket_web_links(
    ticket_id: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
):
    """Get all web links for a specific ticket."""
    # Verify ticket exists
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    query = db.query(WebLink).filter(WebLink.ticket_id == ticket_id)
    
    total = query.count()
    links = query.offset(skip).limit(limit).all()
    link_reads = [WebLinkRead.model_validate(link) for link in links]
    return WebLinkListResponse(links=link_reads, total=total)


@router.post("/web-links", response_model=WebLinkRead, status_code=201)
def create_web_link(link_data: WebLinkCreate, db: Session = Depends(get_db)):
    """Create a new web link."""
    # Verify ticket exists
    ticket = db.query(Ticket).filter(Ticket.id == link_data.ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    link = WebLink(**link_data.model_dump())
    db.add(link)
    db.commit()
    db.refresh(link)
    return link


@router.patch("/web-links/{link_id}", response_model=WebLinkRead)
def update_web_link(
    link_id: int,
    link_data: WebLinkUpdate,
    db: Session = Depends(get_db),
):
    """Update a web link."""
    link = db.query(WebLink).filter(WebLink.id == link_id).first()
    if not link:
        raise HTTPException(status_code=404, detail="Web link not found")
    
    update_data = link_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(link, field, value)
    
    db.commit()
    db.refresh(link)
    return link


@router.delete("/web-links/{link_id}", status_code=204)
def delete_web_link(link_id: int, db: Session = Depends(get_db)):
    """Delete a web link."""
    link = db.query(WebLink).filter(WebLink.id == link_id).first()
    if not link:
        raise HTTPException(status_code=404, detail="Web link not found")
    
    db.delete(link)
    db.commit()
    return None
