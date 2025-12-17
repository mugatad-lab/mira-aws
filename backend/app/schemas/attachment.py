"""Attachment schemas."""

from pydantic import BaseModel, ConfigDict
from typing import Optional
from datetime import datetime


class AttachmentBase(BaseModel):
    """Base attachment schema."""
    filename: str
    mime_type: str


class AttachmentCreate(AttachmentBase):
    """Schema for creating an attachment."""
    ticket_id: int
    file_path: str
    file_size: int
    uploaded_by_id: int


class AttachmentUpdate(BaseModel):
    """Schema for updating an attachment."""
    filename: Optional[str] = None


class AttachmentRead(AttachmentBase):
    """Schema for reading attachment data."""
    id: int
    ticket_id: int
    file_path: str
    file_size: int
    uploaded_by_id: int
    created_at: datetime
    updated_at: datetime
    
    model_config = ConfigDict(from_attributes=True)


class AttachmentListResponse(BaseModel):
    """Response schema for list of attachments."""
    attachments: list[AttachmentRead]
    total: int
