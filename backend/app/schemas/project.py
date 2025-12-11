"""Project schemas."""

from pydantic import BaseModel, ConfigDict
from typing import Optional, List
from datetime import datetime
from app.models.enums import ProjectStatus


class ProjectBase(BaseModel):
    """Base project schema with common fields."""
    
    key: str
    name: str
    description: Optional[str] = None


class ProjectCreate(ProjectBase):
    """Schema for creating a new project."""
    
    organization_id: int
    team_id: Optional[int] = None
    lead_id: Optional[int] = None
    status: ProjectStatus = ProjectStatus.ACTIVE


class ProjectUpdate(BaseModel):
    """Schema for updating a project."""
    
    name: Optional[str] = None
    description: Optional[str] = None
    status: Optional[ProjectStatus] = None
    team_id: Optional[int] = None
    lead_id: Optional[int] = None


class ProjectRead(ProjectBase):
    """Schema for reading project data."""
    
    id: int
    organization_id: int
    team_id: Optional[int] = None
    lead_id: Optional[int] = None
    status: ProjectStatus
    created_at: datetime
    updated_at: datetime
    
    model_config = ConfigDict(from_attributes=True)


class ProjectListResponse(BaseModel):
    """Response schema for list of projects."""
    
    projects: List[ProjectRead]
    total: int

