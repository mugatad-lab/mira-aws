"""Ticket schemas."""

from pydantic import BaseModel, ConfigDict, computed_field, model_validator
from typing import Optional, List
from datetime import datetime
from app.models.enums import TicketType, Priority


class TicketBase(BaseModel):
    """Base ticket schema with common fields."""
    
    summary: Optional[str] = None  # Made optional to allow title as alternative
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
    status: str = "backlog"
    story_points: Optional[float] = None
    rank: Optional[str] = None
    title: Optional[str] = None  # Frontend sends title, maps to summary
    
    @model_validator(mode='after')
    def set_summary_from_title(self):
        """Use title as summary if summary is not provided."""
        if not self.summary and self.title:
            self.summary = self.title
        elif not self.summary:
            self.summary = ""  # Default to empty string
        return self


class TicketUpdate(BaseModel):
    """Schema for updating a ticket."""
    
    summary: Optional[str] = None
    title: Optional[str] = None  # Frontend sends title, maps to summary
    description: Optional[str] = None
    type: Optional[TicketType] = None
    priority: Optional[Priority] = None
    status: Optional[str] = None
    assignee_id: Optional[int] = None
    board_id: Optional[int] = None
    sprint_id: Optional[int] = None
    story_points: Optional[float] = None
    rank: Optional[str] = None
    
    @model_validator(mode='after')
    def set_summary_from_title(self):
        """Use title as summary if summary is not provided but title is."""
        if self.title and not self.summary:
            self.summary = self.title
        return self


class TicketRead(TicketBase):
    """Schema for reading ticket data."""
    
    id: int
    project_id: int
    board_id: Optional[int] = None
    sprint_id: Optional[int] = None
    sequence_num: int
    status: str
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

