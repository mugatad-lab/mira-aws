"""Form schemas."""

from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, Dict, Any
from datetime import datetime


class FormBase(BaseModel):
    """Base form schema."""
    title: str
    description: Optional[str] = None
    form_schema: Dict[str, Any] = Field(..., alias="schema")  # JSON schema defining form fields
    is_active: bool = True
    
    model_config = ConfigDict(populate_by_name=True)


class FormCreate(FormBase):
    """Schema for creating a form."""
    project_id: Optional[int] = None
    created_by_id: Optional[int] = None


class FormUpdate(BaseModel):
    """Schema for updating a form."""
    title: Optional[str] = None
    description: Optional[str] = None
    form_schema: Optional[Dict[str, Any]] = Field(None, alias="schema")
    is_active: Optional[bool] = None
    
    model_config = ConfigDict(populate_by_name=True)


class FormRead(FormBase):
    """Schema for reading form data."""
    id: int
    project_id: Optional[int] = None
    created_by_id: Optional[int] = None
    created_at: datetime
    updated_at: datetime
    
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


class FormListResponse(BaseModel):
    """Response schema for list of forms."""
    forms: list[FormRead]
    total: int
