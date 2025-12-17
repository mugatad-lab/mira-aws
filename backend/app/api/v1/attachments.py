"""Attachments API endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import Optional
import os
from pathlib import Path
import shutil

from app.database import get_db
from app.models.attachment import Attachment
from app.models.ticket import Ticket
from app.schemas.attachment import (
    AttachmentCreate,
    AttachmentUpdate,
    AttachmentRead,
    AttachmentListResponse,
)

router = APIRouter()

# Directory for storing attachments
UPLOAD_DIR = Path("uploads/attachments")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


@router.get("/attachments", response_model=AttachmentListResponse)
def list_attachments(
    ticket_id: Optional[int] = Query(None, alias="ticketId", description="Filter by ticket ID"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
):
    """List attachments with optional filters."""
    query = db.query(Attachment)
    
    if ticket_id:
        query = query.filter(Attachment.ticket_id == ticket_id)
    
    total = query.count()
    attachments = query.offset(skip).limit(limit).all()
    attachment_reads = [AttachmentRead.from_orm(att) for att in attachments]
    return AttachmentListResponse(attachments=attachment_reads, total=total)


@router.get("/attachments/{attachment_id}", response_model=AttachmentRead)
def get_attachment(attachment_id: int, db: Session = Depends(get_db)):
    """Get a single attachment by ID."""
    attachment = db.query(Attachment).filter(Attachment.id == attachment_id).first()
    if not attachment:
        raise HTTPException(status_code=404, detail="Attachment not found")
    return attachment


@router.get("/tickets/{ticket_id}/attachments", response_model=AttachmentListResponse)
def get_ticket_attachments(
    ticket_id: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
):
    """Get all attachments for a specific ticket."""
    # Verify ticket exists
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    query = db.query(Attachment).filter(Attachment.ticket_id == ticket_id)
    
    total = query.count()
    attachments = query.offset(skip).limit(limit).all()
    attachment_reads = [AttachmentRead.from_orm(att) for att in attachments]
    return AttachmentListResponse(attachments=attachment_reads, total=total)


@router.post("/attachments/upload", response_model=AttachmentRead, status_code=201)
async def upload_attachment(
    ticket_id: int = Form(...),
    uploaded_by_id: int = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    """Upload a new attachment for a ticket."""
    # Verify ticket exists
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")

    # Generate unique filename
    if not file.filename:
        raise HTTPException(status_code=400, detail="No filename provided.")

    file_extension = Path(file.filename).suffix
    safe_filename = Path(file.filename).stem  # Avoid using None or unsafe names
    file_path = UPLOAD_DIR / f"{ticket_id}_{safe_filename}{file_extension}"

    # Handle duplicate filenames
    counter = 1

    while file_path.exists():
        file_path = UPLOAD_DIR / f"{ticket_id}_{Path(file.filename).stem}_{counter}{file_extension}"
        counter += 1
    
    # Save file
    try:
        with file_path.open("wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to upload file: {str(e)}")
    
    # Get file size
    file_size = file_path.stat().st_size
    
    # Create attachment record
    attachment_data = AttachmentCreate(
        ticket_id=ticket_id,
        filename=file.filename,
        file_path=str(file_path),
        file_size=file_size,
        mime_type=file.content_type or "application/octet-stream",
        uploaded_by_id=uploaded_by_id,
    )
    
    attachment = Attachment(**attachment_data.model_dump())
    db.add(attachment)
    db.commit()
    db.refresh(attachment)
    return attachment


@router.post("/attachments", response_model=AttachmentRead, status_code=201)
def create_attachment(attachment_data: AttachmentCreate, db: Session = Depends(get_db)):
    """Create a new attachment record (without file upload)."""
    # Verify ticket exists
    ticket = db.query(Ticket).filter(Ticket.id == attachment_data.ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    attachment = Attachment(**attachment_data.model_dump())
    db.add(attachment)
    db.commit()
    db.refresh(attachment)
    return attachment


@router.patch("/attachments/{attachment_id}", response_model=AttachmentRead)
def update_attachment(
    attachment_id: int,
    attachment_data: AttachmentUpdate,
    db: Session = Depends(get_db),
):
    """Update an attachment."""
    attachment = db.query(Attachment).filter(Attachment.id == attachment_id).first()
    if not attachment:
        raise HTTPException(status_code=404, detail="Attachment not found")
    
    update_data = attachment_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(attachment, field, value)
    
    db.commit()
    db.refresh(attachment)
    return attachment


@router.delete("/attachments/{attachment_id}", status_code=204)
def delete_attachment(attachment_id: int, db: Session = Depends(get_db)):
    """Delete an attachment."""
    attachment = db.query(Attachment).filter(Attachment.id == attachment_id).first()
    if not attachment:
        raise HTTPException(status_code=404, detail="Attachment not found")
    
    # Delete physical file
    try:
        file_path = Path(attachment.file_path)
        if file_path.exists():
            file_path.unlink()
    except Exception as e:
        # Log error but continue with database deletion
        print(f"Warning: Failed to delete file {attachment.file_path}: {str(e)}")
    
    db.delete(attachment)
    db.commit()
    return None
