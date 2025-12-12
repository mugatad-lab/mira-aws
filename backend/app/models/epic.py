"""Epic model."""

from datetime import datetime
from typing import Optional, TYPE_CHECKING
from sqlalchemy import String, Integer, Text, ForeignKey, DateTime, Float
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base
from app.models.mixins import TimestampMixin

if TYPE_CHECKING:
    from app.models.project import Project
    from app.models.user import User
    from app.models.ticket import Ticket


class Epic(Base, TimestampMixin):
    """Epic model representing large work containers."""
    
    __tablename__ = "epics"
    
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    project_id: Mapped[int] = mapped_column(Integer, ForeignKey("projects.id"), nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    start_date: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    due_date: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    assignee_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    reporter_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    time_spent: Mapped[Optional[float]] = mapped_column(Float, nullable=True)  # in minutes
    time_estimate: Mapped[Optional[float]] = mapped_column(Float, nullable=True)  # in minutes
    
    # Relationships
    project: Mapped["Project"] = relationship("Project", back_populates="epics")
    assignee: Mapped[Optional["User"]] = relationship("User", foreign_keys="Epic.assignee_id", back_populates="assigned_epics")
    reporter: Mapped["User"] = relationship("User", foreign_keys="Epic.reporter_id", back_populates="reported_epics")
    tickets: Mapped[list["Ticket"]] = relationship("Ticket", foreign_keys="Ticket.epic_id", back_populates="epic")
    
    def __repr__(self):
        return f"<Epic(id={self.id}, name='{self.name}', project_id={self.project_id})>"
