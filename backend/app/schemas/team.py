"""Team schemas."""

from pydantic import BaseModel, ConfigDict
from typing import Optional, List
from datetime import datetime
from app.models.enums import TeamMemberRole


class TeamBase(BaseModel):
    """Base team schema with common fields."""
    
    name: str
    description: Optional[str] = None


class TeamCreate(TeamBase):
    """Schema for creating a new team."""
    
    organization_id: int
    default_project_id: Optional[int] = None


class TeamUpdate(BaseModel):
    """Schema for updating a team."""
    
    name: Optional[str] = None
    description: Optional[str] = None
    default_project_id: Optional[int] = None


class TeamRead(TeamBase):
    """Schema for reading team data."""
    
    id: int
    organization_id: int
    default_project_id: Optional[int] = None
    created_at: datetime
    updated_at: datetime
    
    model_config = ConfigDict(from_attributes=True)


class TeamListResponse(BaseModel):
    """Response schema for list of teams."""
    
    teams: List[TeamRead]
    total: int


class TeamMemberCreate(BaseModel):
    """Schema for adding a member to a team."""
    
    team_id: int
    user_id: int
    role: TeamMemberRole = TeamMemberRole.MEMBER


class TeamMemberRead(BaseModel):
    """Schema for reading team member data."""
    
    id: int
    team_id: int
    user_id: int
    role: TeamMemberRole
    joined_at: datetime
    
    model_config = ConfigDict(from_attributes=True)

