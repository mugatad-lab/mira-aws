"""
Migrate seed data from JSON fixtures to SQLite database
Similar to deskzen-aws migration system
"""

import sys
import json
from pathlib import Path
from datetime import datetime

# Get the script's directory and find project root
SCRIPT_DIR = Path(__file__).parent.resolve()
BACKEND_DIR = SCRIPT_DIR.parent
PROJECT_ROOT = BACKEND_DIR.parent

# Add backend directory to path
sys.path.insert(0, str(BACKEND_DIR))

from app.database import Base, _get_seed_engine
from app.models import (
    User,
    Organization,
    Team,
    Project,
    Board,
    Sprint,
    Ticket,
)
from app.models.status import Status
from app.models.team import TeamMember
from app.models.enums import BoardType, TicketStatus
from sqlalchemy import text
from sqlalchemy.orm import Session

# Find fixtures directory
FIXTURES_DIR = BACKEND_DIR / "fixtures"

# Verify fixtures directory exists
if not FIXTURES_DIR.exists():
    raise FileNotFoundError(
        f"Fixtures directory not found at {FIXTURES_DIR}. "
        f"Please ensure the fixtures are present."
    )


def parse_datetime(dt_str):
    """Parse datetime string to datetime object"""
    if not dt_str:
        return None
    try:
        # Handle ISO format with Z
        if dt_str.endswith("Z"):
            dt_str = dt_str[:-1] + "+00:00"
        return datetime.fromisoformat(dt_str.replace("Z", "+00:00"))
    except:
        return None


def migrate_schema(db: Session):
    """Migrate database schema - ensure all tables exist"""
    print("Checking database schema...")
    
    try:
        # Create all tables
        engine = _get_seed_engine()
        Base.metadata.create_all(bind=engine)
        print("  ✅ All tables created/verified.")
            
    except Exception as e:
        db.rollback()
        print(f"  ⚠️  Schema migration warning: {e}")
        # Don't fail the entire migration if schema migration has issues


def migrate_organizations(db: Session):
    """Migrate organizations"""
    print("Migrating organizations...")
    fixture_file = FIXTURES_DIR / "organizations.json"
    
    if not fixture_file.exists():
        print(f"  ⚠️  Fixture file not found: {fixture_file}")
        return
    
    with open(fixture_file) as f:
        orgs_data = json.load(f)

    for org_data in orgs_data:
        org = Organization(
            id=org_data["id"],
            name=org_data["name"],
            slug=org_data.get("slug"),
            domain=org_data.get("domain"),
            description=org_data.get("description"),
            created_at=parse_datetime(org_data.get("created_at")),
            updated_at=parse_datetime(org_data.get("updated_at")),
        )
        db.merge(org)  # Use merge to handle existing records
    db.commit()
    print(f"  ✅ Migrated {len(orgs_data)} organizations")


def migrate_users(db: Session):
    """Migrate users"""
    print("Migrating users...")
    fixture_file = FIXTURES_DIR / "users.json"
    
    if not fixture_file.exists():
        print(f"  ⚠️  Fixture file not found: {fixture_file}")
        return
    
    with open(fixture_file) as f:
        users_data = json.load(f)

    for user_data in users_data:
        # Handle preferences as JSON
        preferences_json = user_data.get("preferences")
        if preferences_json and isinstance(preferences_json, dict):
            preferences_json = json.dumps(preferences_json)

        user = User(
            id=user_data["id"],
            email=user_data["email"],
            display_name=user_data["display_name"],
            avatar_url=user_data.get("avatar_url"),
            role=user_data.get("role", "member"),
            time_zone=user_data.get("time_zone"),
            preferences_json=preferences_json,
            created_at=parse_datetime(user_data.get("created_at")),
            updated_at=parse_datetime(user_data.get("updated_at")),
        )
        db.merge(user)
    db.commit()
    print(f"  ✅ Migrated {len(users_data)} users")


