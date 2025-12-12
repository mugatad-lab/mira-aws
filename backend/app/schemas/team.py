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
    
    default_project_id: Optional[int] = None
    memberIds: Optional[List[int]] = None


class TeamUpdate(BaseModel):
    """Schema for updating a team."""
    
    name: Optional[str] = None
    description: Optional[str] = None
    default_project_id: Optional[int] = None


class TeamMemberSummary(BaseModel):
    """Simplified team member schema for team details."""
    
    id: int
    name: str
    email: str
    
    model_config = ConfigDict(from_attributes=True)


class TeamRead(TeamBase):
    """Schema for reading team data."""
    
    id: int
    organization_id: int
    default_project_id: Optional[int] = None
    members: List[TeamMemberSummary] = []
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


class TeamProjectSummary(BaseModel):
    """Simplified project schema for team details."""
    
    id: int
    name: str
    
    model_config = ConfigDict(from_attributes=True)


class TeamDetailRead(TeamRead):
    """Enhanced team schema with members, projects, and tickets."""
    
    members: List[TeamMemberSummary] = []
    projects: List[TeamProjectSummary] = []
    tickets: List = []  # Will be empty for now, can be enhanced later
    
    model_config = ConfigDict(from_attributes=True)


class TeamProjectAddRequest(BaseModel):
    """Schema for adding a project to a team."""
    
    project_id: int


class TeamMemberAddRequest(BaseModel):
    """Schema for adding a member to a team (request body)."""
    
    userId: int


class TeamMemberAddResponse(BaseModel):
    """Schema for response when adding a member to a team."""
    
    id: int
    name: str
    email: str
    addedAt: datetime

