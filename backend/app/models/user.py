"""User model."""

from sqlalchemy import Column, String, Integer, Text, Enum
from sqlalchemy.orm import relationship
from app.database import Base
from app.models.mixins import TimestampMixin
from app.models.enums import UserRole


class User(Base, TimestampMixin):
    """User model representing application users."""
    
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    display_name = Column(String(255), nullable=False)
    avatar_url = Column(String(512), nullable=True)
    role = Column(Enum(UserRole), default=UserRole.MEMBER, nullable=False)
    time_zone = Column(String(100), nullable=True)
    preferences_json = Column(Text, nullable=True)  # JSON stored as text
    
    # Relationships
    team_memberships = relationship("TeamMember", back_populates="user", cascade="all, delete-orphan")
    project_memberships = relationship("ProjectMember", back_populates="user", cascade="all, delete-orphan")
    reported_tickets = relationship("Ticket", foreign_keys="Ticket.reporter_id", back_populates="reporter")
    assigned_tickets = relationship("Ticket", foreign_keys="Ticket.assignee_id", back_populates="assignee")
    assigned_epics = relationship("Epic", foreign_keys="Epic.assignee_id", back_populates="assignee")
    reported_epics = relationship("Epic", foreign_keys="Epic.reporter_id", back_populates="reporter")
    led_projects = relationship("Project", back_populates="lead")
    
    def __repr__(self):
        return f"<User(id={self.id}, email='{self.email}', display_name='{self.display_name}')>"

