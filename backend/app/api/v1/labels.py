"""Labels API endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional, List, cast

from app.database import get_db
from app.models.label import Label
from app.schemas.label import (
    LabelCreate,
    LabelUpdate,
    LabelRead,
    LabelListResponse,
)

router = APIRouter()


@router.get("/labels", response_model=LabelListResponse)
def list_labels(
    q: Optional[str] = Query(None, description="Search query"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
):
    """List all labels with optional search."""
    query = db.query(Label)
    
    if q:
        query = query.filter(Label.name.ilike(f"%{q}%"))
    
    total = query.count()
    labels = query.offset(skip).limit(limit).all()
    
    # Pydantic will convert Label models to LabelRead via from_attributes=True
    return LabelListResponse(labels=cast(List[LabelRead], labels), total=total)


@router.get("/labels/{label_id}", response_model=LabelRead)
def get_label(label_id: int, db: Session = Depends(get_db)):
    """Get a single label by ID."""
    label = db.query(Label).filter(Label.id == label_id).first()
    if not label:
        raise HTTPException(status_code=404, detail="Label not found")
    return label


@router.post("/labels", response_model=LabelRead, status_code=201)
def create_label(label_data: LabelCreate, db: Session = Depends(get_db)):
    """Create a new label."""
    # Check if label name already exists
    existing = db.query(Label).filter(Label.name == label_data.name).first()
    if existing:
        raise HTTPException(status_code=400, detail="Label with this name already exists")
    
    label = Label(**label_data.model_dump())
    db.add(label)
    db.commit()
    db.refresh(label)
    return label


@router.patch("/labels/{label_id}", response_model=LabelRead)
def update_label(label_id: int, label_data: LabelUpdate, db: Session = Depends(get_db)):
    """Update a label."""
    label = db.query(Label).filter(Label.id == label_id).first()
    if not label:
        raise HTTPException(status_code=404, detail="Label not found")
    
    # Check if new name conflicts with existing label
    if label_data.name and label_data.name != label.name:
        existing = db.query(Label).filter(Label.name == label_data.name).first()
        if existing:
            raise HTTPException(status_code=400, detail="Label with this name already exists")
    
    update_data = label_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(label, field, value)
    
    db.commit()
    db.refresh(label)
    return label


@router.delete("/labels/{label_id}", status_code=204)
def delete_label(label_id: int, db: Session = Depends(get_db)):
    """Delete a label."""
    label = db.query(Label).filter(Label.id == label_id).first()
    if not label:
        raise HTTPException(status_code=404, detail="Label not found")
    
    db.delete(label)
    db.commit()
    return None

