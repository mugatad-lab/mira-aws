"""User schemas."""

from pydantic import BaseModel, EmailStr, ConfigDict
from typing import Optional, List
from datetime import datetime
from app.models.enums import UserRole


class UserBase(BaseModel):
    """Base user schema with common fields."""
    
    email: EmailStr
    display_name: str
    avatar_url: Optional[str] = None
    role: UserRole = UserRole.MEMBER
    time_zone: Optional[str] = None


class UserCreate(UserBase):
    """Schema for creating a new user."""
    
    preferences_json: Optional[str] = None


class UserUpdate(BaseModel):
    """Schema for updating a user."""
    
    display_name: Optional[str] = None
    avatar_url: Optional[str] = None
    role: Optional[UserRole] = None
    time_zone: Optional[str] = None
    preferences_json: Optional[str] = None


class UserRead(UserBase):
    """Schema for reading user data."""
    
    id: int
    preferences_json: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    
    model_config = ConfigDict(from_attributes=True)


class UserListResponse(BaseModel):
    """Response schema for list of users."""
    
    users: List[UserRead]
    total: int

