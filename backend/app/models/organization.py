"""Organization model."""

from sqlalchemy import Column, String, Integer, Text
from sqlalchemy.orm import relationship
from app.database import Base
from app.models.mixins import TimestampMixin


class Organization(Base, TimestampMixin):
    """Organization model representing top-level organizational units."""
    
    __tablename__ = "organizations"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(255), nullable=False, index=True)
    slug = Column(String(100), unique=True, nullable=False, index=True)
    domain = Column(String(255), nullable=True)  # For email-based assignment
    description = Column(Text, nullable=True)
    
    # Relationships
    teams = relationship("Team", back_populates="organization", cascade="all, delete-orphan")
    projects = relationship("Project", back_populates="organization", cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<Organization(id={self.id}, name='{self.name}', slug='{self.slug}')>"

