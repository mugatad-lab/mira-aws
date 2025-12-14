import { useEffect, useState, useRef } from "react";
import { useAppState } from "./use-app-state";
import {
  checkProjectAccess,
  AccessCheckResult,
} from "@/lib/utils/access-control";
import { Project, User, UserRole } from "./types";

interface UseAccessControlProps {
  projectId: string;
  redirectOnNoAccess?: boolean;
}

interface AccessControlState {
  isLoading: boolean;
  hasAccess: boolean;
  userRole?: UserRole;
  reason?: string;
  project?: Project;
  needsAutoAssignment?: boolean;
}

export function useAccessControl({
  projectId,
  redirectOnNoAccess = false,
}: UseAccessControlProps) {
  const { state, dispatch } = useAppState();
  const [accessState, setAccessState] = useState<AccessControlState>({
    isLoading: true,
    hasAccess: false,
  });

  // Get current user - in a real app, this would come from authentication
  // For now, we'll use the first user from the state as the current user
  const currentUser = state.jiraState.users[0] || null;
  const project = state.jiraState.projects.find((p) => p.id === projectId);

  useEffect(() => {
    if (!currentUser) {
      setAccessState({
        isLoading: false,
        hasAccess: false,
        reason: "User not authenticated",
      });
      return;
    }

    // If project is not in local state yet, keep loading
    // This handles the case when navigating to a newly created project
    if (!project) {
      setAccessState({
        isLoading: true,
        hasAccess: false,
      });
      return;
    }

    // Check access control
    const accessResult = checkProjectAccess(
      project,
      currentUser,
      currentUser.id
    );

    // Update the access state
    setAccessState({
      isLoading: false,
      hasAccess: accessResult.hasAccess,
      userRole: accessResult.userRole,
      reason: accessResult.reason,
      project,
      needsAutoAssignment: accessResult.needsAutoAssignment,
    });

    // Store access result in global state for caching
    dispatch({
      type: "SET_ACCESS_CHECK_RESULT",
      payload: {
        projectId,
        result: accessResult,
      },
    });

    // Handle auto-assignment for open projects
    if (
      accessResult.hasAccess &&
      accessResult.needsAutoAssignment &&
      accessResult.userRole
    ) {
      dispatch({
        type: "AUTO_ASSIGN_USER_TO_PROJECT",
        payload: {
          projectId,
          user: currentUser,
          role: accessResult.userRole,
        },
      });

      // Update UI state with user's role
      dispatch({
        type: "SET_USER_ROLE_FOR_PROJECT",
        payload: {
          projectId,
          role: accessResult.userRole,
        },
      });
    }
  }, [
    projectId,
    project,
    currentUser,
    // Listen for changes that could affect access
    project?.access, // Project access level changes
    project?.members?.length, // Member list changes
    project?.members?.find((m) => m.id === currentUser?.id)?.role, // Current user's role changes
  ]);

  // Handle access denied scenarios
  useEffect(() => {
    if (
      !accessState.isLoading &&
      !accessState.hasAccess &&
      redirectOnNoAccess
    ) {
      // In a real application, you might redirect to a login page or show an error page
      console.warn("Access denied to project:", projectId, accessState.reason);
    }
  }, [
    accessState.isLoading,
    accessState.hasAccess,
    redirectOnNoAccess,
    projectId,
    accessState.reason,
  ]);

  // Track previous access state to detect when access is revoked
  const previousAccessRef = useRef<boolean | null>(null);

  // Handle real-time access revocation (when user was previously allowed but now isn't)
  useEffect(() => {
    // Skip on initial load
    if (accessState.isLoading || previousAccessRef.current === null) {
      previousAccessRef.current = accessState.hasAccess;
      return;
    }

    // If user previously had access but now doesn't, show notification
    if (previousAccessRef.current === true && !accessState.hasAccess) {
      dispatch({
        type: "ADD_TOAST",
        payload: {
          id: `access-revoked-${Date.now()}`,
          title: "Access Revoked",
          description:
            "Your access to this project has been changed. You will be redirected to the dashboard.",
          variant: "destructive",
          open: true,
        },
      });

      // Redirect after a short delay to allow user to read the message
      setTimeout(() => {
        if (typeof window !== "undefined") {
          window.location.href = "/";
        }
      }, 3000);
    }

    // Update the previous access state
    previousAccessRef.current = accessState.hasAccess;
  }, [accessState.hasAccess, accessState.isLoading, dispatch]);

  return {
    isLoading: accessState.isLoading,
    hasAccess: accessState.hasAccess,
    userRole: accessState.userRole,
    reason: accessState.reason,
    project: accessState.project,
    currentUser,

    // Helper functions
    canPerformAction: (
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
    ) => {
      if (!accessState.userRole) return false;

      const { canUserPerformAction } = require("@/lib/utils/access-control");
      return canUserPerformAction(accessState.userRole, action);
    },

    // Action helpers
    updateUserRole: (userId: string, newRole: UserRole) => {
      if (!accessState.project) return;

      dispatch({
        type: "UPDATE_USER_ROLE_IN_PROJECT",
        payload: {
          projectId,
          userId,
          newRole,
        },
      });
    },

    updateProjectAccess: (accessLevel: "private" | "limited" | "open") => {
      dispatch({
        type: "UPDATE_PROJECT_ACCESS_LEVEL",
        payload: {
          projectId,
          accessLevel,
        },
      });
    },

    addUserToProject: (user: User, role: UserRole = UserRole.Viewer) => {
      dispatch({
        type: "ADD_MEMBER_TO_PROJECT",
        payload: {
          projectId,
          member: { ...user, role },
        },
      });
    },

    removeUserFromProject: (userId: string) => {
      dispatch({
        type: "REMOVE_MEMBER_FROM_PROJECT",
        payload: {
          projectId,
          memberId: userId,
        },
      });
    },
  };
}

// Hook for checking if current user can access multiple projects
export function useMultiProjectAccess(projectIds: string[]) {
  const { state } = useAppState();
  const currentUser = state.jiraState.users[0] || null;

  return projectIds.map((projectId) => {
    const project = state.jiraState.projects.find((p) => p.id === projectId);
    if (!project || !currentUser) {
      return {
        projectId,
        hasAccess: false,
        reason: !project ? "Project not found" : "User not authenticated",
      };
    }

    const accessResult = checkProjectAccess(
      project,
      currentUser,
      currentUser.id
    );
    return {
      projectId,
      hasAccess: accessResult.hasAccess,
      userRole: accessResult.userRole,
      reason: accessResult.reason,
      project,
    };
  });
}
