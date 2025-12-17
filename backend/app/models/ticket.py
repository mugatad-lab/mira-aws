"""Ticket model."""

from typing import Optional, TYPE_CHECKING
from datetime import datetime
from sqlalchemy import String, Integer, Text, ForeignKey, Float, Enum, DateTime
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base
from app.models.mixins import TimestampMixin
from app.models.enums import TicketType, Priority

if TYPE_CHECKING:
    from app.models.project import Project
    from app.models.board import Board
    from app.models.sprint import Sprint
    from app.models.epic import Epic
    from app.models.user import User
    from app.models.backlog import Backlog
    from app.models.comment import Comment
    from app.models.ticket_label import TicketLabel
    from app.models.team import Team
    from app.models.linked_work_item import LinkedWorkItem
    from app.models.child_work_item import ChildWorkItem
    from app.models.web_link import WebLink
    from app.models.attachment import Attachment


class Ticket(Base, TimestampMixin):
    """Ticket model representing work items."""
    
    __tablename__ = "tickets"
    
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    project_id: Mapped[int] = mapped_column(Integer, ForeignKey("projects.id"), nullable=False, index=True)
    board_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("boards.id"), nullable=True, index=True)
    sprint_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("sprints.id"), nullable=True, index=True)
    epic_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("epics.id"), nullable=True, index=True)
    backlog_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("backlogs.id"), nullable=True, index=True)
    
    # Ticket key is project-specific (e.g., MIRA-123)
    # We store sequence_num and derive full key in application layer
    sequence_num: Mapped[int] = mapped_column(Integer, nullable=False)
    
    summary: Mapped[str] = mapped_column(String(500), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    
    status: Mapped[str] = mapped_column(String(50), default="backlog", nullable=False, index=True)
    type: Mapped[TicketType] = mapped_column(Enum(TicketType), default=TicketType.TASK, nullable=False)
    priority: Mapped[Priority] = mapped_column(Enum(Priority), default=Priority.MEDIUM, nullable=False)
    
    reporter_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    assignee_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    requester_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    
    team_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("teams.id"), nullable=True, index=True)
    
    due_date: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    start_date: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    
    story_points: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    rank: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)  # For ordering (lexicographic rank)
    
    # Relationships
    project: Mapped["Project"] = relationship("Project", back_populates="tickets")
    board: Mapped[Optional["Board"]] = relationship("Board", back_populates="tickets")
    sprint: Mapped[Optional["Sprint"]] = relationship("Sprint", back_populates="tickets")
    epic: Mapped[Optional["Epic"]] = relationship("Epic", foreign_keys="Ticket.epic_id", back_populates="tickets")
    backlog: Mapped[Optional["Backlog"]] = relationship("Backlog", back_populates="tickets")
    reporter: Mapped["User"] = relationship("User", foreign_keys="Ticket.reporter_id", back_populates="reported_tickets")
    assignee: Mapped[Optional["User"]] = relationship("User", foreign_keys="Ticket.assignee_id", back_populates="assigned_tickets")
    requester: Mapped[Optional["User"]] = relationship("User", foreign_keys="Ticket.requester_id")
    team: Mapped[Optional["Team"]] = relationship("Team", foreign_keys="Ticket.team_id")
    comments: Mapped[list["Comment"]] = relationship("Comment", back_populates="ticket", cascade="all, delete-orphan")
    label_associations: Mapped[list["TicketLabel"]] = relationship("TicketLabel", back_populates="ticket", cascade="all, delete-orphan")
    
    # New relationships for linked items, children, web links, and attachments
    outgoing_links: Mapped[list["LinkedWorkItem"]] = relationship("LinkedWorkItem", foreign_keys="LinkedWorkItem.source_ticket_id", back_populates="source_ticket", cascade="all, delete-orphan")
    incoming_links: Mapped[list["LinkedWorkItem"]] = relationship("LinkedWorkItem", foreign_keys="LinkedWorkItem.target_ticket_id", back_populates="target_ticket", cascade="all, delete-orphan")
    children: Mapped[list["ChildWorkItem"]] = relationship("ChildWorkItem", foreign_keys="ChildWorkItem.parent_ticket_id", back_populates="parent_ticket", cascade="all, delete-orphan")
    parents: Mapped[list["ChildWorkItem"]] = relationship("ChildWorkItem", foreign_keys="ChildWorkItem.child_ticket_id", back_populates="child_ticket", cascade="all, delete-orphan")
    web_links: Mapped[list["WebLink"]] = relationship("WebLink", back_populates="ticket", cascade="all, delete-orphan")
    attachments: Mapped[list["Attachment"]] = relationship("Attachment", back_populates="ticket", cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<Ticket(id={self.id}, summary='{self.summary[:30]}...', status='{self.status}')>"
    
    @property
    def key(self) -> str:
        """Generate ticket key from project key and sequence number."""
        if self.project:
            return f"{self.project.key}-{self.sequence_num}"
        return f"TICKET-{self.sequence_num}"

