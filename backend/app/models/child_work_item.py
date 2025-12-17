"""Child Work Item model for parent-child ticket relationships."""

from typing import TYPE_CHECKING, Optional
from sqlalchemy import Integer, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base
from app.models.mixins import TimestampMixin

if TYPE_CHECKING:
    from app.models.ticket import Ticket


class ChildWorkItem(Base, TimestampMixin):
    """Model representing parent-child relationships between tickets."""
    
    __tablename__ = "child_work_items"
    
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    parent_ticket_id: Mapped[int] = mapped_column(Integer, ForeignKey("tickets.id", ondelete="CASCADE"), nullable=False, index=True)
    child_ticket_id: Mapped[int] = mapped_column(Integer, ForeignKey("tickets.id", ondelete="CASCADE"), nullable=False, index=True)
    order: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)  # For ordering children
    
    # Relationships
    parent_ticket: Mapped["Ticket"] = relationship("Ticket", foreign_keys=[parent_ticket_id], back_populates="children")
    child_ticket: Mapped["Ticket"] = relationship("Ticket", foreign_keys=[child_ticket_id], back_populates="parents")
    
    def __repr__(self):
        return f"<ChildWorkItem(id={self.id}, parent={self.parent_ticket_id}, child={self.child_ticket_id})>"
