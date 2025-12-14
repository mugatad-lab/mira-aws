"""Project schemas."""

from pydantic import BaseModel, ConfigDict
from typing import Optional, List
from datetime import datetime
from app.models.enums import ProjectStatus, UserRole


class ProjectBase(BaseModel):
    """Base project schema with common fields."""
    
    key: str
    name: str
    description: Optional[str] = None


class ProjectCreate(ProjectBase):
    """Schema for creating a new project."""
    
    category: Optional[str] = None  # e.g., "software", "business", "marketing"
    access: Optional[str] = None  # "open", "limited", or "private" - defaults to "open"
    leadId: Optional[int] = None
    memberIds: Optional[List[int]] = None


class ProjectUpdate(BaseModel):
    """Schema for updating a project."""
    
    name: Optional[str] = None
    description: Optional[str] = None
    access: Optional[str] = None  # "open", "limited", or "private"
    category: Optional[str] = None  # e.g., "software", "business", "marketing"


class UserSummary(BaseModel):
    """Simplified user schema."""
    
    id: int
    name: str
    email: Optional[str] = None
    
    model_config = ConfigDict(from_attributes=True)


class ProjectMemberSummary(BaseModel):
    """Project member schema for project details."""
    
    id: int
    name: str
    email: str
    role: str
    
    model_config = ConfigDict(from_attributes=True)


class BoardSummary(BaseModel):
    """Simplified board schema."""
    
    id: int
    name: str
    
    model_config = ConfigDict(from_attributes=True)


class ProjectListRead(ProjectBase):
    """Schema for project in list view."""
    
    id: int
    isActive: bool
    category: Optional[str] = None
    lead: Optional[UserSummary] = None
    memberCount: int
    members: List[ProjectMemberSummary] = []
    ticketCount: int
    createdAt: datetime
    updatedAt: datetime


class ProjectRead(ProjectBase):
    """Schema for reading project data."""
    
    id: int
    isActive: bool
    access: Optional[str] = None
    category: Optional[str] = None
    lead: Optional[UserSummary] = None
    members: List[ProjectMemberSummary] = []
    boards: List[BoardSummary] = []
    sprints: List = []  # Will be empty for now
    iconUrl: Optional[str] = None
    createdAt: datetime
    updatedAt: datetime


class ProjectListResponse(BaseModel):
    """Response schema for list of projects."""
    
    projects: List[ProjectListRead]
    total: int


class ProjectMemberAddRequest(BaseModel):
    """Schema for adding a member to a project."""
    
    userId: int
    role: str = "member"


class ProjectMemberAddResponse(BaseModel):
    """Schema for response when adding a member to a project."""
    
    id: int
    name: str
    email: str
    role: str
    addedAt: datetime


class ProjectMemberUpdateRequest(BaseModel):
    """Schema for updating a project member role."""
    
    role: str


class ProjectMemberUpdateResponse(BaseModel):
    """Schema for response when updating a project member."""
    
    id: int
    name: str
    role: str
    updatedAt: datetime

