"""Board and BoardColumn models."""

from sqlalchemy import Column, String, Integer, Text, ForeignKey, Boolean, Enum
from sqlalchemy.orm import relationship
from app.database import Base
from app.models.mixins import TimestampMixin
from app.models.enums import BoardType


class Board(Base, TimestampMixin):
    """Board model representing Kanban or Scrum boards."""
    
    __tablename__ = "boards"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False, index=True)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    type = Column(Enum(BoardType), default=BoardType.SCRUM, nullable=False)
    is_default = Column(Boolean, default=False, nullable=False)
    swimlanes_json = Column(Text, nullable=True)  # JSON for custom lanes/columns
    
    # Relationships
    project = relationship("Project", back_populates="boards")
    sprints = relationship("Sprint", back_populates="board", cascade="all, delete-orphan")
    tickets = relationship("Ticket", back_populates="board")
    columns = relationship("BoardColumn", back_populates="board", cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<Board(id={self.id}, name='{self.name}', type='{self.type}')>"


class BoardColumn(Base, TimestampMixin):
    """Board column model representing status columns on a board."""
    
    __tablename__ = "board_columns"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    board_id = Column(Integer, ForeignKey("boards.id"), nullable=False, index=True)
    name = Column(String(255), nullable=False)
    type = Column(String(50), nullable=False)  # "todo", "in-progress", "done", etc.
    order = Column(Integer, default=0, nullable=False)  # For ordering columns
    
    # Relationships
    board = relationship("Board", back_populates="columns")
    
    def __repr__(self):
        return f"<BoardColumn(id={self.id}, name='{self.name}', type='{self.type}', board_id={self.board_id})>"
