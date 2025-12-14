"""Backlog model."""

from typing import TYPE_CHECKING
from sqlalchemy import String, Integer, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base
from app.models.mixins import TimestampMixin

if TYPE_CHECKING:
    from app.models.project import Project
    from app.models.ticket import Ticket


class Backlog(Base, TimestampMixin):
    """Backlog model representing a collection of tickets for a project."""
    
    __tablename__ = "backlogs"
    
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    project_id: Mapped[int] = mapped_column(Integer, ForeignKey("projects.id"), nullable=False, index=True)
    
    # Relationships
    project: Mapped["Project"] = relationship("Project", back_populates="backlogs")
    tickets: Mapped[list["Ticket"]] = relationship("Ticket", back_populates="backlog")
    
    def __repr__(self):
        return f"<Backlog(id={self.id}, name='{self.name}', project_id={self.project_id})>"

