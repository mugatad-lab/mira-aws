"""Organization schemas."""

from pydantic import BaseModel, ConfigDict
from typing import Optional, List
from datetime import datetime


class OrganizationBase(BaseModel):
    """Base organization schema with common fields."""
    
    name: str
    slug: str
    domain: Optional[str] = None
    description: Optional[str] = None


class OrganizationCreate(OrganizationBase):
    """Schema for creating a new organization."""
    pass


class OrganizationUpdate(BaseModel):
    """Schema for updating an organization."""
    
    name: Optional[str] = None
    slug: Optional[str] = None
    domain: Optional[str] = None
    description: Optional[str] = None


class OrganizationRead(OrganizationBase):
    """Schema for reading organization data."""
    
    id: int
    created_at: datetime
    updated_at: datetime
    
    model_config = ConfigDict(from_attributes=True)


class OrganizationListResponse(BaseModel):
    """Response schema for list of organizations."""
    
    organizations: List[OrganizationRead]
    total: int

