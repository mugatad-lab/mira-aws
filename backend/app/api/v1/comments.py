"""Comments API endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional, List, cast
from datetime import datetime

from app.database import get_db
from app.models.comment import Comment
from app.models.ticket import Ticket
from app.models.user import User
from app.schemas.comment import (
    CommentCreate,
    CommentUpdate,
    CommentRead,
    CommentListResponse,
)
from app.schemas.user import UserRead

router = APIRouter()


@router.get("/comments", response_model=CommentListResponse)
def list_comments(
    ticket_id: Optional[int] = Query(None, alias="ticketId", description="Filter by ticket ID"),
    author_id: Optional[int] = Query(None, alias="authorId", description="Filter by author ID"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
):
    """List all comments with optional filters."""
    query = db.query(Comment).filter(Comment.is_deleted == False)
    
    if ticket_id:
        query = query.filter(Comment.ticket_id == ticket_id)
    
    if author_id:
        query = query.filter(Comment.author_id == author_id)
    
    # Order by created_at descending (newest first)
    query = query.order_by(Comment.created_at.desc())
    
    total = query.count()
    comments = query.offset(skip).limit(limit).all()
    
    # Build comments with author and edited_by info
    comments_with_users = []
    for comment in comments:
        author = db.query(User).filter(User.id == comment.author_id).first()
        edited_by = None
        if comment.edited_by_id:
            edited_by = db.query(User).filter(User.id == comment.edited_by_id).first()
        
        # Get replies
        replies = db.query(Comment).filter(Comment.parent_id == comment.id, Comment.is_deleted == False).all()
        replies_with_users = []
        for reply in replies:
            reply_author = db.query(User).filter(User.id == reply.author_id).first()
            reply_edited_by = None
            if reply.edited_by_id:
                reply_edited_by = db.query(User).filter(User.id == reply.edited_by_id).first()
            
            reply_dict = {
                "id": reply.id,
                "ticket_id": reply.ticket_id,
                "author_id": reply.author_id,
                "author": UserRead.model_validate(reply_author) if reply_author else None,
                "content": reply.content,
                "parent_id": reply.parent_id,
                "edited_at": reply.edited_at,
                "edited_by_id": reply.edited_by_id,
                "edited_by": UserRead.model_validate(reply_edited_by) if reply_edited_by else None,
                "is_edited": reply.is_edited,
                "is_deleted": reply.is_deleted,
                "created_at": reply.created_at,
                "updated_at": reply.updated_at,
                "replies": []
            }
            replies_with_users.append(CommentRead(**reply_dict))
        
        comment_dict = {
            "id": comment.id,
            "ticket_id": comment.ticket_id,
            "author_id": comment.author_id,
            "author": UserRead.model_validate(author) if author else None,
            "content": comment.content,
            "parent_id": comment.parent_id,
            "edited_at": comment.edited_at,
            "edited_by_id": comment.edited_by_id,
            "edited_by": UserRead.model_validate(edited_by) if edited_by else None,
            "is_edited": comment.is_edited,
            "is_deleted": comment.is_deleted,
            "created_at": comment.created_at,
            "updated_at": comment.updated_at,
            "replies": replies_with_users
        }
        comments_with_users.append(CommentRead(**comment_dict))
    
    return CommentListResponse(comments=comments_with_users, total=total)


@router.get("/comments/{comment_id}", response_model=CommentRead)
def get_comment(comment_id: int, db: Session = Depends(get_db)):
    """Get a single comment by ID."""
    comment = db.query(Comment).filter(Comment.id == comment_id, Comment.is_deleted == False).first()
    if not comment:
        raise HTTPException(status_code=404, detail="Comment not found")
    
    author = db.query(User).filter(User.id == comment.author_id).first()
    edited_by = None
    if comment.edited_by_id:
        edited_by = db.query(User).filter(User.id == comment.edited_by_id).first()
    
    # Get replies
    replies = db.query(Comment).filter(Comment.parent_id == comment_id, Comment.is_deleted == False).all()
    replies_with_users = []
    for reply in replies:
        reply_author = db.query(User).filter(User.id == reply.author_id).first()
        reply_edited_by = None
        if reply.edited_by_id:
            reply_edited_by = db.query(User).filter(User.id == reply.edited_by_id).first()
        
        reply_dict = {
            "id": reply.id,
            "ticket_id": reply.ticket_id,
            "author_id": reply.author_id,
            "author": UserRead.model_validate(reply_author) if reply_author else None,
            "content": reply.content,
            "parent_id": reply.parent_id,
            "edited_at": reply.edited_at,
            "edited_by_id": reply.edited_by_id,
            "edited_by": UserRead.model_validate(reply_edited_by) if reply_edited_by else None,
            "is_edited": reply.is_edited,
            "is_deleted": reply.is_deleted,
            "created_at": reply.created_at,
            "updated_at": reply.updated_at,
            "replies": []
        }
        replies_with_users.append(CommentRead(**reply_dict))
    
    comment_dict = {
        "id": comment.id,
        "ticket_id": comment.ticket_id,
        "author_id": comment.author_id,
        "author": UserRead.model_validate(author) if author else None,
        "content": comment.content,
        "parent_id": comment.parent_id,
        "edited_at": comment.edited_at,
        "edited_by_id": comment.edited_by_id,
        "edited_by": UserRead.model_validate(edited_by) if edited_by else None,
        "is_edited": comment.is_edited,
        "is_deleted": comment.is_deleted,
        "created_at": comment.created_at,
        "updated_at": comment.updated_at,
        "replies": replies_with_users
    }
    return CommentRead(**comment_dict)


@router.post("/comments", response_model=CommentRead, status_code=201)
def create_comment(comment_data: CommentCreate, db: Session = Depends(get_db)):
    """Create a new comment."""
    # Verify ticket exists
    ticket = db.query(Ticket).filter(Ticket.id == comment_data.ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    # Verify author exists
    author = db.query(User).filter(User.id == comment_data.author_id).first()
    if not author:
        raise HTTPException(status_code=404, detail="Author not found")
    
    # Verify parent comment exists if parent_id is provided
    if comment_data.parent_id:
        parent = db.query(Comment).filter(Comment.id == comment_data.parent_id).first()
        if not parent:
            raise HTTPException(status_code=404, detail="Parent comment not found")
    
    comment = Comment(**comment_data.model_dump())
    db.add(comment)
    db.commit()
    db.refresh(comment)
    
    # Build response with author info
    comment_dict = {
        "id": comment.id,
        "ticket_id": comment.ticket_id,
        "author_id": comment.author_id,
        "author": UserRead.model_validate(author),
        "content": comment.content,
        "parent_id": comment.parent_id,
        "edited_at": comment.edited_at,
        "edited_by_id": comment.edited_by_id,
        "edited_by": None,
        "is_edited": comment.is_edited,
        "is_deleted": comment.is_deleted,
        "created_at": comment.created_at,
        "updated_at": comment.updated_at,
        "replies": []
    }
    return CommentRead(**comment_dict)


@router.patch("/comments/{comment_id}", response_model=CommentRead)
def update_comment(comment_id: int, comment_data: CommentUpdate, db: Session = Depends(get_db)):
    """Update a comment."""
    comment = db.query(Comment).filter(Comment.id == comment_id, Comment.is_deleted == False).first()
    if not comment:
        raise HTTPException(status_code=404, detail="Comment not found")
    
    update_data = comment_data.model_dump(exclude_unset=True)
    # Extract edited_by_id from update_data to handle it separately
    edited_by_id = update_data.pop('edited_by_id', None)
    
    # If edited_by_id is provided, verify editor exists
    if edited_by_id:
        editor = db.query(User).filter(User.id == edited_by_id).first()
        if not editor:
            raise HTTPException(status_code=404, detail="Editor not found")
    
    # Update comment fields
    for field, value in update_data.items():
        setattr(comment, field, value)
    
    # Mark as edited if content was updated and edited_by_id is provided
    if 'content' in update_data and edited_by_id:
        comment.is_edited = True
        comment.edited_at = datetime.utcnow()
        comment.edited_by_id = edited_by_id
    
    db.commit()
    db.refresh(comment)
    
    # Get author and edited_by info
    author = db.query(User).filter(User.id == comment.author_id).first()
    edited_by = db.query(User).filter(User.id == comment.edited_by_id).first()
    
    # Get replies
    replies = db.query(Comment).filter(Comment.parent_id == comment_id, Comment.is_deleted == False).all()
    replies_with_users = []
    for reply in replies:
        reply_author = db.query(User).filter(User.id == reply.author_id).first()
        reply_dict = {
            "id": reply.id,
            "ticket_id": reply.ticket_id,
            "author_id": reply.author_id,
            "author": UserRead.model_validate(reply_author) if reply_author else None,
            "content": reply.content,
            "parent_id": reply.parent_id,
            "edited_at": reply.edited_at,
            "edited_by_id": reply.edited_by_id,
            "edited_by": None,
            "is_edited": reply.is_edited,
            "is_deleted": reply.is_deleted,
            "created_at": reply.created_at,
            "updated_at": reply.updated_at,
            "replies": []
        }
        replies_with_users.append(CommentRead(**reply_dict))
    
    comment_dict = {
        "id": comment.id,
        "ticket_id": comment.ticket_id,
        "author_id": comment.author_id,
        "author": UserRead.model_validate(author) if author else None,
        "content": comment.content,
        "parent_id": comment.parent_id,
        "edited_at": comment.edited_at,
        "edited_by_id": comment.edited_by_id,
        "edited_by": UserRead.model_validate(edited_by) if edited_by else None,
        "is_edited": comment.is_edited,
        "is_deleted": comment.is_deleted,
        "created_at": comment.created_at,
        "updated_at": comment.updated_at,
        "replies": replies_with_users
    }
    return CommentRead(**comment_dict)


@router.delete("/comments/{comment_id}", status_code=204)
def delete_comment(comment_id: int, db: Session = Depends(get_db)):
    """Delete a comment (soft delete)."""
    comment = db.query(Comment).filter(Comment.id == comment_id, Comment.is_deleted == False).first()
    if not comment:
        raise HTTPException(status_code=404, detail="Comment not found")
    
    # Soft delete
    comment.is_deleted = True
    db.commit()
    return None

