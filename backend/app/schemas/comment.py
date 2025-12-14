"""Comment schemas."""

from pydantic import BaseModel, ConfigDict
from typing import Optional, List, TYPE_CHECKING
from datetime import datetime

if TYPE_CHECKING:
    from app.schemas.user import UserRead
else:
    from app.schemas.user import UserRead


class CommentBase(BaseModel):
    """Base comment schema with common fields."""
    
    content: str


class CommentCreate(CommentBase):
    """Schema for creating a new comment."""
    
    ticket_id: int
    author_id: int
    parent_id: Optional[int] = None


class CommentUpdate(BaseModel):
    """Schema for updating a comment."""
    
    content: Optional[str] = None
    edited_by_id: Optional[int] = None


class CommentRead(CommentBase):
    """Schema for reading comment data."""
    
    id: int
    ticket_id: int
    author_id: int
    author: Optional[UserRead] = None
    parent_id: Optional[int] = None
    edited_at: Optional[datetime] = None
    edited_by_id: Optional[int] = None
    edited_by: Optional[UserRead] = None
    is_edited: bool
    is_deleted: bool
    created_at: datetime
    updated_at: datetime
    replies: List["CommentRead"] = []  # type: ignore
    
    model_config = ConfigDict(from_attributes=True)


class CommentListResponse(BaseModel):
    """Response schema for list of comments."""
    
    comments: List[CommentRead]
    total: int

