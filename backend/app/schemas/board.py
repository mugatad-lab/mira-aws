"""Board schemas."""

from pydantic import BaseModel, ConfigDict
from typing import Optional, List
from datetime import datetime
from app.models.enums import BoardType


class BoardBase(BaseModel):
    """Base board schema with common fields."""
    
    name: str
    description: Optional[str] = None
    type: BoardType = BoardType.SCRUM


class BoardCreate(BoardBase):
    """Schema for creating a new board."""
    
    projectId: int


class BoardUpdate(BaseModel):
    """Schema for updating a board."""
    
    name: Optional[str] = None
    description: Optional[str] = None


class SprintSummary(BaseModel):
    """Simplified sprint schema for board details."""
    
    id: int
    name: str
    status: str
    
    model_config = ConfigDict(from_attributes=True)


class BoardColumnSummary(BaseModel):
    """Board column schema."""
    
    id: int
    name: str
    type: str
    color: Optional[str] = None
    order: int = 1
    isDefault: bool = False
    
    model_config = ConfigDict(from_attributes=True)


class BoardListRead(BoardBase):
    """Schema for board in list view."""
    
    id: int
    projectId: int
    columnCount: int
    activeSprintCount: int
    boardColumns: List[BoardColumnSummary] = []
    sprints: List[SprintSummary] = []
    createdAt: datetime
    updatedAt: datetime


class BoardRead(BoardBase):
    """Schema for reading board data."""
    
    id: int
    projectId: int
    activeSprints: List[SprintSummary] = []
    boardColumns: List[BoardColumnSummary] = []
    createdAt: datetime
    updatedAt: datetime


class BoardListResponse(BaseModel):
    """Response schema for list of boards."""
    
    boards: List[BoardListRead]
    total: int


class BoardColumnCreate(BaseModel):
    """Schema for creating a board column."""
    
    name: str
    type: str
    order: Optional[int] = None
    color: Optional[str] = None
    isDefault: bool = False


class BoardColumnBatchCreate(BaseModel):
    """Schema for creating multiple board columns at once."""
    
    columns: List["BoardColumnCreate"]


class BoardColumnUpdate(BaseModel):
    """Schema for updating a board column."""
    
    name: Optional[str] = None
    color: Optional[str] = None
    order: Optional[int] = None
    isDefault: Optional[bool] = None


class BoardColumnRead(BaseModel):
    """Schema for reading board column data."""
    
    id: int
    name: str
    type: str
    color: Optional[str] = None
    order: int = 1
    isDefault: bool = False
    createdAt: datetime
    updatedAt: datetime
    
    model_config = ConfigDict(from_attributes=True)
