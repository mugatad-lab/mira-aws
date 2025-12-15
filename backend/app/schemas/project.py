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


# Summary API Schemas
class MetricCard(BaseModel):
    """Metric card for summary dashboard."""
    count: int
    label: str
    period: str  # e.g., "in the last 7 days", "in the next 7 days"


class StatusCount(BaseModel):
    """Status count for status overview."""
    status: str
    count: int


class StatusOverview(BaseModel):
    """Status overview for summary dashboard."""
    total: int
    statuses: List[StatusCount]


class PriorityCount(BaseModel):
    """Priority count for priority breakdown."""
    priority: str
    count: int


class PriorityBreakdown(BaseModel):
    """Priority breakdown for summary dashboard."""
    priorities: List[PriorityCount]


class WorkTypePercentage(BaseModel):
    """Work type percentage for types of work."""
    type: str
    percentage: float


class TypesOfWork(BaseModel):
    """Types of work breakdown for summary dashboard."""
    types: List[WorkTypePercentage]


class TeamMemberWorkload(BaseModel):
    """Team member workload for team workload."""
    userId: int
    name: str
    email: Optional[str] = None
    workloadPercentage: float


class TeamWorkload(BaseModel):
    """Team workload for summary dashboard."""
    members: List[TeamMemberWorkload]


class EpicProgressStatus(BaseModel):
    """Epic progress status breakdown."""
    status: str  # "done", "in-progress", "to-do"
    percentage: float


class EpicProgress(BaseModel):
    """Epic progress for summary dashboard."""
    epicId: int
    name: str
    statuses: List[EpicProgressStatus]


class EpicProgressList(BaseModel):
    """List of epic progress."""
    epics: List[EpicProgress]


class ProjectSummaryResponse(BaseModel):
    """Response schema for project summary."""
    metrics: List[MetricCard]
    statusOverview: StatusOverview
    priorityBreakdown: PriorityBreakdown
    typesOfWork: TypesOfWork
    teamWorkload: TeamWorkload
    epicProgress: EpicProgressList

