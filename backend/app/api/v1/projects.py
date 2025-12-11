"""Projects API endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional

from app.database import get_db
from app.models.project import Project
from app.models.enums import ProjectStatus
from app.schemas.project import (
    ProjectCreate,
    ProjectUpdate,
    ProjectRead,
    ProjectListResponse,
)

router = APIRouter()


@router.get("/projects", response_model=ProjectListResponse)
def list_projects(
    org_id: Optional[int] = Query(None, description="Filter by organization ID"),
    team_id: Optional[int] = Query(None, description="Filter by team ID"),
    status: Optional[ProjectStatus] = Query(None, description="Filter by status"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
):
    """List projects with optional filters."""
    query = db.query(Project)
    
    if org_id:
        query = query.filter(Project.organization_id == org_id)
    
    if team_id:
        query = query.filter(Project.team_id == team_id)
    
    if status:
        query = query.filter(Project.status == status)
    
    total = query.count()
    projects = query.offset(skip).limit(limit).all()
    
    return ProjectListResponse(projects=projects, total=total)


@router.get("/projects/{project_id}", response_model=ProjectRead)
def get_project(project_id: int, db: Session = Depends(get_db)):
    """Get a single project by ID."""
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.post("/projects", response_model=ProjectRead, status_code=201)
def create_project(project_data: ProjectCreate, db: Session = Depends(get_db)):
    """Create a new project."""
    # Check if key already exists
    existing = db.query(Project).filter(Project.key == project_data.key).first()
    if existing:
        raise HTTPException(status_code=400, detail="Project key already exists")
    
    project = Project(**project_data.model_dump())
    db.add(project)
    db.commit()
    db.refresh(project)
    return project


@router.patch("/projects/{project_id}", response_model=ProjectRead)
def update_project(
    project_id: int, project_data: ProjectUpdate, db: Session = Depends(get_db)
):
    """Update a project."""
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    update_data = project_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(project, field, value)
    
    db.commit()
    db.refresh(project)
    return project


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(project_id: int, db: Session = Depends(get_db)):
    """Delete a project."""
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    db.delete(project)
    db.commit()
    return None

