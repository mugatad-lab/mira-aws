"""Linked Work Item schemas."""

from pydantic import BaseModel, ConfigDict
from typing import Optional
from datetime import datetime


class LinkedWorkItemBase(BaseModel):
    """Base linked work item schema."""
    link_type: str  # e.g., "blocks", "relates to", "duplicates", "is blocked by"


class LinkedWorkItemCreate(LinkedWorkItemBase):
    """Schema for creating a linked work item."""
    source_ticket_id: int
    target_ticket_id: int


class LinkedWorkItemUpdate(BaseModel):
    """Schema for updating a linked work item."""
    link_type: Optional[str] = None


class LinkedWorkItemRead(LinkedWorkItemBase):
    """Schema for reading linked work item data."""
    id: int
    source_ticket_id: int
    target_ticket_id: int
    created_at: datetime
    updated_at: datetime
    
    model_config = ConfigDict(from_attributes=True)


class LinkedWorkItemListResponse(BaseModel):
    """Response schema for list of linked work items."""
    links: list[LinkedWorkItemRead]
    total: int
