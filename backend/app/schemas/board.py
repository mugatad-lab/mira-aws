"""Board schemas."""

from pydantic import BaseModel, ConfigDict
from typing import Optional, List
from datetime import datetime
from app.models.enums import BoardType


class BoardBase(BaseModel):
    """Base board schema with common fields."""
    
    name: str
    type: BoardType = BoardType.SCRUM


class BoardCreate(BoardBase):
    """Schema for creating a new board."""
    
    project_id: int
    is_default: bool = False
    swimlanes_json: Optional[str] = None


class BoardUpdate(BaseModel):
    """Schema for updating a board."""
    
    name: Optional[str] = None
    type: Optional[BoardType] = None
    is_default: Optional[bool] = None
    swimlanes_json: Optional[str] = None


class BoardRead(BoardBase):
    """Schema for reading board data."""
    
    id: int
    project_id: int
    is_default: bool
    swimlanes_json: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    
    model_config = ConfigDict(from_attributes=True)


class BoardListResponse(BaseModel):
    """Response schema for list of boards."""
    
    boards: List[BoardRead]
    total: int

