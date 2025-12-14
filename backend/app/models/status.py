"""Status model."""

from typing import Optional
from sqlalchemy import String, Integer, Enum, Boolean
from sqlalchemy.orm import Mapped, mapped_column
from app.database import Base
from app.models.mixins import TimestampMixin
from app.models.enums import TicketStatus


class Status(Base, TimestampMixin):
    """Status model for ticket statuses."""
    
    __tablename__ = "statuses"
    
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False, unique=True, index=True)
    category: Mapped[TicketStatus] = mapped_column(Enum(TicketStatus), nullable=False)
    color: Mapped[Optional[str]] = mapped_column(String(7), nullable=True)  # Hex color code
    order: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)  # For ordering
    is_default: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    
    def __repr__(self):
        return f"<Status(id={self.id}, name='{self.name}', category='{self.category}')>"

