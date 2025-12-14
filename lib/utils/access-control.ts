import { Project, User, UserRole } from "@/hooks/types";

export interface AccessCheckResult {
  hasAccess: boolean;
  userRole?: UserRole;
  reason?: string;
  needsAutoAssignment?: boolean;
}

/**
 * Check if a user can access a project based on the project's access level and user's role
 */
export function checkProjectAccess(
  project: Project,
  user: User | null,
  currentUserId?: string
): AccessCheckResult {
  if (!user) {
    return {
      hasAccess: false,
      reason: "User not authenticated",
    };
  }

  // Check if user is already a member of the project (compare as strings for consistency)
  const existingMember = project.members?.find(
    (member) => String(member.id) === String(user.id)
  );

  // Check if user is the project lead (also grant admin access)
  const isProjectLead =
    project.lead && String(project.lead.id) === String(user.id);

  // If user is the project lead, treat them as admin
  if (isProjectLead) {
    return {
      hasAccess: true,
      userRole: UserRole.Admin,
    };
  }

  switch (project.access) {
    case "private":
      // Only project admins can access private projects
      if (existingMember?.role === UserRole.Admin) {
        return {
          hasAccess: true,
          userRole: UserRole.Admin,
        };
      }
      return {
        hasAccess: false,
        reason: "This is a private project. Only administrators can access it.",
      };

    case "limited":
      // Only users explicitly added to the project can access
      if (existingMember) {
        return {
          hasAccess: true,
          userRole: existingMember.role,
        };
      }
      return {
        hasAccess: false,
        reason:
          "This project is limited to members only. You need to be invited to access it.",
      };

    case "open":
    default:
      // Any registered user can access open projects
      if (existingMember) {
        return {
          hasAccess: true,
          userRole: existingMember.role,
        };
      }
      // User isn't a member yet, but can access with Viewer role
      return {
        hasAccess: true,
        userRole: UserRole.Viewer,
        needsAutoAssignment: true,
      };
  }
}

/**
 * Check if a user can perform a specific action based on their role
 */
export function canUserPerformAction(
  userRole: UserRole,
  action:
    | "view"
    | "create"
    | "edit"
    | "delete"
    | "manage_members"
    | "change_settings"
    | "invite_users"
    | "drag_drop"
    | "move_tickets"
): boolean {
  switch (userRole) {
    case UserRole.Admin:
      return true; // Admins can do everything

    case UserRole.Member:
      switch (action) {
        case "view":
        case "create":
        case "edit":
        case "drag_drop":
        case "move_tickets":
          return true;
        case "delete":
        case "manage_members":
        case "change_settings":
        case "invite_users":
          return false;
        default:
          return false;
      }

    case UserRole.Viewer:
      switch (action) {
        case "view":
          return true;
        case "create":
        case "edit":
        case "delete":
        case "manage_members":
        case "change_settings":
        case "invite_users":
        case "drag_drop":
        case "move_tickets":
          return false;
        default:
          return false;
      }

    default:
      return false;
  }
}

/**
 * Get role display information
 */
export function getRoleDisplayInfo(role: UserRole) {
  switch (role) {
    case UserRole.Admin:
      return {
        label: "Administrator",
        description: "Full control over the project",
        color: "red",
      };
    case UserRole.Member:
      return {
        label: "Member",
        description: "Can create, edit, and comment on issues",
        color: "blue",
      };
    case UserRole.Viewer:
      return {
        label: "Viewer",
        description: "Read-only access to the project",
        color: "gray",
      };
    default:
      return {
        label: "Unknown",
        description: "Unknown role",
        color: "gray",
      };
  }
}

/**
 * Create a new user entry for auto-assignment to a project
 */
export function createAutoAssignedUser(
  user: User,
  role: UserRole = UserRole.Viewer
): User {
  return {
    ...user,
    role,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Get access level display information
 */
export function getAccessLevelInfo(access: "private" | "limited" | "open") {
  switch (access) {
    case "private":
      return {
        label: "Private",
        description: "Only administrators can access this project",
        icon: "Lock",
      };
    case "limited":
      return {
        label: "Limited",
        description: "Only invited members can access this project",
        icon: "Users",
      };
    case "open":
      return {
        label: "Open",
        description: "Anyone with the link can view this project",
        icon: "Unlock",
      };
    default:
      return {
        label: "Open",
        description: "Anyone with the link can view this project",
        icon: "Unlock",
      };
  }
}

/**
 * Get the current user's role in a project
 */
export function getUserRoleInProject(
  project: Project,
  userId: string
): UserRole | null {
  const member = project.members?.find((member) => +member.id === +userId);
  return member?.role || null;
}

/**
 * Check if user can access project settings
 */
export function canUserAccessProjectSettings(userRole: UserRole): boolean {
  return canUserPerformAction(userRole, "change_settings");
}

/**
 * Check if user can manage project members (add/remove people)
 */
export function canUserManageProjectMembers(userRole: UserRole): boolean {
  return canUserPerformAction(userRole, "manage_members");
}

/**
 * Check if user can delete projects
 */
export function canUserDeleteProject(userRole: UserRole): boolean {
  return canUserPerformAction(userRole, "delete");
}

/**
 * Check if user can edit tickets
 */
export function canUserEditTickets(userRole: UserRole): boolean {
  return canUserPerformAction(userRole, "edit");
}

/**
 * Check if user can create tickets
 */
export function canUserCreateTickets(userRole: UserRole): boolean {
  return canUserPerformAction(userRole, "create");
}

/**
 * Check if user can drag and drop tickets
 */
export function canUserDragDropTickets(userRole: UserRole): boolean {
  return canUserPerformAction(userRole, "drag_drop");
}

/**
 * Check if user can move tickets between columns
 */
export function canUserMoveTickets(userRole: UserRole): boolean {
  return canUserPerformAction(userRole, "move_tickets");
}
