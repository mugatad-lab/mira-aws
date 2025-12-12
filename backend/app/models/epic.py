"""Epic model."""

from sqlalchemy import Column, String, Integer, Text, ForeignKey, DateTime, Float
from sqlalchemy.orm import relationship
from app.database import Base
from app.models.mixins import TimestampMixin


class Epic(Base, TimestampMixin):
    """Epic model representing large work containers."""
    
    __tablename__ = "epics"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False, index=True)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    start_date = Column(DateTime, nullable=True)
    due_date = Column(DateTime, nullable=True)
    assignee_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    reporter_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    time_spent = Column(Float, nullable=True)  # in minutes
    time_estimate = Column(Float, nullable=True)  # in minutes
    
    # Relationships
    project = relationship("Project", back_populates="epics")
    assignee = relationship("User", foreign_keys=[assignee_id], back_populates="assigned_epics")
    reporter = relationship("User", foreign_keys=[reporter_id], back_populates="reported_epics")
    tickets = relationship("Ticket", foreign_keys="Ticket.epic_id", back_populates="epic")
    
    def __repr__(self):
        return f"<Epic(id={self.id}, name='{self.name}', project_id={self.project_id})>"
