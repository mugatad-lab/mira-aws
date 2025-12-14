"""Boards API endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import Optional, List

from app.database import get_db
from app.models.board import Board, BoardColumn
from app.models.sprint import Sprint
from app.models.enums import BoardType, SprintStatus
from app.schemas.board import (
    BoardCreate,
    BoardUpdate,
    BoardRead,
    BoardListResponse,
    BoardListRead,
    SprintSummary,
    BoardColumnSummary,
    BoardColumnCreate,
    BoardColumnBatchCreate,
    BoardColumnUpdate,
    BoardColumnRead,
)

router = APIRouter()


@router.get("/boards", response_model=BoardListResponse)
def list_boards(
    projectId: Optional[int] = Query(None, description="Filter by project ID"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
):
    """List boards with optional filters."""
    query = db.query(Board)
    
    if projectId:
        query = query.filter(Board.project_id == projectId)
    
    total = query.count()
    boards = query.offset(skip).limit(limit).all()
    
    # Build enriched board list
    boards_list = []
    for board in boards:
        # Count columns
        column_count = db.query(func.count(BoardColumn.id)).filter(
            BoardColumn.board_id == board.id
        ).scalar() or 0
        
        # Get board columns
        columns = []
        for column in board.columns:
            columns.append(BoardColumnSummary(
                id=column.id,
                name=column.name,
                type=column.type,
                color=column.color,
                order=column.order,
                isDefault=column.is_default
            ))
        
        # Count active sprints
        active_sprint_count = db.query(func.count(Sprint.id)).filter(
            Sprint.board_id == board.id,
            Sprint.status == SprintStatus.ACTIVE
        ).scalar() or 0
        
        # Get all sprints (not just active)
        sprints = []
        for sprint in board.sprints:
            # Map status enum to string
            status_str = sprint.status.value if hasattr(sprint.status, 'value') else str(sprint.status)
            status_map = {
                "planned": "upcoming",
                "active": "in-progress",
                "completed": "completed",
                "closed": "completed"
            }
            status_str = status_map.get(status_str, status_str)
            
            sprints.append(SprintSummary(
                id=sprint.id,
                name=sprint.name,
                status=status_str
            ))
        
        boards_list.append(BoardListRead(
            id=board.id,
            name=board.name,
            description=board.description,
            type=board.type,
            projectId=board.project_id,
            columnCount=column_count,
            activeSprintCount=active_sprint_count,
            boardColumns=columns,
            sprints=sprints,
            createdAt=board.created_at,
            updatedAt=board.updated_at
        ))
    
    return BoardListResponse(boards=boards_list, total=total)


@router.get("/boards/{board_id}", response_model=BoardRead)
def get_board(board_id: int, db: Session = Depends(get_db)):
    """Get a single board by ID."""
    board = db.query(Board).filter(Board.id == board_id).first()
    if not board:
        raise HTTPException(status_code=404, detail="Board not found")
    
    # Get active sprints
    active_sprints = []
    for sprint in board.sprints:
        if sprint.status == SprintStatus.ACTIVE:
            # Map status enum to string
            status_str = sprint.status.value if hasattr(sprint.status, 'value') else str(sprint.status)
            status_map = {
                "planned": "upcoming",
                "active": "in-progress",
                "completed": "completed",
                "closed": "completed"
            }
            status_str = status_map.get(status_str, status_str)
            
            active_sprints.append(SprintSummary(
                id=sprint.id,
                name=sprint.name,
                status=status_str
            ))
    
    # Get board columns
    columns = []
    for column in board.columns:
        columns.append(BoardColumnSummary(
            id=column.id,
            name=column.name,
            type=column.type,
            color=column.color,
            order=column.order,
            isDefault=column.is_default
        ))
    
    return BoardRead(
        id=board.id,
        name=board.name,
        description=board.description,
        type=board.type,
        projectId=board.project_id,
        activeSprints=active_sprints,
        boardColumns=columns,
        createdAt=board.created_at,
        updatedAt=board.updated_at
    )


@router.post("/boards", response_model=BoardRead, status_code=201)
def create_board(board_data: BoardCreate, db: Session = Depends(get_db)):
    """Create a new board."""
    # Verify project exists
    from app.models.project import Project
    project = db.query(Project).filter(Project.id == board_data.projectId).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Create board
    board_dict = {
        "name": board_data.name,
        "description": board_data.description,
        "project_id": board_data.projectId,
        "type": board_data.type
    }
    board = Board(**board_dict)
    db.add(board)
    db.commit()
    db.refresh(board)
    
    # Return enriched board data
    return get_board(board.id, db)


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
    
    # Return enriched board data
    return get_board(board.id, db)


@router.delete("/boards/{board_id}", status_code=204)
def delete_board(board_id: int, db: Session = Depends(get_db)):
    """Delete a board."""
    board = db.query(Board).filter(Board.id == board_id).first()
    if not board:
        raise HTTPException(status_code=404, detail="Board not found")
    
    db.delete(board)
    db.commit()
    return None


@router.post("/boards/{board_id}/columns", response_model=BoardColumnRead, status_code=201)
def create_board_column(
    board_id: int,
    column_data: BoardColumnCreate,
    db: Session = Depends(get_db),
):
    """Create a board column."""
    # Verify board exists
    board = db.query(Board).filter(Board.id == board_id).first()
    if not board:
        raise HTTPException(status_code=404, detail="Board not found")
    
    # Create column
    column = BoardColumn(
        board_id=board_id,
        name=column_data.name,
        type=column_data.type,
        order=column_data.order,
        color=column_data.color,
        is_default=column_data.isDefault
    )
    db.add(column)
    db.commit()
    db.refresh(column)
    
    return BoardColumnRead(
        id=column.id,
        name=column.name,
        type=column.type,
        color=column.color,
        order=column.order,
        isDefault=column.is_default,
        createdAt=column.created_at,
        updatedAt=column.updated_at
    )


@router.post("/boards/{board_id}/columns/batch", response_model=List[BoardColumnRead], status_code=201)
def create_board_columns_batch(
    board_id: int,
    batch_data: BoardColumnBatchCreate,
    db: Session = Depends(get_db),
):
    """Create multiple board columns at once."""
    # Verify board exists
    board = db.query(Board).filter(Board.id == board_id).first()
    if not board:
        raise HTTPException(status_code=404, detail="Board not found")
    
    # Create all columns
    created_columns = []
    for idx, column_data in enumerate(batch_data.columns):
        column = BoardColumn(
            board_id=board_id,
            name=column_data.name,
            type=column_data.type,
            order=column_data.order if column_data.order is not None else idx + 1,
            color=column_data.color,
            is_default=column_data.isDefault
        )
        db.add(column)
        created_columns.append(column)
    
    # Commit all at once
    db.commit()
    
    # Refresh all columns to get their IDs and timestamps
    for column in created_columns:
        db.refresh(column)
    
    return [
        BoardColumnRead(
            id=column.id,
            name=column.name,
            type=column.type,
            color=column.color,
            order=column.order,
            isDefault=column.is_default,
            createdAt=column.created_at,
            updatedAt=column.updated_at
        )
        for column in created_columns
    ]


@router.patch("/boards/{board_id}/columns/{column_id}", response_model=BoardColumnRead)
def update_board_column(
    board_id: int,
    column_id: int,
    column_data: BoardColumnUpdate,
    db: Session = Depends(get_db),
):
    """Update a board column."""
    # Verify board exists
    board = db.query(Board).filter(Board.id == board_id).first()
    if not board:
        raise HTTPException(status_code=404, detail="Board not found")
    
    # Verify column exists and belongs to this board
    column = db.query(BoardColumn).filter(
        BoardColumn.id == column_id,
        BoardColumn.board_id == board_id
    ).first()
    if not column:
        raise HTTPException(status_code=404, detail="Board column not found")
    
    update_data = column_data.model_dump(exclude_unset=True)
    # Map camelCase to snake_case for database fields
    field_mapping = {"isDefault": "is_default"}
    for field, value in update_data.items():
        db_field = field_mapping.get(field, field)
        setattr(column, db_field, value)
    
    db.commit()
    db.refresh(column)
    
    return BoardColumnRead(
        id=column.id,
        name=column.name,
        type=column.type,
        color=column.color,
        order=column.order,
        isDefault=column.is_default,
        createdAt=column.created_at,
        updatedAt=column.updated_at
    )


@router.delete("/boards/{board_id}/columns/{column_id}", status_code=204)
def delete_board_column(
    board_id: int,
    column_id: int,
    db: Session = Depends(get_db),
):
    """Delete a board column."""
    # Verify board exists
    board = db.query(Board).filter(Board.id == board_id).first()
    if not board:
        raise HTTPException(status_code=404, detail="Board not found")
    
    # Verify column exists and belongs to this board
    column = db.query(BoardColumn).filter(
        BoardColumn.id == column_id,
        BoardColumn.board_id == board_id
    ).first()
    if not column:
        raise HTTPException(status_code=404, detail="Board column not found")
    
    db.delete(column)
    db.commit()
    return None


@router.get("/boards/{board_id}/columns", response_model=List[BoardColumnRead])
def get_board_columns(
    board_id: int,
    db: Session = Depends(get_db),
):
    """Get all columns for a board."""
    # Verify board exists
    board = db.query(Board).filter(Board.id == board_id).first()
    if not board:
        raise HTTPException(status_code=404, detail="Board not found")
    
    # Get all columns for this board, ordered by order field
    columns = db.query(BoardColumn).filter(
        BoardColumn.board_id == board_id
    ).order_by(BoardColumn.order.asc().nulls_last(), BoardColumn.id.asc()).all()
    
    return [
        BoardColumnRead(
            id=column.id,
            name=column.name,
            type=column.type,
            color=column.color,
            order=column.order,
            isDefault=column.is_default,
            createdAt=column.created_at,
            updatedAt=column.updated_at
        )
        for column in columns
    ]
