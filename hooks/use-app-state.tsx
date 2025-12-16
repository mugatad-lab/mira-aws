"use client";

import type React from "react";
import {
  createContext,
  useReducer,
  useContext,
  type ReactNode,
  useEffect,
  useRef,
  useCallback,
} from "react";
import {
  type Ticket,
  type Comment,
  type Project,
  type Board,
  type Sprint,
  type Backlog,
  type Label,
  type Status,
  type Team,
  type Attachment,
  type HistoryItem,
  type WorkLogItem,
  HistoryAction,
  type AppState,
  type AppAction,
  type BoardColumn,
  SprintStatus,
  StatusCategory,
  UserRole,
  type Epic,
  type TicketPriority,
  TicketType,
  PageStatus,
} from "./types";
import { initialJiraState } from "./ini-jira-state";
import { initialUIState } from "./ini-ui-state";

import { appReducer, useAppReducer } from "./appReducer";
import {
  AutoSyncMiddleware,
  getOrCreateRunId,
} from "@/lib/auto-sync-middleware";
import { useGetTicketsQuery } from "@/hooks/apis/tickets/queries";
import { useGetUsersQuery } from "@/hooks/apis/users/queries";
import { useGetTeamsQuery } from "@/hooks/apis/teams/queries";
import { useGetProjectsQuery } from "@/hooks/apis/projects/queries";
import { useGetBoardsQuery } from "./apis/boards/queries";
import { useGetStatusesQuery } from "./apis/statuses/queries";
import { useGetEpicsQuery } from "@/hooks/apis/epics/queries";
import { useGetSprintsQuery } from "./apis/sprints/queries";
import { useGetCommentsQuery } from "@/hooks/apis/comments/queries";

// Initial states are imported from separate files

// Initial App State
export const initialState: AppState = {
  uiState: initialUIState,
  jiraState: initialJiraState,
};

// Save object to localStorage with undefined preserved
export function saveAppState(state: AppState): void {
  const str = JSON.stringify(state);
  localStorage.setItem(STORAGE_KEY, str);
}

// Load object from localStorage and merge with current initialState to ensure schema compatibility
export function loadAppState(): AppState | null {
  const str = localStorage.getItem(STORAGE_KEY);
  if (str === null) return null;

  try {
    const parsed = JSON.parse(str) as Partial<AppState>;

    // Deep merge helper to merge nested objects one level deep (sufficient for our state shape)
    const merge = <T extends Record<string, any>>(
      base: T,
      override: Partial<T> | undefined
    ): T => {
      if (!override) return base;
      const result = { ...base } as Record<string, any>;
      for (const key of Object.keys(base)) {
        // If the property itself is an object, merge shallowly to preserve nested defaults
        if (
          typeof base[key] === "object" &&
          base[key] !== null &&
          !Array.isArray(base[key])
        ) {
          result[key] = {
            ...(base[key] as object),
            ...(override[key] as object),
          };
        } else if (override[key] !== undefined) {
          result[key] = override[key];
        }
      }
      // Include any new keys present only in override
      for (const key of Object.keys(override)) {
        if (!(key in result)) result[key] = override[key];
      }
      return result as T;
    };

    return {
      uiState: merge(initialState.uiState, parsed.uiState),
      jiraState: merge(initialState.jiraState, parsed.jiraState),
    };
  } catch (error) {
    console.warn("Failed to load app state from localStorage:", error);
    return null;
  }
}

// Storage key for localStorage
const STORAGE_KEY = "appState";

// Persistent reducer wrapper that saves to localStorage
// Persistent reducer wrapper removed in favor of useEffect in provider
// because we are now using a custom hook useAppReducer which manages the reducer internally

// Context
const AppStateContext = createContext<{
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
} | null>(null);