def migrate_teams(db: Session):
    """Migrate teams and team members"""
    print("Migrating teams...")
    fixture_file = FIXTURES_DIR / "teams.json"
    
    if not fixture_file.exists():
        print(f"  ⚠️  Fixture file not found: {fixture_file}")
        return
    
    with open(fixture_file) as f:
        teams_data = json.load(f)

    for team_data in teams_data:
        team = Team(
            id=team_data["id"],
            organization_id=team_data.get("organization_id"),
            name=team_data["name"],
            description=team_data.get("description"),
            default_project_id=team_data.get("default_project_id"),
            created_at=parse_datetime(team_data.get("created_at")),
            updated_at=parse_datetime(team_data.get("updated_at")),
        )
        db.merge(team)

        # Add team members
        for member_data in team_data.get("members", []):
            user_id = member_data["user_id"]
            role = member_data.get("role", "member")
            
            # Check if relationship already exists
            existing = db.query(TeamMember).filter_by(
                team_id=team_data["id"],
                user_id=user_id
            ).first()
            
            if not existing:
                team_member = TeamMember(
                    team_id=team_data["id"],
                    user_id=user_id,
                    role=role
                )
                db.add(team_member)
    
    db.commit()
    print(f"  ✅ Migrated {len(teams_data)} teams")


def migrate_projects(db: Session):
    """Migrate projects"""
    print("Migrating projects...")
    fixture_file = FIXTURES_DIR / "projects.json"
    
    if not fixture_file.exists():
        print(f"  ⚠️  Fixture file not found: {fixture_file}")
        return
    
    with open(fixture_file) as f:
        projects_data = json.load(f)

    for project_data in projects_data:
        project = Project(
            id=project_data["id"],
            organization_id=project_data.get("organization_id"),
            team_id=project_data.get("team_id"),
            key=project_data["key"],
            name=project_data["name"],
            description=project_data.get("description"),
            category=project_data.get("category"),
            status=project_data.get("status", "active"),
            lead_id=project_data.get("lead_id"),
            created_at=parse_datetime(project_data.get("created_at")),
            updated_at=parse_datetime(project_data.get("updated_at")),
        )
        db.merge(project)
    db.commit()
    print(f"  ✅ Migrated {len(projects_data)} projects")


def migrate_boards(db: Session):
    """Migrate boards and ensure all projects have at least one board"""
    print("Migrating boards...")
    fixture_file = FIXTURES_DIR / "boards.json"
    
    boards_migrated = 0
    if fixture_file.exists():
        with open(fixture_file) as f:
            boards_data = json.load(f)

        for board_data in boards_data:
            # Handle swimlanes as JSON
            swimlanes_json = board_data.get("swimlanes")
            if swimlanes_json and isinstance(swimlanes_json, (list, dict)):
                swimlanes_json = json.dumps(swimlanes_json)

            board = Board(
                id=board_data["id"],
                project_id=board_data["project_id"],
                name=board_data["name"],
                type=board_data.get("type", "scrum"),
                is_default=board_data.get("is_default", False),
                swimlanes_json=swimlanes_json,
                created_at=parse_datetime(board_data.get("created_at")),
                updated_at=parse_datetime(board_data.get("updated_at")),
            )
            db.merge(board)
            boards_migrated += 1
        db.commit()
        print(f"  ✅ Migrated {boards_migrated} boards from fixtures")
    else:
        print(f"  ⚠️  Fixture file not found: {fixture_file}")
    
    # Ensure all projects have at least one board
    print("Ensuring all projects have default boards...")
    all_projects = db.query(Project).all()
    boards_created = 0
    
    for project in all_projects:
        # Check if project already has any boards
        existing_boards = db.query(Board).filter(Board.project_id == project.id).count()
        
        if existing_boards == 0:
            # Create a default board for this project
            default_board = Board(
                name=f"{project.name} Board",
                project_id=project.id,
                type=BoardType.SCRUM,
                description=f"Default board for {project.name}",
                is_default=True
            )
            db.add(default_board)
            boards_created += 1
    
    if boards_created > 0:
        db.commit()
        print(f"  ✅ Created {boards_created} default boards for projects without boards")
    else:
        print(f"  ✅ All projects already have boards")


def migrate_sprints(db: Session):
    """Migrate sprints"""
    print("Migrating sprints...")
    fixture_file = FIXTURES_DIR / "sprints.json"
    
    if not fixture_file.exists():
        print(f"  ⚠️  Fixture file not found: {fixture_file}")
        return
    
    with open(fixture_file) as f:
        sprints_data = json.load(f)

    for sprint_data in sprints_data:
        sprint = Sprint(
            id=sprint_data["id"],
            board_id=sprint_data["board_id"],
            name=sprint_data["name"],
            goal=sprint_data.get("goal"),
            start_date=parse_datetime(sprint_data.get("start_date")),
            end_date=parse_datetime(sprint_data.get("end_date")),
            status=sprint_data.get("status", "planned"),
            completed_at=parse_datetime(sprint_data.get("completed_at")),
            created_at=parse_datetime(sprint_data.get("created_at")),
            updated_at=parse_datetime(sprint_data.get("updated_at")),
        )
        db.merge(sprint)
    db.commit()
    print(f"  ✅ Migrated {len(sprints_data)} sprints")


