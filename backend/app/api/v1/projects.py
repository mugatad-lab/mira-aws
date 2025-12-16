"""Projects API endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Query, Header
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import Optional


def is_project_admin(db: Session, project_id: int, user_id: int) -> bool:
    """Check if a user is an admin of the project."""
    member = (
        db.query(ProjectMember)
        .filter(
            ProjectMember.project_id == project_id,
            ProjectMember.user_id == user_id,
            ProjectMember.role == UserRole.ADMIN
        )
        .first()
    )
    return member is not None

from app.database import get_db
from app.models.project import Project, ProjectMember
from app.models.user import User
from app.models.organization import Organization
from app.models.board import Board
from app.models.ticket import Ticket
from app.models.epic import Epic
from app.models.enums import ProjectStatus, UserRole, ProjectAccess, TicketStatus, TicketType, Priority
from datetime import datetime, timedelta
from app.schemas.project import (
    ProjectCreate,
    ProjectUpdate,
    ProjectRead,
    ProjectListResponse,
    ProjectListRead,
    ProjectMemberAddRequest,
    ProjectMemberAddResponse,
    ProjectMemberUpdateRequest,
    ProjectMemberUpdateResponse,
    UserSummary,
    ProjectMemberSummary,
    BoardSummary,
    ProjectSummaryResponse,
    MetricCard,
    StatusOverview,
    StatusCount,
    PriorityBreakdown,
    PriorityCount,
    TypesOfWork,
    WorkTypePercentage,
    TeamWorkload,
    TeamMemberWorkload,
    EpicProgressList,
    EpicProgress,
    EpicProgressStatus,
)

router = APIRouter()


@router.get("/projects", response_model=ProjectListResponse)
def list_projects(
    isActive: Optional[bool] = Query(None, description="Filter by active status"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db),
):
    """List projects with optional filters."""
    query = db.query(Project)
    
    if isActive is not None:
        # Map isActive boolean to ProjectStatus
        if isActive:
            query = query.filter(Project.status == ProjectStatus.ACTIVE)
        else:
            query = query.filter(Project.status == ProjectStatus.ARCHIVED)
    
    total = query.count()
    projects = query.offset(skip).limit(limit).all()
    
    # Build enriched project list
    projects_list = []
    for project in projects:
        # Get lead
        lead = None
        if project.lead_id is not None:
            lead_user = db.query(User).filter(User.id == project.lead_id).first()
            if lead_user:
                lead = UserSummary(
                    id=lead_user.id,
                    name=lead_user.display_name,
                    email=lead_user.email
                )
        
        # Count members
        member_count = db.query(func.count(ProjectMember.id)).filter(
            ProjectMember.project_id == project.id
        ).scalar() or 0
        
        # Get members list
        members = []
        for member in project.members:
            user = db.query(User).filter(User.id == member.user_id).first()
            if user:
                members.append(ProjectMemberSummary(
                    id=user.id,
                    name=user.display_name,
                    email=user.email,
                    role=member.role.value
                ))
        
        # Count tickets
        ticket_count = db.query(func.count(Ticket.id)).filter(
            Ticket.project_id == project.id
        ).scalar() or 0
        
        projects_list.append(ProjectListRead(
            id=project.id,
            key=project.key,
            name=project.name,
            description=project.description,
            isActive=(project.status == ProjectStatus.ACTIVE),
            category=project.category,
            lead=lead,
            memberCount=member_count,
            members=members,
            ticketCount=ticket_count,
            createdAt=project.created_at,
            updatedAt=project.updated_at
        ))
    
    return ProjectListResponse(projects=projects_list, total=total)


@router.get("/projects/{project_id}", response_model=ProjectRead)
def get_project(project_id: int, db: Session = Depends(get_db)):
    """Get a single project by ID."""
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Get lead
    lead = None
    if project.lead_id is not None:
        lead_user = db.query(User).filter(User.id == project.lead_id).first()
        if lead_user:
            lead = UserSummary(
                id=lead_user.id,
                name=lead_user.display_name,
                email=lead_user.email
            )
    
    # Get members
    members = []
    for member in project.members:
        user = db.query(User).filter(User.id == member.user_id).first()
        if user:
            members.append(ProjectMemberSummary(
                id=user.id,
                name=user.display_name,
                email=user.email,
                role=member.role.value
            ))
    
    # Get boards
    boards_list = []
    for board in project.boards:
        boards_list.append(BoardSummary(
            id=board.id,
            name=board.name
        ))
    
    return ProjectRead(
        id=project.id,
        key=project.key,
        name=project.name,
        description=project.description,
        isActive=(project.status == ProjectStatus.ACTIVE),
        access=project.access.value.lower() if project.access else "open",
        category=project.category,
        lead=lead,
        members=members,
        boards=boards_list,
        sprints=[],  # Empty for now
        iconUrl=None,  # Not stored in DB yet
        createdAt=project.created_at,
        updatedAt=project.updated_at
    )


@router.post("/projects", response_model=ProjectRead, status_code=201)
def create_project(project_data: ProjectCreate, db: Session = Depends(get_db)):
    """Create a new project."""
    # Check if key already exists
    existing = db.query(Project).filter(Project.key == project_data.key).first()
    if existing:
        raise HTTPException(status_code=400, detail="Project key already exists")
    
    # Get the first organization as default (or create one if none exists)
    org = db.query(Organization).first()
    if not org:
        existing_org = db.query(Organization).filter(Organization.slug == "default").first()
        if existing_org:
            org = existing_org
        else:
            org = Organization(
                name="Default Organization",
                slug="default",
                description="Default organization for projects"
            )
            db.add(org)
            db.commit()
            db.refresh(org)
    
    # Validate lead exists if provided
    if project_data.leadId:
        lead_user = db.query(User).filter(User.id == project_data.leadId).first()
        if not lead_user:
            raise HTTPException(status_code=404, detail=f"User with id {project_data.leadId} not found")
    
    # Validate all member user IDs exist
    if project_data.memberIds:
        for user_id in project_data.memberIds:
            user = db.query(User).filter(User.id == user_id).first()
            if not user:
                raise HTTPException(status_code=404, detail=f"User with id {user_id} not found")
    
    # Handle access level if provided
    access_value = ProjectAccess.OPEN  # Default to OPEN
    if hasattr(project_data, 'access') and project_data.access:
        try:
            access_value = ProjectAccess(project_data.access.lower())
        except ValueError:
            raise HTTPException(status_code=400, detail=f"Invalid access level: {project_data.access}")
    
    # Create project
    project_dict = {
        "key": project_data.key,
        "name": project_data.name,
        "description": project_data.description,
        "category": project_data.category,
        "organization_id": org.id,
        "lead_id": project_data.leadId,
        "status": ProjectStatus.ACTIVE,
        "access": access_value
    }
    project = Project(**project_dict)
    db.add(project)
    db.commit()
    db.refresh(project)
    
    # Add members if provided
    if project_data.memberIds:
        for user_id in project_data.memberIds:
            # Check if already a member (shouldn't happen for new project)
            existing_member = db.query(ProjectMember).filter(
                ProjectMember.project_id == project.id,
                ProjectMember.user_id == user_id
            ).first()
            if not existing_member:
                member = ProjectMember(
                    project_id=project.id,
                    user_id=user_id,
                    role=UserRole.MEMBER
                )
                db.add(member)
        db.commit()
    
    # Create default board for the project
    from app.models.enums import BoardType
    from app.models.board import BoardColumn
    
    default_board = Board(
        name=f"{project.name} Board",
        project_id=project.id,
        type=BoardType.SCRUM,
        description=f"Default board for {project.name}"
    )
    db.add(default_board)
    db.commit()
    db.refresh(default_board)
    
    # Create default columns for the board
    default_columns = [
        {"name": "To Do", "type": "todo", "order": 1, "color": "#6B7280"},
        {"name": "In Progress", "type": "in-progress", "order": 2, "color": "#3B82F6"},
        {"name": "Testing", "type": "testing", "order": 3, "color": "#F59E0B"},
        {"name": "Done", "type": "done", "order": 4, "color": "#10B981"},
    ]
    
    for col_data in default_columns:
        column = BoardColumn(
            board_id=default_board.id,
            name=col_data["name"],
            type=col_data["type"],
            order=col_data["order"],
            color=col_data["color"],
            is_default=False
        )
        db.add(column)
    
    db.commit()
    
    # Return enriched project data
    return get_project(project.id, db)


@router.patch("/projects/{project_id}", response_model=ProjectRead)
def update_project(
    project_id: int,
    project_data: ProjectUpdate,
    db: Session = Depends(get_db),
    x_user_id: Optional[int] = Header(None, alias="X-User-Id"),
):
    """Update a project.
    
    Note: Changing the access level requires the user to be an admin of the project.
    The user ID should be passed in the X-User-Id header.
    """
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    update_data = project_data.model_dump(exclude_unset=True)
    
    # Check if access is being changed - requires admin permission
    if "access" in update_data and update_data["access"] is not None:
        if x_user_id is None:
            raise HTTPException(
                status_code=401,
                detail="User ID required to change access level. Provide X-User-Id header."
            )
        if not is_project_admin(db, project_id, x_user_id):
            raise HTTPException(
                status_code=403,
                detail="Only project admins can change the access level"
            )
    
    for field, value in update_data.items():
        # Handle access field - convert string to enum (frontend sends lowercase)
        if field == "access" and value is not None:
            try:
                value = ProjectAccess(value.lower())
            except ValueError:
                raise HTTPException(status_code=400, detail=f"Invalid access level: {value}")
        setattr(project, field, value)
    
    db.commit()
    db.refresh(project)
    
    # Return enriched project data
    return get_project(project.id, db)


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(project_id: int, db: Session = Depends(get_db)):
    """Delete a project."""
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    db.delete(project)
    db.commit()
    return None


@router.post("/projects/{project_id}/members", response_model=ProjectMemberAddResponse, status_code=201)
def add_member_to_project(
    project_id: int,
    member_data: ProjectMemberAddRequest,
    db: Session = Depends(get_db),
):
    """Add a member to a project."""
    # Verify project exists
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Verify user exists
    user = db.query(User).filter(User.id == member_data.userId).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Check if member already exists
    existing = (
        db.query(ProjectMember)
        .filter(ProjectMember.project_id == project_id, ProjectMember.user_id == member_data.userId)
        .first()
    )
    if existing:
        raise HTTPException(status_code=400, detail="User is already a project member")
    
    # Create project member
    try:
        role = UserRole(member_data.role)
    except ValueError:
        raise HTTPException(status_code=400, detail=f"Invalid role: {member_data.role}")
    
    member = ProjectMember(
        project_id=project_id,
        user_id=member_data.userId,
        role=role
    )
    db.add(member)
    db.commit()
    db.refresh(member)
    
    # Return response
    return ProjectMemberAddResponse(
        id=user.id,
        name=user.display_name,
        email=user.email,
        role=member.role.value,
        addedAt=member.joined_at
    )


@router.delete("/projects/{project_id}/members/{user_id}", status_code=204)
def remove_member_from_project(
    project_id: int,
    user_id: int,
    db: Session = Depends(get_db),
):
    """Remove a member from a project."""
    member = (
        db.query(ProjectMember)
        .filter(ProjectMember.project_id == project_id, ProjectMember.user_id == user_id)
        .first()
    )
    if not member:
        raise HTTPException(status_code=404, detail="Project member not found")
    
    db.delete(member)
    db.commit()
    return None


@router.patch("/projects/{project_id}/members/{user_id}", response_model=ProjectMemberUpdateResponse)
def update_project_member_role(
    project_id: int,
    user_id: int,
    member_data: ProjectMemberUpdateRequest,
    db: Session = Depends(get_db),
):
    """Update a project member's role."""
    member = (
        db.query(ProjectMember)
        .filter(ProjectMember.project_id == project_id, ProjectMember.user_id == user_id)
        .first()
    )
    if not member:
        raise HTTPException(status_code=404, detail="Project member not found")
    
    # Validate role
    try:
        role = UserRole(member_data.role)
    except ValueError:
        raise HTTPException(status_code=400, detail=f"Invalid role: {member_data.role}")
    
    member.role = role
    db.commit()
    db.refresh(member)
    
    # Get user for response
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    return ProjectMemberUpdateResponse(
        id=user.id,
        name=user.display_name,
        role=member.role.value,
        updatedAt=member.joined_at
    )


