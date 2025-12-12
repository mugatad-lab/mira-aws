"""Users API endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional, cast

from app.database import get_db
from app.models.user import User
from app.schemas.user import UserCreate, UserUpdate, UserRead, UserListResponse

router = APIRouter()


@router.get("/users", response_model=UserListResponse)
def list_users(
    q: Optional[str] = Query(None, description="Search query"),
    team_id: Optional[int] = Query(None, description="Filter by team ID"),
    org_id: Optional[int] = Query(None, description="Filter by organization ID"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
):
    """List users with optional filters."""
    query = db.query(User)
    
    if q:
        query = query.filter(
            (User.display_name.ilike(f"%{q}%")) | (User.email.ilike(f"%{q}%"))
        )
    
    if team_id:
        from app.models.team import TeamMember
        query = query.join(TeamMember).filter(TeamMember.team_id == team_id)
    
    total = query.count()
    users = query.offset(skip).limit(limit).all()
    
    # Pydantic will convert User models to UserRead via from_attributes=True
    return UserListResponse(users=cast(List[UserRead], users), total=total)


@router.get("/users/{user_id}", response_model=UserRead)
def get_user(user_id: int, db: Session = Depends(get_db)):
    """Get a single user by ID."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.post("/users", response_model=UserRead, status_code=201)
def create_user(user_data: UserCreate, db: Session = Depends(get_db)):
    """Create a new user."""
    # Check if email already exists
    existing = db.query(User).filter(User.email == user_data.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user = User(**user_data.model_dump())
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.patch("/users/{user_id}", response_model=UserRead)
def update_user(user_id: int, user_data: UserUpdate, db: Session = Depends(get_db)):
    """Update a user."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    update_data = user_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(user, field, value)
    
    db.commit()
    db.refresh(user)
    return user


@router.delete("/users/{user_id}", status_code=204)
def delete_user(user_id: int, db: Session = Depends(get_db)):
    """Delete a user."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    db.delete(user)
    db.commit()
    return None

