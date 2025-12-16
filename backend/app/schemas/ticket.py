"""Ticket schemas."""

from pydantic import BaseModel, ConfigDict, computed_field, model_validator
from typing import Optional, List
from datetime import datetime
from app.models.enums import TicketStatus, TicketType, Priority


class TicketBase(BaseModel):
    """Base ticket schema with common fields."""
    
    summary: str
    description: Optional[str] = None
    type: TicketType = TicketType.TASK
    priority: Priority = Priority.MEDIUM


class TicketCreate(TicketBase):
    """Schema for creating a new ticket."""
    
    project_id: int
    board_id: Optional[int] = None
    sprint_id: Optional[int] = None
    reporter_id: int
    assignee_id: Optional[int] = None
    status: TicketStatus = TicketStatus.BACKLOG
    story_points: Optional[float] = None
    rank: Optional[str] = None


class TicketUpdate(BaseModel):
    """Schema for updating a ticket."""
    
    summary: Optional[str] = None
    description: Optional[str] = None
    type: Optional[TicketType] = None
    priority: Optional[Priority] = None
    status: Optional[TicketStatus] = None
    assignee_id: Optional[int] = None
    board_id: Optional[int] = None
    sprint_id: Optional[int] = None
    story_points: Optional[float] = None
    rank: Optional[str] = None


class TicketRead(TicketBase):
    """Schema for reading ticket data."""
    
    id: int
    project_id: int
    board_id: Optional[int] = None
    sprint_id: Optional[int] = None
    sequence_num: int
    status: TicketStatus
    reporter_id: int
    assignee_id: Optional[int] = None
    story_points: Optional[float] = None
    rank: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    title: Optional[str] = None  # Alias for summary to match frontend expectations
    
    model_config = ConfigDict(from_attributes=True)
    
    @model_validator(mode='after')
    def set_title_from_summary(self):
        """Set title from summary if not provided."""
        if self.title is None:
            self.title = self.summary
        return self


class TicketListResponse(BaseModel):
    """Response schema for list of tickets."""
    
    tickets: List[TicketRead]
    total: int


class TicketMoveRequest(BaseModel):
    """Schema for moving a ticket."""
    ticket_id: int
    board_id: Optional[int] = None
    sprint_id: Optional[int] = None
    rank: Optional[str] = None


class TicketSprintUpdateRequest(BaseModel):
    """Schema for updating a ticket's sprint assignment."""
    sprintId: int

