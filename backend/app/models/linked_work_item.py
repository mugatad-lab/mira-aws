"""Linked Work Item model for ticket relationships."""

from typing import TYPE_CHECKING
from sqlalchemy import Integer, String, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base
from app.models.mixins import TimestampMixin

if TYPE_CHECKING:
    from app.models.ticket import Ticket


class LinkedWorkItem(Base, TimestampMixin):
    """Model representing links between work items (tickets)."""
    
    __tablename__ = "linked_work_items"
    
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    source_ticket_id: Mapped[int] = mapped_column(Integer, ForeignKey("tickets.id", ondelete="CASCADE"), nullable=False, index=True)
    target_ticket_id: Mapped[int] = mapped_column(Integer, ForeignKey("tickets.id", ondelete="CASCADE"), nullable=False, index=True)
    link_type: Mapped[str] = mapped_column(String(50), nullable=False)  # e.g., "blocks", "relates to", "duplicates"
    
    # Relationships
    source_ticket: Mapped["Ticket"] = relationship("Ticket", foreign_keys=[source_ticket_id], back_populates="outgoing_links")
    target_ticket: Mapped["Ticket"] = relationship("Ticket", foreign_keys=[target_ticket_id], back_populates="incoming_links")
    
    def __repr__(self):
        return f"<LinkedWorkItem(id={self.id}, source={self.source_ticket_id}, target={self.target_ticket_id}, type='{self.link_type}')>"
