"""Enums for Mira application models."""

import enum


class TicketStatus(str, enum.Enum):
    """Ticket status values."""
    BACKLOG = "backlog"
    SELECTED = "selected"
    IN_PROGRESS = "in-progress"
    IN_REVIEW = "in-review"
    DONE = "done"
    BLOCKED = "blocked"
    TODO = "todo"
    TESTING = "testing"
    BUGS = "bugs"


class TicketType(str, enum.Enum):
    """Ticket type values."""
    STORY = "story"
    BUG = "bug"
    TASK = "task"
    EPIC = "epic"
    SUBTASK = "subtask"


class Priority(str, enum.Enum):
    """Priority values."""
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class BoardType(str, enum.Enum):
    """Board type values."""
    KANBAN = "kanban"
    SCRUM = "scrum"


class SprintStatus(str, enum.Enum):
    """Sprint status values."""
    PLANNED = "planned"
    ACTIVE = "active"
    COMPLETED = "completed"
    CLOSED = "closed"


class UserRole(str, enum.Enum):
    """User role values."""
    ADMIN = "admin"
    MEMBER = "member"
    VIEWER = "viewer"


class ProjectStatus(str, enum.Enum):
    """Project status values."""
    ACTIVE = "active"
    ARCHIVED = "archived"


class ProjectAccess(str, enum.Enum):
    """Project access level values."""
    PRIVATE = "private"
    LIMITED = "limited"
    OPEN = "open"


class TeamMemberRole(str, enum.Enum):
    """Team member role values."""
    OWNER = "owner"
    MEMBER = "member"