@router.get("/projects/{project_id}/summary", response_model=ProjectSummaryResponse)
def get_project_summary(
    project_id: int,
    db: Session = Depends(get_db),
):
    """Get comprehensive project summary statistics.
    
    Returns:
    - Top metrics (completed, updated, created, due soon) for 7-day periods
    - Status overview with counts
    - Priority breakdown
    - Types of work percentages
    - Team workload percentages
    - Epic progress breakdown
    """
    # Verify project exists
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Get all tickets for this project
    tickets = db.query(Ticket).filter(Ticket.project_id == project_id).all()
    
    # Calculate date ranges for 7-day periods
    # Use timezone-naive datetime since SQLite stores naive datetimes
    now = datetime.utcnow()
    seven_days_ago = now - timedelta(days=7)
    seven_days_ahead = now + timedelta(days=7)
    
    # 1. Top Metrics (7-day periods)
    # Handle timezone-aware and timezone-naive datetimes
    def is_after_cutoff(dt, cutoff):
        if dt is None:
            return False
        # Remove timezone info for comparison if present
        dt_naive = dt.replace(tzinfo=None) if dt.tzinfo else dt
        cutoff_naive = cutoff.replace(tzinfo=None) if cutoff.tzinfo else cutoff
        return dt_naive >= cutoff_naive
    
    completed_count = sum(1 for t in tickets if t.status == TicketStatus.DONE and is_after_cutoff(t.updated_at, seven_days_ago))
    updated_count = sum(1 for t in tickets if is_after_cutoff(t.updated_at, seven_days_ago))
    created_count = sum(1 for t in tickets if is_after_cutoff(t.created_at, seven_days_ago))
    # Note: Tickets don't have due_date, so we'll use 0 for due soon
    # In a real implementation, you might check epic due dates or other related fields
    due_soon_count = 0  # Placeholder since tickets don't have due_date
    
    metrics = [
        MetricCard(count=completed_count, label="Completed", period="in the last 7 days"),
        MetricCard(count=updated_count, label="Updated", period="in the last 7 days"),
        MetricCard(count=created_count, label="Created", period="in the last 7 days"),
        MetricCard(count=due_soon_count, label="Due Soon", period="in the next 7 days"),
    ]
    
    # 2. Status Overview
    status_counts = {}
    for ticket in tickets:
        status = ticket.status.value
        status_counts[status] = status_counts.get(status, 0) + 1
    
    # Map statuses to display names (matching the UI)
    status_mapping = {
        "backlog": "To Do",
        "selected": "To Do",
        "in-progress": "In Progress",
        "in-review": "In Review",
        "done": "Done",
        "blocked": "Blocked",
    }
    
    status_list = []
    for status, count in status_counts.items():
        display_name = status_mapping.get(status) or status.title()
        status_list.append(StatusCount(status=display_name, count=count))
    
    # Add zero counts for statuses that don't exist
    all_statuses = ["To Do", "In Progress", "Done", "Blocked", "In Review", "Testing", "Obsolete Testing", "Frontend Review"]
    existing_statuses = {s.status for s in status_list}
    for status_name in all_statuses:
        if status_name not in existing_statuses:
            status_list.append(StatusCount(status=status_name, count=0))
    
    status_overview = StatusOverview(
        total=len(tickets),
        statuses=status_list
    )
    
    # 3. Priority Breakdown
    priority_counts = {}
    for ticket in tickets:
        priority = ticket.priority.value
        priority_counts[priority] = priority_counts.get(priority, 0) + 1
    
    # Map priorities to display names (matching the UI: Highest, High, Medium, Low, Lowest)
    priority_mapping = {
        "critical": "Highest",
        "high": "High",
        "medium": "Medium",
        "low": "Low",
    }
    
    priority_list = []
    for priority, count in priority_counts.items():
        display_name = priority_mapping.get(priority) or priority.title()
        priority_list.append(PriorityCount(priority=display_name, count=count))
    
    # Add zero counts for priorities that don't exist
    all_priorities = ["Highest", "High", "Medium", "Low", "Lowest"]
    existing_priorities = {p.priority for p in priority_list}
    for priority_name in all_priorities:
        if priority_name not in existing_priorities:
            priority_list.append(PriorityCount(priority=priority_name, count=0))
    
    priority_breakdown = PriorityBreakdown(priorities=priority_list)
    
    # 4. Types of Work (percentages)
    type_counts = {}
    for ticket in tickets:
        ticket_type = ticket.type.value
        type_counts[ticket_type] = type_counts.get(ticket_type, 0) + 1
    
    total_tickets = len(tickets)
    type_percentages = []
    if total_tickets > 0:
        for ticket_type, count in type_counts.items():
            percentage = round((count / total_tickets) * 100, 1)
            type_percentages.append(WorkTypePercentage(type=ticket_type.title(), percentage=percentage))
    
    # Add zero percentages for types that don't exist
    all_types = ["Task", "Bug", "Story", "Epic", "Subtask", "Request", "Feature"]
    existing_types = {t.type for t in type_percentages}
    for type_name in all_types:
        if type_name not in existing_types:
            type_percentages.append(WorkTypePercentage(type=type_name, percentage=0.0))
    
    types_of_work = TypesOfWork(types=type_percentages)
    
    # 5. Team Workload
    # Get all project members
    project_members = db.query(ProjectMember).filter(ProjectMember.project_id == project_id).all()
    
    team_workload_list = []
    for member in project_members:
        user = db.query(User).filter(User.id == member.user_id).first()
        if not user:
            continue
        
        # Count tickets assigned to this user
        assigned_tickets = db.query(Ticket).filter(
            Ticket.project_id == project_id,
            Ticket.assignee_id == user.id
        ).count()
        
        # Calculate workload percentage (assigned tickets / total tickets)
        workload_percentage = round((assigned_tickets / total_tickets * 100), 1) if total_tickets > 0 else 0.0
        
        team_workload_list.append(TeamMemberWorkload(
            userId=user.id,
            name=user.display_name,
            email=user.email,
            workloadPercentage=workload_percentage
        ))
    
    # Sort by workload percentage descending
    team_workload_list.sort(key=lambda x: x.workloadPercentage, reverse=True)
    
    team_workload = TeamWorkload(members=team_workload_list)
    
    # 6. Epic Progress
    epics = db.query(Epic).filter(Epic.project_id == project_id).all()
    epic_progress_list = []
    
    for epic in epics:
        # Get all tickets for this epic
        epic_tickets = [t for t in tickets if t.epic_id == epic.id]
        
        if not epic_tickets:
            # If no tickets, show 100% "To do"
            epic_progress_list.append(EpicProgress(
                epicId=epic.id,
                name=epic.name,
                statuses=[
                    EpicProgressStatus(status="done", percentage=0.0),
                    EpicProgressStatus(status="in-progress", percentage=0.0),
                    EpicProgressStatus(status="to-do", percentage=100.0),
                ]
            ))
            continue
        
        # Count tickets by status
        done_count = sum(1 for t in epic_tickets if t.status == TicketStatus.DONE)
        in_progress_count = sum(1 for t in epic_tickets if t.status in [TicketStatus.IN_PROGRESS, TicketStatus.SELECTED])
        to_do_count = sum(1 for t in epic_tickets if t.status == TicketStatus.BACKLOG)
        
        total_epic_tickets = len(epic_tickets)
        done_pct = round((done_count / total_epic_tickets) * 100, 1) if total_epic_tickets > 0 else 0.0
        in_progress_pct = round((in_progress_count / total_epic_tickets) * 100, 1) if total_epic_tickets > 0 else 0.0
        to_do_pct = round((to_do_count / total_epic_tickets) * 100, 1) if total_epic_tickets > 0 else 0.0
        
        epic_progress_list.append(EpicProgress(
            epicId=epic.id,
            name=epic.name,
            statuses=[
                EpicProgressStatus(status="done", percentage=done_pct),
                EpicProgressStatus(status="in-progress", percentage=in_progress_pct),
                EpicProgressStatus(status="to-do", percentage=to_do_pct),
            ]
        ))
    
    epic_progress = EpicProgressList(epics=epic_progress_list)
    
    return ProjectSummaryResponse(
        metrics=metrics,
        statusOverview=status_overview,
        priorityBreakdown=priority_breakdown,
        typesOfWork=types_of_work,
        teamWorkload=team_workload,
        epicProgress=epic_progress
    )