// Provider
export const AppStateProvider = ({ children }: { children: ReactNode }) => {
  const savedState = loadAppState();
  const { state, dispatch } = useAppReducer(savedState || initialState);

  // API Hooks Hijack
  const {
    data: apiTickets = { tickets: [], total: 0 },
    isLoading: isTicketsLoading,
    error: ticketsError,
  } = useGetTicketsQuery();
  const {
    data: apiUsers = { users: [], total: 0 },
    isLoading: isUsersLoading,
    error: usersError,
  } = useGetUsersQuery();
  const {
    data: apiTeams = { teams: [], total: 0 },
    isLoading: isTeamsLoading,
    error: teamsError,
  } = useGetTeamsQuery();
  const {
    data: apiProjects = { projects: [], total: 0 },
    isLoading: isProjectsLoading,
    error: projectsError,
  } = useGetProjectsQuery();
  const {
    data: apiBoards = { boards: [], total: 0 },
    isLoading: isBoardsLoading,
    error: boardsError,
  } = useGetBoardsQuery();
  const {
    data: apiStatuses = { statuses: [], total: 0 },
    isLoading: isStatusesLoading,
    error: statusesError,
  } = useGetStatusesQuery();
  const { data: apiEpics = { epics: [], total: 0 } } = useGetEpicsQuery();
  const {
    data: apiSprints = { sprints: [], total: 0 },
    isLoading: isSprintsLoading,
    error: sprintsError,
  } = useGetSprintsQuery();

  const selectedTicketId = state.uiState.selectedTicket?.id;
  const { data: apiComments = { comments: [], total: 0 } } = useGetCommentsQuery(selectedTicketId ?? "");

  // Derived state merging API data
  const derivedState: AppState = {
    ...state,
    uiState: {
      ...state.uiState,
      loading: {
        ...state.uiState.loading,
        tickets: isTicketsLoading,
        projects: isProjectsLoading,
        sprints: isSprintsLoading,
        global:
          isTicketsLoading ||
          isUsersLoading ||
          isTeamsLoading ||
          isProjectsLoading ||
          isBoardsLoading ||
          isStatusesLoading ||
          isSprintsLoading,
      },
      errors: {
        ...state.uiState.errors,
        tickets: ticketsError ? (ticketsError as Error).message : null,
        projects: projectsError ? (projectsError as Error).message : null,
        sprints: sprintsError ? (sprintsError as Error).message : null,
        global:
          (ticketsError as Error)?.message ||
          (usersError as Error)?.message ||
          (teamsError as Error)?.message ||
          (projectsError as Error)?.message ||
          (boardsError as Error)?.message ||
          (statusesError as Error)?.message ||
          (sprintsError as Error)?.message ||
          (boardsError as Error)?.message || // Added duplicate check if needed, but keeping safe
          null,
      },
    },
    jiraState: {
      ...state.jiraState,
      // If API returns data, use it. Otherwise fallback to local state (which might be initial or saved)
      tickets: apiTickets?.tickets ?? [],
      users: apiUsers?.users ?? [],
      teams: apiTeams?.teams ?? [],
      projects: apiProjects?.projects ?? [],
      boards: apiBoards?.boards ?? [],
      statuses: apiStatuses?.statuses ?? state.jiraState.statuses ?? [],
      // Prefer API sprints, but if they haven't populated yet (immediately after a create),
      // fall back to local state so the new sprint appears instantly
      sprints: apiSprints.sprints,
      currentUser: apiUsers.users[0] || {
        id: "1234",
        name: "Dummy User",
        email: "dummy@dummy.com",
        avatar: "",
        role: "Admin",
      },
      epics: apiEpics?.epics ?? [],
      comments: apiComments?.comments ?? [],
    },
  };

  // Persistence effect - save derivedState (includes API data) to localStorage
  useEffect(() => {
    try {
      saveAppState(derivedState);
    } catch (error) {
      console.warn("Failed to save state to localStorage:", error);
    }
  }, [derivedState]);

  // Auto-sync middleware setup
  // const autoSyncRef = useRef<AutoSyncMiddleware | null>(null);
  const stateRef = useRef(derivedState);

  // Update state ref whenever derived state changes
  useEffect(() => {
    stateRef.current = derivedState;
  }, [derivedState]);

  // Create wrapped dispatch function that properly handles state updates
  // const dispatch = useCallback(
  //   (action: AppAction) => {
  //     // Execute the original dispatch first
  //     originalDispatch(action);

  //     // If we have auto-sync enabled, schedule sync after state update
  //     if (autoSyncRef.current) {
  //       // Use setTimeout to ensure the state has been updated by the reducer
  //       // Note: This might still capture the 'old' derived state if the API update hasn't propagated?
  //       // Actually, dispatch updates 'state', which triggers re-render, calculating new 'derivedState'.
  //       // But inside this callback, stateRef.current might be stale if we don't wait?
  //       // The original code used setTimeout 0.
  //       setTimeout(() => {
  //         if (autoSyncRef.current) {
  //           autoSyncRef.current.scheduleSync(stateRef.current);
  //         }
  //       }, 0);
  //     }
  //   },
  //   [originalDispatch]
  // );

  // // Initialize auto-sync middleware
  // useEffect(() => {
  //   // const existingState = loadAppState();
  //   // if (!existingState) {
  //   //   saveAppState(initialState);
  //   // }

  //   const runId = getOrCreateRunId();
  //   if (runId) {
  //     console.log("Initializing auto-sync middleware for run:", runId);

  //     const autoSync = new AutoSyncMiddleware({
  //       runId,
  //       syncDebounceMs: 1000,
  //       enableLogging: true,
  //     });

  //     autoSyncRef.current = autoSync;

  //     // Initial sync with current state (not initial state)
  //     setTimeout(() => {
  //       if (autoSync) {
  //         autoSync.initialSync(stateRef.current);
  //       }
  //     }, 1000);
  //   } else {
  //     console.log("No run ID found, auto-sync disabled");
  //   }
  // }, []);

  return (
    <AppStateContext.Provider
      value={{
        state: derivedState,
        dispatch,
      }}
    >
      {children}
    </AppStateContext.Provider>
  );
};

// Hook
export const useAppState = () => {
  const context = useContext(AppStateContext);
  if (!context)
    throw new Error("useAppState must be used within AppStateProvider");
  return context;
};

// Export reducer and storage utilities
export { appReducer };

// Export storage key for external access
export { STORAGE_KEY };
