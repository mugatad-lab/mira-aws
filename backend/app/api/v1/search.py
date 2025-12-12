"""Search API endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional, List

from app.database import get_db
from app.models.ticket import Ticket
from app.models.project import Project
from app.models.user import User
from app.models.team import Team
from app.models.epic import Epic
from app.schemas.search import SearchResponse, SearchResultItem

router = APIRouter()


@router.get("/search", response_model=SearchResponse)
def search(
    q: str = Query(..., description="Search query"),
    types: Optional[str] = Query(None, description="Comma-separated list of types to search (ticket,project,user,team,epic)"),
    limit: int = Query(20, ge=1, le=100, description="Maximum number of results per type"),
    db: Session = Depends(get_db),
):
    """Global search across tickets, projects, users, teams, and epics."""
    if not q or len(q.strip()) == 0:
        return SearchResponse(query=q, results=[], total=0)
    
    search_query = f"%{q.strip()}%"
    results: List[SearchResultItem] = []
    
    # Determine which types to search
    search_types = set()
    if types:
        search_types = set(t.strip().lower() for t in types.split(","))
    else:
        # Search all types if not specified
        search_types = {"ticket", "project", "user", "team", "epic"}
    
    # Search tickets
    if "ticket" in search_types:
        tickets = db.query(Ticket).filter(
            (Ticket.summary.ilike(search_query)) | (Ticket.description.ilike(search_query))
        ).limit(limit).all()
        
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
        projects = db.query(Project).filter(
            (Project.name.ilike(search_query)) | (Project.description.ilike(search_query))
        ).limit(limit).all()
        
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
        users = db.query(User).filter(
            (User.display_name.ilike(search_query)) | (User.email.ilike(search_query))
        ).limit(limit).all()
        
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
        teams = db.query(Team).filter(
            (Team.name.ilike(search_query)) | (Team.description.ilike(search_query))
        ).limit(limit).all()
        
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
        epics = db.query(Epic).filter(
            (Epic.name.ilike(search_query)) | (Epic.description.ilike(search_query))
        ).limit(limit).all()
        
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
