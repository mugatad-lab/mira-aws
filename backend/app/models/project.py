"""Project and ProjectMember models."""

from datetime import datetime
from typing import Optional, TYPE_CHECKING
from sqlalchemy import String, Integer, Text, ForeignKey, Enum, DateTime
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func
from app.database import Base
from app.models.mixins import TimestampMixin
from app.models.enums import ProjectStatus, UserRole, ProjectAccess

if TYPE_CHECKING:
    from app.models.organization import Organization
    from app.models.team import Team
    from app.models.user import User
    from app.models.board import Board
    from app.models.ticket import Ticket
    from app.models.epic import Epic
    from app.models.backlog import Backlog


class Project(Base, TimestampMixin):
    """Project model representing work projects."""
    
    __tablename__ = "projects"
    
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    organization_id: Mapped[int] = mapped_column(Integer, ForeignKey("organizations.id"), nullable=False, index=True)
    team_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("teams.id"), nullable=True, index=True)
    key: Mapped[str] = mapped_column(String(20), unique=True, nullable=False, index=True)  # e.g., "MIRA"
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    category: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)  # e.g., "software", "business", "marketing"
    status: Mapped[ProjectStatus] = mapped_column(Enum(ProjectStatus), default=ProjectStatus.ACTIVE, nullable=False)
    access: Mapped[ProjectAccess] = mapped_column(Enum(ProjectAccess), default=ProjectAccess.OPEN, nullable=False)
    lead_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("users.id"), nullable=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=func.now(), nullable=False)
    
    # Relationships
    organization: Mapped["Organization"] = relationship("Organization", back_populates="projects")
    team: Mapped[Optional["Team"]] = relationship("Team", foreign_keys="Project.team_id", back_populates="projects")
    lead: Mapped[Optional["User"]] = relationship("User", foreign_keys="Project.lead_id", back_populates="led_projects")
    boards: Mapped[list["Board"]] = relationship("Board", back_populates="project", cascade="all, delete-orphan")
    tickets: Mapped[list["Ticket"]] = relationship("Ticket", back_populates="project", cascade="all, delete-orphan")
    members: Mapped[list["ProjectMember"]] = relationship("ProjectMember", back_populates="project", cascade="all, delete-orphan")
    epics: Mapped[list["Epic"]] = relationship("Epic", back_populates="project", cascade="all, delete-orphan")
    backlogs: Mapped[list["Backlog"]] = relationship("Backlog", back_populates="project", cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<Project(id={self.id}, key='{self.key}', name='{self.name}')>"


class ProjectMember(Base):
    """Association table for project membership with role."""
    
    __tablename__ = "project_members"
    
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    project_id: Mapped[int] = mapped_column(Integer, ForeignKey("projects.id"), nullable=False, index=True)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    role: Mapped[UserRole] = mapped_column(Enum(UserRole), default=UserRole.MEMBER, nullable=False)
    joined_at: Mapped[datetime] = mapped_column(DateTime, default=func.now(), nullable=False)
    
    # Relationships
    project: Mapped["Project"] = relationship("Project", back_populates="members")
    user: Mapped["User"] = relationship("User", back_populates="project_memberships")
    
    def __repr__(self):
        return f"<ProjectMember(project_id={self.project_id}, user_id={self.user_id}, role='{self.role}')>"

