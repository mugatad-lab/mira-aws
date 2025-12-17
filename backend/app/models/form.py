"""Form model for custom forms."""

from typing import TYPE_CHECKING, Optional
from sqlalchemy import Integer, String, Text, Boolean, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base
from app.models.mixins import TimestampMixin

if TYPE_CHECKING:
    from app.models.project import Project
    from app.models.user import User
    from app.models.form_submission import FormSubmission


class Form(Base, TimestampMixin):
    """Model representing custom forms for data collection."""
    
    __tablename__ = "forms"
    
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    project_id: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)  # Optional project association
    title: Mapped[str] = mapped_column(String(500), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    form_schema: Mapped[dict] = mapped_column("schema", JSON, nullable=False)  # JSON schema defining form fields
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_by_id: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    
    # Relationships
    submissions: Mapped[list["FormSubmission"]] = relationship("FormSubmission", back_populates="form", cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<Form(id={self.id}, title='{self.title}', is_active={self.is_active})>"
