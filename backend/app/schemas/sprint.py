"""Sprint schemas."""

from pydantic import BaseModel, ConfigDict
from typing import Optional, List
from datetime import datetime
from app.models.enums import SprintStatus


class SprintBase(BaseModel):
    """Base sprint schema with common fields."""
    
    name: str
    goal: Optional[str] = None


class SprintCreate(SprintBase):
    """Schema for creating a new sprint."""
    
    boardId: int
    startDate: Optional[datetime] = None
    endDate: Optional[datetime] = None


class SprintUpdate(BaseModel):
    """Schema for updating a sprint."""
    
    name: Optional[str] = None
    goal: Optional[str] = None
    startDate: Optional[datetime] = None
    endDate: Optional[datetime] = None


class TicketSummary(BaseModel):
    """Simplified ticket schema for sprint details."""
    
    id: int
    title: str
    
    model_config = ConfigDict(from_attributes=True)


class SprintListRead(SprintBase):
    """Schema for sprint in list view."""
    
    id: int
    startDate: Optional[datetime] = None
    endDate: Optional[datetime] = None
    boardId: int
    status: str
    ticketCount: int
    createdAt: datetime
    updatedAt: datetime


class SprintRead(SprintBase):
    """Schema for reading sprint data."""
    
    id: int
    startDate: Optional[datetime] = None
    endDate: Optional[datetime] = None
    boardId: int
    status: str
    tickets: List[TicketSummary] = []
    createdAt: datetime
    updatedAt: datetime


class SprintListResponse(BaseModel):
    """Response schema for list of sprints."""
    
    sprints: List[SprintListRead]
    total: int


class SprintTicketAddRequest(BaseModel):
    """Schema for adding a ticket to a sprint."""
    
    ticketId: int


class SprintTicketAddResponse(BaseModel):
    """Schema for response when adding a ticket to a sprint."""
    
    sprintId: int
    ticket: TicketSummary
    addedAt: datetime

