"""Web Link schemas."""

from pydantic import BaseModel, ConfigDict, HttpUrl
from typing import Optional
from datetime import datetime


class WebLinkBase(BaseModel):
    """Base web link schema."""
    url: str
    title: Optional[str] = None
    description: Optional[str] = None


class WebLinkCreate(WebLinkBase):
    """Schema for creating a web link."""
    ticket_id: int


class WebLinkUpdate(BaseModel):
    """Schema for updating a web link."""
    url: Optional[str] = None
    title: Optional[str] = None
    description: Optional[str] = None


class WebLinkRead(WebLinkBase):
    """Schema for reading web link data."""
    id: int
    ticket_id: int
    created_at: datetime
    updated_at: datetime
    
    model_config = ConfigDict(from_attributes=True)


class WebLinkListResponse(BaseModel):
    """Response schema for list of web links."""
    links: list[WebLinkRead]
    total: int
