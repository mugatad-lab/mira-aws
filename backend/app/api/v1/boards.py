"""Boards API endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional

from app.database import get_db
from app.models.board import Board
from app.models.enums import BoardType
from app.schemas.board import BoardCreate, BoardUpdate, BoardRead, BoardListResponse

router = APIRouter()


@router.get("/boards", response_model=BoardListResponse)
def list_boards(
    project_id: Optional[int] = Query(None, description="Filter by project ID"),
    type: Optional[BoardType] = Query(None, description="Filter by board type"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
):
    """List boards with optional filters."""
    query = db.query(Board)
    
    if project_id:
        query = query.filter(Board.project_id == project_id)
    
    if type:
        query = query.filter(Board.type == type)
    
    total = query.count()
    boards = query.offset(skip).limit(limit).all()
    
    return BoardListResponse(boards=boards, total=total)


@router.get("/boards/{board_id}", response_model=BoardRead)
def get_board(board_id: int, db: Session = Depends(get_db)):
    """Get a single board by ID."""
    board = db.query(Board).filter(Board.id == board_id).first()
    if not board:
        raise HTTPException(status_code=404, detail="Board not found")
    return board


@router.post("/boards", response_model=BoardRead, status_code=201)
def create_board(board_data: BoardCreate, db: Session = Depends(get_db)):
    """Create a new board."""
    board = Board(**board_data.model_dump())
    db.add(board)
    db.commit()
    db.refresh(board)
    return board


@router.patch("/boards/{board_id}", response_model=BoardRead)
def update_board(board_id: int, board_data: BoardUpdate, db: Session = Depends(get_db)):
    """Update a board."""
    board = db.query(Board).filter(Board.id == board_id).first()
    if not board:
        raise HTTPException(status_code=404, detail="Board not found")
    
    update_data = board_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(board, field, value)
    
    db.commit()
    db.refresh(board)
    return board


@router.delete("/boards/{board_id}", status_code=204)
def delete_board(board_id: int, db: Session = Depends(get_db)):
    """Delete a board."""
    board = db.query(Board).filter(Board.id == board_id).first()
    if not board:
        raise HTTPException(status_code=404, detail="Board not found")
    
    db.delete(board)
    db.commit()
    return None

