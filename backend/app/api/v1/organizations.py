"""Organizations API endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional, List, cast

from app.database import get_db
from app.models.organization import Organization
from app.schemas.organization import (
    OrganizationCreate,
    OrganizationUpdate,
    OrganizationRead,
    OrganizationListResponse,
)

router = APIRouter()


@router.get("/organizations", response_model=OrganizationListResponse)
def list_organizations(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
):
    """List all organizations."""
    query = db.query(Organization)
    total = query.count()
    organizations = query.offset(skip).limit(limit).all()
    
    # Pydantic will convert Organization models to OrganizationRead via from_attributes=True
    return OrganizationListResponse(organizations=cast(List[OrganizationRead], organizations), total=total)


@router.get("/organizations/{org_id}", response_model=OrganizationRead)
def get_organization(org_id: int, db: Session = Depends(get_db)):
    """Get a single organization by ID."""
    org = db.query(Organization).filter(Organization.id == org_id).first()
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")
    return org


@router.post("/organizations", response_model=OrganizationRead, status_code=201)
def create_organization(org_data: OrganizationCreate, db: Session = Depends(get_db)):
    """Create a new organization."""
    # Check if slug already exists
    existing = db.query(Organization).filter(Organization.slug == org_data.slug).first()
    if existing:
        raise HTTPException(status_code=400, detail="Slug already exists")
    
    org = Organization(**org_data.model_dump())
    db.add(org)
    db.commit()
    db.refresh(org)
    return org


@router.patch("/organizations/{org_id}", response_model=OrganizationRead)
def update_organization(
    org_id: int, org_data: OrganizationUpdate, db: Session = Depends(get_db)
):
    """Update an organization."""
    org = db.query(Organization).filter(Organization.id == org_id).first()
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")
    
    update_data = org_data.model_dump(exclude_unset=True)
    
    # Check slug uniqueness if being updated
    if "slug" in update_data:
        existing = (
            db.query(Organization)
            .filter(Organization.slug == update_data["slug"], Organization.id != org_id)
            .first()
        )
        if existing:
            raise HTTPException(status_code=400, detail="Slug already exists")
    
    for field, value in update_data.items():
        setattr(org, field, value)
    
    db.commit()
    db.refresh(org)
    return org


@router.delete("/organizations/{org_id}", status_code=204)
def delete_organization(org_id: int, db: Session = Depends(get_db)):
    """Delete an organization."""
    org = db.query(Organization).filter(Organization.id == org_id).first()
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")
    
    db.delete(org)
    db.commit()
    return None

