"""Status schemas."""

from pydantic import BaseModel, ConfigDict
from typing import Optional, List
from datetime import datetime


class StatusBase(BaseModel):
    """Base status schema with common fields."""
    
    name: str
    category: str  # Plain string for flexibility (e.g., "todo", "in-progress", "done")
    color: Optional[str] = None
    order: Optional[int] = None


class StatusCreate(StatusBase):
    """Schema for creating a new status."""
    
    is_default: bool = False


class StatusUpdate(BaseModel):
    """Schema for updating a status."""
    
    name: Optional[str] = None
    category: Optional[str] = None
    color: Optional[str] = None
    order: Optional[int] = None
    is_default: Optional[bool] = None


class StatusRead(StatusBase):
    """Schema for reading status data."""
    
    id: int
    is_default: bool
    created_at: datetime
    updated_at: datetime
    
    model_config = ConfigDict(from_attributes=True)


class StatusListResponse(BaseModel):
    """Response schema for list of statuses."""
    
    statuses: List[StatusRead]
    total: int

