"""Child Work Item schemas."""

from pydantic import BaseModel, ConfigDict
from typing import Optional
from datetime import datetime


class ChildWorkItemBase(BaseModel):
    """Base child work item schema."""
    order: Optional[int] = None


class ChildWorkItemCreate(ChildWorkItemBase):
    """Schema for creating a child work item."""
    parent_ticket_id: int
    child_ticket_id: int


class ChildWorkItemUpdate(BaseModel):
    """Schema for updating a child work item."""
    order: Optional[int] = None


class ChildWorkItemRead(ChildWorkItemBase):
    """Schema for reading child work item data."""
    id: int
    parent_ticket_id: int
    child_ticket_id: int
    created_at: datetime
    updated_at: datetime
    
    model_config = ConfigDict(from_attributes=True)


class ChildWorkItemListResponse(BaseModel):
    """Response schema for list of child work items."""
    children: list[ChildWorkItemRead]
    total: int