def migrate_statuses(db: Session):
    """Seed default statuses into the database."""
    print("\n📋 Seeding default statuses...")
    
    # Default statuses mapping: name -> category
    default_statuses = [
        {"name": "To Do", "category": TicketStatus.TODO, "order": 1, "is_default": True},
        {"name": "In Progress", "category": TicketStatus.IN_PROGRESS, "order": 2, "is_default": False},
        {"name": "Testing", "category": TicketStatus.TESTING, "order": 3, "is_default": False},
        {"name": "Bugs", "category": TicketStatus.BUGS, "order": 4, "is_default": False},
        {"name": "Done", "category": TicketStatus.DONE, "order": 5, "is_default": False},
    ]
    
    for status_data in default_statuses:
        # Check if status already exists
        existing = db.query(Status).filter(Status.name == status_data["name"]).first()
        if not existing:
            status = Status(
                name=status_data["name"],
                category=status_data["category"],
                order=status_data["order"],
                is_default=status_data["is_default"],
                color=None
            )
            db.add(status)
            print(f"  ✅ Created status: {status_data['name']} ({status_data['category'].value})")
        else:
            print(f"  ℹ️  Status already exists: {status_data['name']}")
    
    db.commit()
    print("  ✅ Default statuses seeded")


def migrate_tickets(db: Session):
    """Migrate tickets"""
    print("Migrating tickets...")
    fixture_file = FIXTURES_DIR / "tickets.json"
    
    if not fixture_file.exists():
        print(f"  ⚠️  Fixture file not found: {fixture_file}")
        return
    
    with open(fixture_file) as f:
        tickets_data = json.load(f)

    for ticket_data in tickets_data:
        # Note: key is a @property, not a column - it's derived from project.key + sequence_num
        ticket = Ticket(
            id=ticket_data["id"],
            project_id=ticket_data["project_id"],
            board_id=ticket_data.get("board_id"),
            sprint_id=ticket_data.get("sprint_id"),
            sequence_num=ticket_data.get("sequence_num", ticket_data["id"]),
            summary=ticket_data["summary"],
            description=ticket_data.get("description"),
            type=ticket_data.get("type", "task"),
            status=ticket_data.get("status", "backlog"),
            priority=ticket_data.get("priority", "medium"),
            reporter_id=ticket_data.get("reporter_id"),
            assignee_id=ticket_data.get("assignee_id"),
            story_points=ticket_data.get("story_points"),
            rank=ticket_data.get("rank", f"0|{ticket_data['id'] * 1000}"),
            created_at=parse_datetime(ticket_data.get("created_at")),
            updated_at=parse_datetime(ticket_data.get("updated_at")),
        )
        db.merge(ticket)
    db.commit()
    print(f"  ✅ Migrated {len(tickets_data)} tickets")


def main():
    """Main migration function"""
    print("=" * 60)
    print("Mira Backend - Data Migration")
    print("=" * 60)
    
    # Ensure seed database is writable BEFORE creating engine
    from app.seed_manager import get_seed_path
    import os
    import stat
    
    seed_path = get_seed_path()
    if seed_path.exists():
        # Make writable if it's read-only
        file_mode = seed_path.stat().st_mode
        if not (file_mode & stat.S_IWRITE):
            print(f"\n📝 Making seed database writable for migration...")
            os.chmod(seed_path, 0o644)
    
    # Ensure all tables exist
    print("\nEnsuring database tables exist...")
    # Create engine AFTER making file writable
    from sqlalchemy import create_engine
    engine = create_engine(f"sqlite:///{seed_path}")
    Base.metadata.create_all(bind=engine)

    db = Session(bind=engine)
    try:
        # First, migrate schema (ensure tables exist)
        migrate_schema(db)
        
        print("\nStarting data migration...")
        print("-" * 60)
        
        # Migrate in order of dependencies
        migrate_organizations(db)
        migrate_users(db)
        migrate_teams(db)
        migrate_projects(db)
        migrate_boards(db)
        migrate_sprints(db)
        migrate_statuses(db)  # Seed default statuses
        migrate_tickets(db)
        
        print("-" * 60)
        print("\n✅ Migration completed successfully!")
        print("=" * 60)
    except Exception as e:
        print(f"\n❌ Error during migration: {e}")
        import traceback
        traceback.print_exc()
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    main()

