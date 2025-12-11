"""Teams API endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional

from app.database import get_db
from app.models.team import Team, TeamMember
from app.schemas.team import (
    TeamCreate,
    TeamUpdate,
    TeamRead,
    TeamListResponse,
    TeamMemberCreate,
    TeamMemberRead,
)

router = APIRouter()


@router.get("/teams", response_model=TeamListResponse)
def list_teams(
    org_id: Optional[int] = Query(None, description="Filter by organization ID"),
    user_id: Optional[int] = Query(None, description="Filter by user membership"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
):
    """List teams with optional filters."""
    query = db.query(Team)
    
    if org_id:
        query = query.filter(Team.organization_id == org_id)
    
    if user_id:
        query = query.join(TeamMember).filter(TeamMember.user_id == user_id)
    
    total = query.count()
    teams = query.offset(skip).limit(limit).all()
    
    return TeamListResponse(teams=teams, total=total)


@router.get("/teams/{team_id}", response_model=TeamRead)
def get_team(team_id: int, db: Session = Depends(get_db)):
    """Get a single team by ID."""
    team = db.query(Team).filter(Team.id == team_id).first()
    if not team:
        raise HTTPException(status_code=404, detail="Team not found")
    return team


@router.post("/teams", response_model=TeamRead, status_code=201)
def create_team(team_data: TeamCreate, db: Session = Depends(get_db)):
    """Create a new team."""
    team = Team(**team_data.model_dump())
    db.add(team)
    db.commit()
    db.refresh(team)
    return team


@router.patch("/teams/{team_id}", response_model=TeamRead)
def update_team(team_id: int, team_data: TeamUpdate, db: Session = Depends(get_db)):
    """Update a team."""
    team = db.query(Team).filter(Team.id == team_id).first()
    if not team:
        raise HTTPException(status_code=404, detail="Team not found")
    
    update_data = team_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(team, field, value)
    
    db.commit()
    db.refresh(team)
    return team


@router.delete("/teams/{team_id}", status_code=204)
def delete_team(team_id: int, db: Session = Depends(get_db)):
    """Delete a team."""
    team = db.query(Team).filter(Team.id == team_id).first()
    if not team:
        raise HTTPException(status_code=404, detail="Team not found")
    
    db.delete(team)
    db.commit()
    return None


@router.post("/team-members", response_model=TeamMemberRead, status_code=201)
def add_team_member(member_data: TeamMemberCreate, db: Session = Depends(get_db)):
    """Add a member to a team."""
    # Verify team exists
    team = db.query(Team).filter(Team.id == member_data.team_id).first()
    if not team:
        raise HTTPException(status_code=404, detail="Team not found")
    
    # Check if member already exists
    existing = (
        db.query(TeamMember)
        .filter(TeamMember.team_id == member_data.team_id, TeamMember.user_id == member_data.user_id)
        .first()
    )
    if existing:
        raise HTTPException(status_code=400, detail="User is already a team member")
    
    member = TeamMember(**member_data.model_dump())
    db.add(member)
    db.commit()
    db.refresh(member)
    return member


@router.delete("/team-members", status_code=204)
def remove_team_member(
    team_id: int = Query(..., description="Team ID"),
    user_id: int = Query(..., description="User ID"),
    db: Session = Depends(get_db),
):
    """Remove a member from a team."""
    member = (
        db.query(TeamMember)
        .filter(TeamMember.team_id == team_id, TeamMember.user_id == user_id)
        .first()
    )
    if not member:
        raise HTTPException(status_code=404, detail="Team member not found")
    
    db.delete(member)
    db.commit()
    return None

