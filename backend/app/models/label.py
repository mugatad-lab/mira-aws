"""Label model."""

from typing import Optional, TYPE_CHECKING
from sqlalchemy import String, Integer, Text, Boolean
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base
from app.models.mixins import TimestampMixin

if TYPE_CHECKING:
    from app.models.ticket_label import TicketLabel


class Label(Base, TimestampMixin):
    """Label model for categorizing tickets."""
    
    __tablename__ = "labels"
    
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False, unique=True, index=True)
    color: Mapped[Optional[str]] = mapped_column(String(7), nullable=True)  # Hex color code
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_default: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    
    # Relationships
    ticket_associations: Mapped[list["TicketLabel"]] = relationship("TicketLabel", back_populates="label", cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<Label(id={self.id}, name='{self.name}', color='{self.color}')>"

