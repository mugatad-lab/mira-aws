"""Label schemas."""

from pydantic import BaseModel, ConfigDict
from typing import Optional, List
from datetime import datetime


class LabelBase(BaseModel):
    """Base label schema with common fields."""
    
    name: str
    color: Optional[str] = None
    description: Optional[str] = None


class LabelCreate(LabelBase):
    """Schema for creating a new label."""
    
    is_default: bool = False


class LabelUpdate(BaseModel):
    """Schema for updating a label."""
    
    name: Optional[str] = None
    color: Optional[str] = None
    description: Optional[str] = None
    is_default: Optional[bool] = None


class LabelRead(LabelBase):
    """Schema for reading label data."""
    
    id: int
    is_default: bool
    created_at: datetime
    updated_at: datetime
    
    model_config = ConfigDict(from_attributes=True)


class LabelListResponse(BaseModel):
    """Response schema for list of labels."""
    
    labels: List[LabelRead]
    total: int

