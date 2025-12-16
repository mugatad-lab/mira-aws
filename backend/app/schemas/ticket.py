"""Ticket schemas."""

from pydantic import BaseModel, ConfigDict, computed_field, model_validator, field_validator
from typing import Optional, List
from datetime import datetime
from app.models.enums import TicketStatus, TicketType, Priority
from app.schemas.label import LabelRead


class TicketBase(BaseModel):
    """Base ticket schema with common fields."""
    
    summary: str
    description: Optional[str] = None
    type: TicketType = TicketType.TASK
    priority: Priority = Priority.MEDIUM
    
    @model_validator(mode='before')
    @classmethod
    def set_summary_from_title(cls, data):
        """Set summary from title if summary is not provided."""
        if isinstance(data, dict):
            # If title is provided but summary is not, use title as summary
            if 'summary' not in data or not data.get('summary'):
                if 'title' in data and data.get('title'):
                    data['summary'] = data['title']
            # If summary is provided but title is not, use summary as title
            if 'title' not in data or not data.get('title'):
                if 'summary' in data and data.get('summary'):
                    data['title'] = data['summary']
        return data


class TicketCreate(TicketBase):
    """Schema for creating a new ticket."""
    
    project_id: int
    board_id: Optional[int] = None
    sprint_id: Optional[int] = None
    epic_id: Optional[int] = None
    reporter_id: int
    assignee_id: Optional[int] = None
    requester_id: Optional[int] = None
    team_id: Optional[int] = None
    status: TicketStatus = TicketStatus.BACKLOG
    story_points: Optional[float] = None
    rank: Optional[str] = None
    due_date: Optional[datetime] = None
    start_date: Optional[datetime] = None
    labelIds: Optional[List[int]] = None  # List of label IDs to associate with ticket


class TicketUpdate(BaseModel):
    """Schema for updating a ticket."""
    
    summary: Optional[str] = None
    title: Optional[str] = None  # Alias for summary
    description: Optional[str] = None
    type: Optional[TicketType] = None
    priority: Optional[Priority] = None
    status: Optional[TicketStatus] = None
    assignee_id: Optional[int] = None
    requester_id: Optional[int] = None
    team_id: Optional[int] = None
    board_id: Optional[int] = None
    sprint_id: Optional[int] = None
    epic_id: Optional[int] = None
    story_points: Optional[float] = None
    rank: Optional[str] = None
    due_date: Optional[datetime] = None
    start_date: Optional[datetime] = None
    labelIds: Optional[List[int]] = None  # List of label IDs to associate with ticket


class TicketRead(TicketBase):
    """Schema for reading ticket data."""
    
    id: int
    project_id: int
    board_id: Optional[int] = None
    sprint_id: Optional[int] = None
    epic_id: Optional[int] = None
    sequence_num: int
    status: TicketStatus
    reporter_id: int
    assignee_id: Optional[int] = None
    requester_id: Optional[int] = None
    team_id: Optional[int] = None
    story_points: Optional[float] = None
    rank: Optional[str] = None
    due_date: Optional[datetime] = None
    start_date: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    labels: Optional[List[LabelRead]] = None  # List of labels associated with ticket
    
    model_config = ConfigDict(from_attributes=True)
    
    @model_validator(mode='after')
    def set_title_from_summary(self):
        """Set title from summary if not provided."""
        if self.title is None and self.summary:
            self.title = self.summary
        elif self.summary is None and self.title:
            self.summary = self.title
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

