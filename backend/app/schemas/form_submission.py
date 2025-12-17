"""Form Submission schemas."""

from pydantic import BaseModel, ConfigDict
from typing import Optional, Dict, Any
from datetime import datetime


class FormSubmissionBase(BaseModel):
    """Base form submission schema."""
    data: Dict[str, Any]  # The submitted form data


class FormSubmissionCreate(FormSubmissionBase):
    """Schema for creating a form submission."""
    form_id: int
    submitted_by_id: Optional[int] = None
    ticket_id: Optional[int] = None


class FormSubmissionUpdate(BaseModel):
    """Schema for updating a form submission."""
    data: Optional[Dict[str, Any]] = None
    ticket_id: Optional[int] = None


class FormSubmissionRead(FormSubmissionBase):
    """Schema for reading form submission data."""
    id: int
    form_id: int
    submitted_by_id: Optional[int] = None
    ticket_id: Optional[int] = None
    created_at: datetime
    updated_at: datetime
    
    model_config = ConfigDict(from_attributes=True)


class FormSubmissionListResponse(BaseModel):
    """Response schema for list of form submissions."""
    submissions: list[FormSubmissionRead]
    total: int
