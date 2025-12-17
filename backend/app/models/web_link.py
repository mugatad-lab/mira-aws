"""Web Link model for external links associated with tickets."""

from typing import TYPE_CHECKING, Optional
from sqlalchemy import Integer, String, Text, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base
from app.models.mixins import TimestampMixin

if TYPE_CHECKING:
    from app.models.ticket import Ticket


class WebLink(Base, TimestampMixin):
    """Model representing external web links associated with tickets."""
    
    __tablename__ = "web_links"
    
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    ticket_id: Mapped[int] = mapped_column(Integer, ForeignKey("tickets.id", ondelete="CASCADE"), nullable=False, index=True)
    url: Mapped[str] = mapped_column(String(2048), nullable=False)
    title: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    
    # Relationships
    ticket: Mapped["Ticket"] = relationship("Ticket", back_populates="web_links")
    
    def __repr__(self):
        return f"<WebLink(id={self.id}, ticket_id={self.ticket_id}, url='{self.url[:50]}...')>"
