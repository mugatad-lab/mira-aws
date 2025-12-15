"""Search API endpoints."""

from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional, List

from app.database import get_db
from app.models.ticket import Ticket
from app.models.project import Project
from app.models.user import User
from app.models.team import Team
from app.models.epic import Epic
from app.models.ticket_label import TicketLabel
from app.models.enums import TicketStatus
from app.schemas.search import SearchResponse, SearchResultItem

router = APIRouter()


def has_ticket_only_filters(
    assignee_id: Optional[int],
    reporter_id: Optional[int],
    status: Optional[str],
    label_ids: Optional[str],
) -> bool:
    """Check if any ticket-only filters are applied."""
    return any([assignee_id, reporter_id, status, label_ids])


@router.get("/search", response_model=SearchResponse)
def search(
    q: str = Query(..., description="Search query"),
    types: Optional[str] = Query(None, description="Comma-separated list of types to search (ticket,project,user,team,epic)"),
    limit: int = Query(20, ge=1, le=100, description="Maximum number of results per type"),
    project_ids: Optional[str] = Query(None, description="Comma-separated project IDs to filter entities within specific projects"),
    updated_since: Optional[int] = Query(None, description="Epoch timestamp - return entities updated after this time"),
    assignee_id: Optional[int] = Query(None, description="Filter tickets by assignee (ticket-only)"),
    reporter_id: Optional[int] = Query(None, description="Filter tickets by reporter (ticket-only)"),
    status: Optional[str] = Query(None, description="Filter tickets by status value (ticket-only)"),
    label_ids: Optional[str] = Query(None, description="Comma-separated label IDs (ticket-only)"),
    db: Session = Depends(get_db),
):
    """Global search across tickets, projects, users, teams, and epics."""
    if not q or len(q.strip()) == 0:
        return SearchResponse(query=q, results=[], total=0)
    
    search_query = f"%{q.strip()}%"
    results: List[SearchResultItem] = []
    
    # Check if ticket-only filters are applied
    ticket_only_filters_applied = has_ticket_only_filters(assignee_id, reporter_id, status, label_ids)
    
    # Determine which types to search
    search_types = set()
    if ticket_only_filters_applied:
        # If ticket-only filters are applied, only search tickets
        search_types = {"ticket"}
    elif types:
        search_types = set(t.strip().lower() for t in types.split(","))
    else:
        # Search all types if not specified
        search_types = {"ticket", "project", "user", "team", "epic"}
    
    # Parse project_ids if provided
    parsed_project_ids = None
    if project_ids:
        parsed_project_ids = [int(pid.strip()) for pid in project_ids.split(",") if pid.strip()]
    
    # If project_ids is set, exclude users and teams (they don't have direct project association)
    if parsed_project_ids:
        search_types.discard("user")
        search_types.discard("team")
    
    # Convert updated_since epoch to datetime if provided
    updated_since_dt = datetime.fromtimestamp(updated_since) if updated_since else None
    
    # Parse label_ids if provided
    parsed_label_ids = None
    if label_ids:
        parsed_label_ids = [int(lid.strip()) for lid in label_ids.split(",") if lid.strip()]
    
    # Search tickets
    if "ticket" in search_types:
        ticket_query = db.query(Ticket).filter(
            (Ticket.summary.ilike(search_query)) | (Ticket.description.ilike(search_query))
        )
        
        # Apply project_ids filter
        if parsed_project_ids:
            ticket_query = ticket_query.filter(Ticket.project_id.in_(parsed_project_ids))
        
        # Apply updated_since filter
        if updated_since_dt:
            ticket_query = ticket_query.filter(Ticket.updated_at >= updated_since_dt)
        
        # Apply assignee_id filter
        if assignee_id:
            ticket_query = ticket_query.filter(Ticket.assignee_id == assignee_id)
        
        # Apply reporter_id filter
        if reporter_id:
            ticket_query = ticket_query.filter(Ticket.reporter_id == reporter_id)
        
        # Apply status filter
        if status:
            try:
                status_enum = TicketStatus(status)
                ticket_query = ticket_query.filter(Ticket.status == status_enum)
            except ValueError:
                pass  # Invalid status value, skip filter
        
        # Apply label_ids filter
        if parsed_label_ids:
            ticket_query = ticket_query.join(TicketLabel).filter(
                TicketLabel.label_id.in_(parsed_label_ids)
            ).distinct()
        
        tickets = ticket_query.limit(limit).all()
        
        for ticket in tickets:
            ticket_key = ticket.key if hasattr(ticket, 'key') else f"TICKET-{ticket.id}"
            results.append(SearchResultItem(
                id=ticket_key,
                type="ticket",
                title=ticket.summary,
                description=ticket.description,
                url=f"/tickets/{ticket.id}"
            ))
    
    # Search projects
    if "project" in search_types:
        project_query = db.query(Project).filter(
            (Project.name.ilike(search_query)) | (Project.description.ilike(search_query))
        )
        
        # Apply project_ids filter (returns only the specific projects)
        if parsed_project_ids:
            project_query = project_query.filter(Project.id.in_(parsed_project_ids))
        
        # Apply updated_since filter
        if updated_since_dt:
            project_query = project_query.filter(Project.updated_at >= updated_since_dt)
        
        projects = project_query.limit(limit).all()
        
        for project in projects:
            results.append(SearchResultItem(
                id=f"PRJ-{project.id}",
                type="project",
                title=project.name,
                description=project.description,
                url=f"/projects/{project.id}"
            ))
    
    # Search users
    if "user" in search_types:
        user_query = db.query(User).filter(
            (User.display_name.ilike(search_query)) | (User.email.ilike(search_query))
        )
        
        # Apply updated_since filter
        if updated_since_dt:
            user_query = user_query.filter(User.updated_at >= updated_since_dt)
        
        users = user_query.limit(limit).all()
        
        for user in users:
            results.append(SearchResultItem(
                id=f"USR-{user.id}",
                type="user",
                title=user.display_name,
                description=user.email,
                url=f"/users/{user.id}"
            ))
    
    # Search teams
    if "team" in search_types:
        team_query = db.query(Team).filter(
            (Team.name.ilike(search_query)) | (Team.description.ilike(search_query))
        )
        
        # Apply updated_since filter
        if updated_since_dt:
            team_query = team_query.filter(Team.updated_at >= updated_since_dt)
        
        teams = team_query.limit(limit).all()
        
        for team in teams:
            results.append(SearchResultItem(
                id=f"TEAM-{team.id}",
                type="team",
                title=team.name,
                description=team.description,
                url=f"/teams/{team.id}"
            ))
    
    # Search epics
    if "epic" in search_types:
        epic_query = db.query(Epic).filter(
            (Epic.name.ilike(search_query)) | (Epic.description.ilike(search_query))
        )
        
        # Apply project_ids filter
        if parsed_project_ids:
            epic_query = epic_query.filter(Epic.project_id.in_(parsed_project_ids))
        
        # Apply updated_since filter
        if updated_since_dt:
            epic_query = epic_query.filter(Epic.updated_at >= updated_since_dt)
        
        epics = epic_query.limit(limit).all()
        
        for epic in epics:
            results.append(SearchResultItem(
                id=f"EPC-{epic.id}",
                type="epic",
                title=epic.name,
                description=epic.description,
                url=f"/epics/{epic.id}"
            ))
    
    return SearchResponse(
        query=q,
        results=results,
        total=len(results)
    )
