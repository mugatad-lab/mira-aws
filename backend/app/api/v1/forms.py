"""Forms API endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional

from app.database import get_db
from app.models.form import Form
from app.models.form_submission import FormSubmission
from app.schemas.form import (
    FormCreate,
    FormUpdate,
    FormRead,
    FormListResponse,
)
from app.schemas.form_submission import (
    FormSubmissionCreate,
    FormSubmissionRead,
    FormSubmissionListResponse,
)

router = APIRouter()


@router.get("/forms", response_model=FormListResponse)
def list_forms(
    project_id: Optional[int] = Query(None, alias="projectId", description="Filter by project ID"),
    is_active: Optional[bool] = Query(None, alias="isActive", description="Filter by active status"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
):
    """List forms with optional filters."""
    query = db.query(Form)
    
    if project_id is not None:
        query = query.filter(Form.project_id == project_id)
    
    if is_active is not None:
        query = query.filter(Form.is_active == is_active)
    
    total = query.count()
    forms = query.offset(skip).limit(limit).all()
    form_reads = [FormRead.model_validate(form) for form in forms]
    return FormListResponse(forms=form_reads, total=total)


@router.get("/forms/{form_id}", response_model=FormRead)
def get_form(form_id: int, db: Session = Depends(get_db)):
    """Get a single form by ID."""
    form = db.query(Form).filter(Form.id == form_id).first()
    if not form:
        raise HTTPException(status_code=404, detail="Form not found")
    return form


@router.post("/forms", response_model=FormRead, status_code=201)
def create_form(form_data: FormCreate, db: Session = Depends(get_db)):
    """Create a new form."""
    form = Form(**form_data.model_dump())
    db.add(form)
    db.commit()
    db.refresh(form)
    return form


@router.patch("/forms/{form_id}", response_model=FormRead)
def update_form(
    form_id: int,
    form_data: FormUpdate,
    db: Session = Depends(get_db),
):
    """Update a form."""
    form = db.query(Form).filter(Form.id == form_id).first()
    if not form:
        raise HTTPException(status_code=404, detail="Form not found")
    
    update_data = form_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(form, field, value)
    
    db.commit()
    db.refresh(form)
    return form


@router.delete("/forms/{form_id}", status_code=204)
def delete_form(form_id: int, db: Session = Depends(get_db)):
    """Delete a form."""
    form = db.query(Form).filter(Form.id == form_id).first()
    if not form:
        raise HTTPException(status_code=404, detail="Form not found")
    
    db.delete(form)
    db.commit()
    return None


# Form Submissions endpoints


@router.get("/form-submissions", response_model=FormSubmissionListResponse)
def list_form_submissions(
    form_id: Optional[int] = Query(None, alias="formId", description="Filter by form ID"),
    ticket_id: Optional[int] = Query(None, alias="ticketId", description="Filter by ticket ID"),
    submitted_by_id: Optional[int] = Query(None, alias="submittedById", description="Filter by submitter ID"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
):
    """List form submissions with optional filters."""
    query = db.query(FormSubmission)
    
    if form_id:
        query = query.filter(FormSubmission.form_id == form_id)
    
    if ticket_id:
        query = query.filter(FormSubmission.ticket_id == ticket_id)
    
    if submitted_by_id:
        query = query.filter(FormSubmission.submitted_by_id == submitted_by_id)
    
    total = query.count()
    submissions = query.offset(skip).limit(limit).all()
    # Convert SQLAlchemy models to Pydantic models
    submission_models = [FormSubmissionRead.model_validate(sub) for sub in submissions]
    return FormSubmissionListResponse(submissions=submission_models, total=total)


@router.get("/form-submissions/{submission_id}", response_model=FormSubmissionRead)
def get_form_submission(submission_id: int, db: Session = Depends(get_db)):
    """Get a single form submission by ID."""
    submission = db.query(FormSubmission).filter(FormSubmission.id == submission_id).first()
    if not submission:
        raise HTTPException(status_code=404, detail="Form submission not found")
    return submission


@router.get("/forms/{form_id}/submissions", response_model=FormSubmissionListResponse)
def get_form_submissions(
    form_id: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
):
    """Get all submissions for a specific form."""
    # Verify form exists
    form = db.query(Form).filter(Form.id == form_id).first()
    if not form:
        raise HTTPException(status_code=404, detail="Form not found")
    
    query = db.query(FormSubmission).filter(FormSubmission.form_id == form_id)
    
    total = query.count()
    submissions = query.offset(skip).limit(limit).all()
    # Convert SQLAlchemy models to Pydantic models
    submission_models = [FormSubmissionRead.model_validate(sub) for sub in submissions]
    return FormSubmissionListResponse(submissions=submission_models, total=total)


@router.post("/form-submissions", response_model=FormSubmissionRead, status_code=201)
def submit_form(submission_data: FormSubmissionCreate, db: Session = Depends(get_db)):
    """Submit a form (create a new form submission)."""
    # Verify form exists
    form = db.query(Form).filter(Form.id == submission_data.form_id).first()
    if not form:
        raise HTTPException(status_code=404, detail="Form not found")
    
    if not form.is_active:
        raise HTTPException(status_code=400, detail="Form is not active")
    
    # TODO: Add form validation based on form.schema
    # This would validate that submission_data.data matches the expected schema
    
    submission = FormSubmission(**submission_data.model_dump())
    db.add(submission)
    db.commit()
    db.refresh(submission)
    return submission


@router.delete("/form-submissions/{submission_id}", status_code=204)
def delete_form_submission(submission_id: int, db: Session = Depends(get_db)):
    """Delete a form submission."""
    submission = db.query(FormSubmission).filter(FormSubmission.id == submission_id).first()
    if not submission:
        raise HTTPException(status_code=404, detail="Form submission not found")
    
    db.delete(submission)
    db.commit()
    return None
