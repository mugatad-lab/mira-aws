"""User model."""

from typing import Optional, TYPE_CHECKING
from sqlalchemy import String, Integer, Text, Enum
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base
from app.models.mixins import TimestampMixin
from app.models.enums import UserRole

if TYPE_CHECKING:
    from app.models.team import TeamMember
    from app.models.project import ProjectMember, Project
    from app.models.ticket import Ticket
    from app.models.epic import Epic
    from app.models.comment import Comment


class User(Base, TimestampMixin):
    """User model representing application users."""
    
    __tablename__ = "users"
    
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    display_name: Mapped[str] = mapped_column(String(255), nullable=False)
    avatar_url: Mapped[Optional[str]] = mapped_column(String(512), nullable=True)
    role: Mapped[UserRole] = mapped_column(Enum(UserRole), default=UserRole.MEMBER, nullable=False)
    time_zone: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    preferences_json: Mapped[Optional[str]] = mapped_column(Text, nullable=True)  # JSON stored as text
    
    # Relationships
    team_memberships: Mapped[list["TeamMember"]] = relationship("TeamMember", back_populates="user", cascade="all, delete-orphan")
    project_memberships: Mapped[list["ProjectMember"]] = relationship("ProjectMember", back_populates="user", cascade="all, delete-orphan")
    reported_tickets: Mapped[list["Ticket"]] = relationship("Ticket", foreign_keys="Ticket.reporter_id", back_populates="reporter")
    assigned_tickets: Mapped[list["Ticket"]] = relationship("Ticket", foreign_keys="Ticket.assignee_id", back_populates="assignee")
    assigned_epics: Mapped[list["Epic"]] = relationship("Epic", foreign_keys="Epic.assignee_id", back_populates="assignee")
    reported_epics: Mapped[list["Epic"]] = relationship("Epic", foreign_keys="Epic.reporter_id", back_populates="reporter")
    led_projects: Mapped[list["Project"]] = relationship("Project", foreign_keys="Project.lead_id", back_populates="lead")
    authored_comments: Mapped[list["Comment"]] = relationship("Comment", foreign_keys="Comment.author_id", back_populates="author")
    
    def __repr__(self):
        return f"<User(id={self.id}, email='{self.email}', display_name='{self.display_name}')>"

