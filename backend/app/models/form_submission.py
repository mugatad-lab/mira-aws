"""Form Submission model for submitted form data."""

from typing import TYPE_CHECKING, Optional
from sqlalchemy import Integer, ForeignKey, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base
from app.models.mixins import TimestampMixin

if TYPE_CHECKING:
    from app.models.form import Form
    from app.models.user import User
    from app.models.ticket import Ticket


class FormSubmission(Base, TimestampMixin):
    """Model representing submitted form data."""
    
    __tablename__ = "form_submissions"
    
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    form_id: Mapped[int] = mapped_column(Integer, ForeignKey("forms.id", ondelete="CASCADE"), nullable=False, index=True)
    data: Mapped[dict] = mapped_column(JSON, nullable=False)  # The submitted form data
    submitted_by_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    ticket_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("tickets.id"), nullable=True, index=True)  # Optional ticket association
    
    # Relationships
    form: Mapped["Form"] = relationship("Form", back_populates="submissions")
    submitted_by: Mapped[Optional["User"]] = relationship("User", foreign_keys=[submitted_by_id])
    ticket: Mapped[Optional["Ticket"]] = relationship("Ticket", foreign_keys=[ticket_id])
    
    def __repr__(self):
        return f"<FormSubmission(id={self.id}, form_id={self.form_id}, submitted_by={self.submitted_by_id})>"
