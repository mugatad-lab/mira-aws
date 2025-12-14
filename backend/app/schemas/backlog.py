"""Backlog schemas."""

from pydantic import BaseModel, ConfigDict
from typing import Optional, List, TYPE_CHECKING
from datetime import datetime

if TYPE_CHECKING:
    from app.schemas.ticket import TicketRead
else:
    from app.schemas.ticket import TicketRead


class BacklogBase(BaseModel):
    """Base backlog schema with common fields."""
    
    name: str


class BacklogCreate(BacklogBase):
    """Schema for creating a new backlog."""
    
    project_id: int


class BacklogUpdate(BaseModel):
    """Schema for updating a backlog."""
    
    name: Optional[str] = None


class BacklogRead(BacklogBase):
    """Schema for reading backlog data."""
    
    id: int
    project_id: int
    created_at: datetime
    updated_at: datetime
    tickets: List[TicketRead] = []
    
    model_config = ConfigDict(from_attributes=True)


class BacklogListResponse(BaseModel):
    """Response schema for list of backlogs."""
    
    backlogs: List[BacklogRead]
    total: int

