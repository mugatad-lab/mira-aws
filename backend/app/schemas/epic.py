"""Epic schemas."""

from pydantic import BaseModel, ConfigDict
from typing import Optional, List
from datetime import datetime


class EpicBase(BaseModel):
    """Base epic schema with common fields."""
    
    name: str
    description: Optional[str] = None


class EpicCreate(EpicBase):
    """Schema for creating a new epic."""
    
    projectId: int
    reporterId: int


class EpicUpdate(BaseModel):
    """Schema for updating an epic."""
    
    name: Optional[str] = None
    description: Optional[str] = None
    startDate: Optional[datetime] = None
    dueDate: Optional[datetime] = None


class UserSummary(BaseModel):
    """Simplified user schema."""
    
    id: int
    name: str
    
    model_config = ConfigDict(from_attributes=True)


class EpicListRead(EpicBase):
    """Schema for epic in list view."""
    
    id: int
    projectId: int
    ticketCount: int
    createdAt: datetime
    updatedAt: datetime


class EpicRead(EpicBase):
    """Schema for reading epic data."""
    
    id: int
    projectId: int
    description: Optional[str] = None
    tickets: List[str] = []  # Array of ticket IDs as strings
    startDate: Optional[datetime] = None
    dueDate: Optional[datetime] = None
    assignee: Optional[UserSummary] = None
    reporter: Optional[UserSummary] = None
    timeSpent: Optional[float] = None
    timeEstimate: Optional[float] = None
    createdAt: datetime
    updatedAt: datetime


class EpicListResponse(BaseModel):
    """Response schema for list of epics."""
    
    epics: List[EpicListRead]
    total: int
