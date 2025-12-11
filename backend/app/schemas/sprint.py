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
    
    board_id: int
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    status: SprintStatus = SprintStatus.PLANNED


class SprintUpdate(BaseModel):
    """Schema for updating a sprint."""
    
    name: Optional[str] = None
    goal: Optional[str] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    status: Optional[SprintStatus] = None


class SprintRead(SprintBase):
    """Schema for reading sprint data."""
    
    id: int
    board_id: int
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    status: SprintStatus
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    
    model_config = ConfigDict(from_attributes=True)


class SprintListResponse(BaseModel):
    """Response schema for list of sprints."""
    
    sprints: List[SprintRead]
    total: int

