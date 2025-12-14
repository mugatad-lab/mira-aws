"""TicketLabel association model for many-to-many relationship."""

from sqlalchemy import Integer, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from app.models.ticket import Ticket
    from app.models.label import Label


class TicketLabel(Base):
    """Association table for ticket-label many-to-many relationship."""
    
    __tablename__ = "ticket_labels"
    
    ticket_id: Mapped[int] = mapped_column(Integer, ForeignKey("tickets.id"), primary_key=True)
    label_id: Mapped[int] = mapped_column(Integer, ForeignKey("labels.id"), primary_key=True)
    
    # Relationships
    ticket: Mapped["Ticket"] = relationship("Ticket", back_populates="label_associations")
    label: Mapped["Label"] = relationship("Label", back_populates="ticket_associations")
    
    def __repr__(self):
        return f"<TicketLabel(ticket_id={self.ticket_id}, label_id={self.label_id})>"

