"""Board and BoardColumn models."""

from typing import Optional, TYPE_CHECKING
from sqlalchemy import String, Integer, Text, ForeignKey, Boolean, Enum
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base
from app.models.mixins import TimestampMixin
from app.models.enums import BoardType

if TYPE_CHECKING:
    from app.models.project import Project
    from app.models.sprint import Sprint
    from app.models.ticket import Ticket


class Board(Base, TimestampMixin):
    """Board model representing Kanban or Scrum boards."""
    
    __tablename__ = "boards"
    
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    project_id: Mapped[int] = mapped_column(Integer, ForeignKey("projects.id"), nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    type: Mapped[BoardType] = mapped_column(Enum(BoardType), default=BoardType.SCRUM, nullable=False)
    is_default: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    swimlanes_json: Mapped[Optional[str]] = mapped_column(Text, nullable=True)  # JSON for custom lanes/columns
    
    # Relationships
    project: Mapped["Project"] = relationship("Project", back_populates="boards")
    sprints: Mapped[list["Sprint"]] = relationship("Sprint", back_populates="board", cascade="all, delete-orphan")
    tickets: Mapped[list["Ticket"]] = relationship("Ticket", back_populates="board")
    columns: Mapped[list["BoardColumn"]] = relationship("BoardColumn", back_populates="board", cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<Board(id={self.id}, name='{self.name}', type='{self.type}')>"


class BoardColumn(Base, TimestampMixin):
    """Board column model representing status columns on a board."""
    
    __tablename__ = "board_columns"
    
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    board_id: Mapped[int] = mapped_column(Integer, ForeignKey("boards.id"), nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    type: Mapped[str] = mapped_column(String(50), nullable=False)  # "todo", "in-progress", "done", etc.
    order: Mapped[int] = mapped_column(Integer, default=1, nullable=False)  # For ordering columns
    color: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)  # Hex color code for the column
    is_default: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)  # Whether this is a default column
    
    # Relationships
    board: Mapped["Board"] = relationship("Board", back_populates="columns")
    
    def __repr__(self):
        return f"<BoardColumn(id={self.id}, name='{self.name}', type='{self.type}', board_id={self.board_id})>"
