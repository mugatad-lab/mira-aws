"""Ticket model."""

from sqlalchemy import Column, String, Integer, Text, ForeignKey, Float, Enum
from sqlalchemy.orm import relationship
from app.database import Base
from app.models.mixins import TimestampMixin
from app.models.enums import TicketStatus, TicketType, Priority


class Ticket(Base, TimestampMixin):
    """Ticket model representing work items."""
    
    __tablename__ = "tickets"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False, index=True)
    board_id = Column(Integer, ForeignKey("boards.id"), nullable=True, index=True)
    sprint_id = Column(Integer, ForeignKey("sprints.id"), nullable=True, index=True)
    epic_id = Column(Integer, ForeignKey("epics.id"), nullable=True, index=True)
    
    # Ticket key is project-specific (e.g., MIRA-123)
    # We store sequence_num and derive full key in application layer
    sequence_num = Column(Integer, nullable=False)
    
    summary = Column(String(500), nullable=False)
    description = Column(Text, nullable=True)
    
    status = Column(Enum(TicketStatus), default=TicketStatus.BACKLOG, nullable=False, index=True)
    type = Column(Enum(TicketType), default=TicketType.TASK, nullable=False)
    priority = Column(Enum(Priority), default=Priority.MEDIUM, nullable=False)
    
    reporter_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    assignee_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    
    story_points = Column(Float, nullable=True)
    rank = Column(String(255), nullable=True)  # For ordering (lexicographic rank)
    
    # Relationships
    project = relationship("Project", back_populates="tickets")
    board = relationship("Board", back_populates="tickets")
    sprint = relationship("Sprint", back_populates="tickets")
    epic = relationship("Epic", foreign_keys=[epic_id], back_populates="tickets")
    reporter = relationship("User", foreign_keys=[reporter_id], back_populates="reported_tickets")
    assignee = relationship("User", foreign_keys=[assignee_id], back_populates="assigned_tickets")
    
    def __repr__(self):
        return f"<Ticket(id={self.id}, summary='{self.summary[:30]}...', status='{self.status}')>"
    
    @property
    def key(self):
        """Generate ticket key from project key and sequence number."""
        if self.project:
            return f"{self.project.key}-{self.sequence_num}"
        return f"TICKET-{self.sequence_num}"

