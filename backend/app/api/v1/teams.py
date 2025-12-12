"""Teams API endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional

from app.database import get_db
from app.models.team import Team, TeamMember
from app.models.project import Project
from app.models.user import User
from app.models.organization import Organization
from app.models.enums import TeamMemberRole
from app.schemas.team import (
    TeamCreate,
    TeamUpdate,
    TeamRead,
    TeamListResponse,
    TeamMemberCreate,
    TeamMemberRead,
    TeamDetailRead,
    TeamMemberSummary,
    TeamProjectSummary,
    TeamProjectAddRequest,
    TeamMemberAddRequest,
    TeamMemberAddResponse,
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
    
    # Build teams with members list
    teams_with_members = []
    for team in teams:
        # Get team members with user details
        members = []
        for member in team.members:
            user = db.query(User).filter(User.id == member.user_id).first()
            if user:
                members.append(TeamMemberSummary(
                    id=user.id,  # type: ignore
                    name=user.display_name,  # type: ignore
                    email=user.email  # type: ignore
                ))
        
        # Build team dict with members
        team_dict = {
            "id": team.id,
            "name": team.name,
            "description": team.description,
            "organization_id": team.organization_id,
            "default_project_id": team.default_project_id,
            "created_at": team.created_at,
            "updated_at": team.updated_at,
            "members": members
        }
        teams_with_members.append(TeamRead(**team_dict))
    
    return TeamListResponse(teams=teams_with_members, total=total)


@router.get("/teams/{team_id}", response_model=TeamDetailRead)
def get_team(team_id: int, db: Session = Depends(get_db)):
    """Get a single team by ID with members, projects, and tickets."""
    team = db.query(Team).filter(Team.id == team_id).first()
    if not team:
        raise HTTPException(status_code=404, detail="Team not found")
    
    # Get team members with user details
    members = []
    for member in team.members:
        user = db.query(User).filter(User.id == member.user_id).first()
        if user:
            members.append(TeamMemberSummary(
                id=user.id,  # type: ignore
                name=user.display_name,  # type: ignore
                email=user.email  # type: ignore
            ))
    
    # Get team projects
    projects = []
    for project in team.projects:
        projects.append(TeamProjectSummary(
            id=project.id,
            name=project.name
        ))
    
    # Build response
    team_dict = {
        "id": team.id,
        "name": team.name,
        "description": team.description,
        "organization_id": team.organization_id,
        "default_project_id": team.default_project_id,
        "created_at": team.created_at,
        "updated_at": team.updated_at,
        "members": members,
        "projects": projects,
        "tickets": []  # Empty for now, can be enhanced later
    }
    
    return TeamDetailRead(**team_dict)


@router.post("/teams", response_model=TeamRead, status_code=201)
def create_team(team_data: TeamCreate, db: Session = Depends(get_db)):
    """Create a new team."""
    # Get the first organization as default (or create one if none exists)
    org = db.query(Organization).first()
    if not org:
        # Create a default organization if none exists
        # Check if default slug already exists (in case of race condition)
        existing_org = db.query(Organization).filter(Organization.slug == "default").first()
        if existing_org:
            org = existing_org
        else:
            org = Organization(
                name="Default Organization",
                slug="default",
                description="Default organization for teams"
            )
            db.add(org)
            db.commit()
            db.refresh(org)
    
    # Validate all users exist before creating team
    if team_data.memberIds:
        for user_id in team_data.memberIds:
            user = db.query(User).filter(User.id == user_id).first()
            if not user:
                raise HTTPException(status_code=404, detail=f"User with id {user_id} not found")
    
    # Create team with organization_id
    team_dict = team_data.model_dump(exclude={"memberIds"})
    team_dict["organization_id"] = org.id
    team = Team(**team_dict)
    db.add(team)
    db.commit()
    db.refresh(team)
    
    # Add members if memberIds provided
    members = []
    if team_data.memberIds:
        for user_id in team_data.memberIds:
            user = db.query(User).filter(User.id == user_id).first()
            # User already validated above, so this should always succeed
            member = TeamMember(
                team_id=team.id,
                user_id=user_id,
                role=TeamMemberRole.MEMBER
            )
            db.add(member)
            # Add to members list for response
            members.append(TeamMemberSummary(
                id=user.id,  # type: ignore
                name=user.display_name,  # type: ignore
                email=user.email  # type: ignore
            ))
        
        # Commit all members at once
        db.commit()
    
    # Return team with members list
    team_response = {
        "id": team.id,
        "name": team.name,
        "description": team.description,
        "organization_id": team.organization_id,
        "default_project_id": team.default_project_id,
        "created_at": team.created_at,
        "updated_at": team.updated_at,
        "members": members
    }
    return TeamRead(**team_response)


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
    
    # Get team members with user details
    members = []
    for member in team.members:
        user = db.query(User).filter(User.id == member.user_id).first()
        if user:
            members.append(TeamMemberSummary(
                id=user.id,  # type: ignore
                name=user.display_name,  # type: ignore
                email=user.email  # type: ignore
            ))
    
    # Build team response with members
    team_response = {
        "id": team.id,
        "name": team.name,
        "description": team.description,
        "organization_id": team.organization_id,
        "default_project_id": team.default_project_id,
        "created_at": team.created_at,
        "updated_at": team.updated_at,
        "members": members
    }
    return TeamRead(**team_response)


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


@router.post("/teams/{team_id}/projects", response_model=TeamProjectSummary, status_code=201)
def add_project_to_team(
    team_id: int,
    project_data: TeamProjectAddRequest,
    db: Session = Depends(get_db),
):
    """Add a project to a team."""
    # Verify team exists
    team = db.query(Team).filter(Team.id == team_id).first()
    if not team:
        raise HTTPException(status_code=404, detail="Team not found")
    
    # Verify project exists
    project = db.query(Project).filter(Project.id == project_data.project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Check if project already belongs to this team
    if project.team_id == team_id:  # type: ignore
        raise HTTPException(status_code=400, detail="Project already belongs to this team")
    
    # Assign project to team
    project.team_id = team_id  # type: ignore
    db.commit()
    db.refresh(project)
    
    return TeamProjectSummary(id=project.id, name=project.name)  # type: ignore


@router.delete("/teams/{team_id}/projects/{project_id}", status_code=204)
def remove_project_from_team(
    team_id: int,
    project_id: int,
    db: Session = Depends(get_db),
):
    """Remove a project from a team."""
    # Verify team exists
    team = db.query(Team).filter(Team.id == team_id).first()
    if not team:
        raise HTTPException(status_code=404, detail="Team not found")
    
    # Verify project exists and belongs to this team
    project = db.query(Project).filter(Project.id == project_id, Project.team_id == team_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found or does not belong to this team")
    
    # Remove project from team
    project.team_id = None  # type: ignore
    db.commit()
    return None


@router.post("/teams/{team_id}/members", response_model=TeamMemberAddResponse, status_code=201)
def add_member_to_team(
    team_id: int,
    member_data: TeamMemberAddRequest,
    db: Session = Depends(get_db),
):
    """Add a member to a team."""
    # Verify team exists
    team = db.query(Team).filter(Team.id == team_id).first()
    if not team:
        raise HTTPException(status_code=404, detail="Team not found")
    
    # Verify user exists
    user = db.query(User).filter(User.id == member_data.userId).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Check if member already exists
    existing = (
        db.query(TeamMember)
        .filter(TeamMember.team_id == team_id, TeamMember.user_id == member_data.userId)
        .first()
    )
    if existing:
        raise HTTPException(status_code=400, detail="User is already a team member")
    
    # Create team member
    member = TeamMember(
        team_id=team_id,
        user_id=member_data.userId,
        role=TeamMemberRole.MEMBER
    )
    db.add(member)
    db.commit()
    db.refresh(member)
    
    # Return response in the format specified by the contract
    return TeamMemberAddResponse(
        id=user.id,  # type: ignore
        name=user.display_name,  # type: ignore
        email=user.email,  # type: ignore
        addedAt=member.joined_at  # type: ignore
    )

