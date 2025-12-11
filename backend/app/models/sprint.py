"""Sprint model."""

from sqlalchemy import Column, String, Integer, Text, ForeignKey, DateTime, Enum
from sqlalchemy.orm import relationship
from app.database import Base
from app.models.mixins import TimestampMixin
from app.models.enums import SprintStatus


class Sprint(Base, TimestampMixin):
    """Sprint model representing time-boxed iterations."""
    
    __tablename__ = "sprints"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    board_id = Column(Integer, ForeignKey("boards.id"), nullable=False, index=True)
    name = Column(String(255), nullable=False)
    goal = Column(Text, nullable=True)
    start_date = Column(DateTime, nullable=True)
    end_date = Column(DateTime, nullable=True)
    status = Column(Enum(SprintStatus), default=SprintStatus.PLANNED, nullable=False)
    completed_at = Column(DateTime, nullable=True)
    
    # Relationships
    board = relationship("Board", back_populates="sprints")
    tickets = relationship("Ticket", back_populates="sprint")
    
    def __repr__(self):
        return f"<Sprint(id={self.id}, name='{self.name}', status='{self.status}')>"

