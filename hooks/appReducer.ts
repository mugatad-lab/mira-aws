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
  TicketPriority,
  TicketType,
  PageStatus,
  type Vote,
  DEFAULT_BOARD_COLUMN_COLORS,
} from "./types";
import { initialJiraState } from "./ini-jira-state";
import { initialUIState } from "./ini-ui-state";
import * as React from "react";
import {
  useAssignTicketToEpicMutation,
  useCreateTicketMutation,
} from "./apis/tickets/mutations";
import {
  useAddMemberToTeamMutation,
  useCreateTeamMutation,
  useDeleteTeamMutation,
} from "./apis/teams/mutations";
import {
  useCreateUserMutation,
  useUpdateUserMutation,
  useDeleteUserMutation,
} from "./apis/users/mutations";
import {
  useCreateProjectMutation,
  useAddMemberToProjectMutation,
  useRemoveMemberFromProjectMutation,
  useUpdateProjectMutation,
  useDeleteProjectMutation,
  useUpdateProjectMemberRoleMutation,
} from "./apis/projects/mutations";
import {
  useCreateBoardMutation,
  useCreateBoardColumnMutation,
  useCreateBoardColumnsBatchMutation,
  useUpdateBoardMutation,
  useDeleteBoardMutation,
  useUpdateBoardColumnMutation,
  useDeleteBoardColumnMutation,
} from "./apis/boards/mutations";

import {
  useCreateSprintMutation,
  useUpdateSprintMutation,
  useDeleteSprintMutation,
  useStartSprintMutation,
  useCompleteSprintMutation,
} from "./apis/sprints/mutations";

// import { useCreateProjectMutation } from "./apis/projects/mutations";
import {
  useCreateEpicMutation,
  useUpdateEpicMutation,
  useDeleteEpicMutation,
} from "@/hooks/apis/epics/mutations";
import { deleteTeam } from "./apis/teams/team";
import { addMemberToProject } from "./apis/projects/project";
import { getQueryClient } from "@/lib/query-client";
import { projectKeys } from "./apis/projects/keys";
// import { createTicket } from "./apis/tickets/ticket";

// Initial states are imported from separate files

// Initial App State
export const initialState: AppState = {
  uiState: initialUIState,
  jiraState: initialJiraState,
};

// Helper function to update ticket and its attachments
function updateTicketWithAttachments(
  ticket: Ticket,
  updates: Partial<Ticket>
): Ticket {
  const updatedTicket = {
    ...ticket,
    ...updates,
    updatedAt: new Date().toISOString(),
  };

  // Use the new attachments if provided, otherwise use existing ones
  const attachmentsToUse =
    updates.attachments !== undefined
      ? updates.attachments
      : ticket.attachments;

  // Update all attachments that reference this ticket to have the latest ticket data
  const updatedAttachments = (attachmentsToUse || []).map((attachment) => ({
    ...attachment,
    ticket: {
      ...updatedTicket,
      attachments: [], // Avoid circular reference
    },
    updatedAt: new Date().toISOString(),
  }));

  return {
    ...updatedTicket,
    attachments: updatedAttachments,
  };
}

// Unified App Reducer
const reducer = (state: AppState, action: AppAction): AppState => {
  switch (action.type) {
    // UI Actions - Sidebar
    case "TOGGLE_SIDEBAR":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          sidebarCollapsed: !state.uiState.sidebarCollapsed,
        },
      };
    case "SET_SIDEBAR_COLLAPSED":
      return {
        ...state,
        uiState: { ...state.uiState, sidebarCollapsed: action.payload },
      };

    // UI Actions - Modals
    case "SET_MODAL_OPEN": {
      const { modal, isOpen } = action.payload;
      return {
        ...state,
        uiState: {
          ...state.uiState,
          modals: { ...state.uiState.modals, [modal]: isOpen },
        },
      };
    }
    case "SET_CREATE_TICKET_INITIAL_DUE_DATE": {
      return {
        ...state,
        uiState: {
          ...state.uiState,
          createTicketInitialDueDate: action.payload,
        },
      };
    }
    case "CLOSE_ALL_MODALS":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          modals: {
            createTicket: false,
            editTicket: false,
            createSprint: false,
            createProject: false,
            deleteProject: false,
            settings: false,
            addPeople: false,
            createTeam: false,
            deleteTeam: false,
            createForm: false,
            editForm: false,
            deleteForm: false,
            deactivateForm: false,
            cloneTicket: false,
            deleteTicket: false,
            archiveTicket: false,
            startSprint: false,
            completeSprint: false,
            editSprint: false,
            deleteSprint: false,
            timeTracking: false,
            createPage: false,
            linkPage: false,
            viewPage: false,
          },
        },
      };

    // UI Actions - Current selections
    case "SET_CURRENT_PROJECT":
      return {
        ...state,
        uiState: { ...state.uiState, currentProject: action.payload },
      };
    case "SET_ADD_PEOPLE_PROJECT":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          selectedProjectForAddPeople: action.payload,
        },
      };
    case "SET_CURRENT_BOARD":
      return {
        ...state,
        uiState: { ...state.uiState, currentBoard: action.payload },
      };
    case "SET_SELECTED_TICKET":
      return {
        ...state,
        uiState: { ...state.uiState, selectedTicket: action.payload },
      };

    // UI Actions - Filters
    case "SET_SELECTED_STATUSES":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          filters: {
            ...state.uiState.filters,
            selectedStatuses: action.payload,
          },
        },
      };
    case "SET_SELECTED_PRIORITIES":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          filters: {
            ...state.uiState.filters,
            selectedPriorities: action.payload,
          },
        },
      };
    case "SET_SELECTED_TYPES":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          filters: { ...state.uiState.filters, selectedTypes: action.payload },
        },
      };
    case "SET_SELECTED_ASSIGNEES":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          filters: {
            ...state.uiState.filters,
            selectedAssignees: action.payload,
          },
        },
      };
    case "SET_SELECTED_EPICS":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          filters: {
            ...state.uiState.filters,
            selectedEpics: action.payload,
          },
        },
      };
    case "CLEAR_ALL_FILTERS":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          filters: {
            selectedStatuses: [],
            selectedPriorities: [],
            selectedTypes: [],
            selectedAssignees: [],
            selectedProjects: [],
            selectedLabels: [],
            selectedEpics: [],
          },
        },
      };

    // UI Actions - Calendar Filters
    case "SET_CALENDAR_ASSIGNEE":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          calendarFilters: {
            ...state.uiState.calendarFilters,
            selectedAssignee: action.payload,
          },
        },
      };
    // Backlog UI toggles
    case "SET_EPIC_PANEL_VISIBLE":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          epicPanelVisible: action.payload,
        },
      };
    case "SET_CALENDAR_TYPE":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          calendarFilters: {
            ...state.uiState.calendarFilters,
            selectedType: action.payload,
          },
        },
      };
    case "SET_CALENDAR_STATUS":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          calendarFilters: {
            ...state.uiState.calendarFilters,
            selectedStatus: action.payload,
          },
        },
      };
    case "SET_CALENDAR_SEARCH":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          calendarFilters: {
            ...state.uiState.calendarFilters,
            searchTerm: action.payload,
          },
        },
      };
    case "CLEAR_CALENDAR_FILTERS":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          calendarFilters: {
            selectedAssignee: "all",
            selectedType: "all",
            selectedStatus: "all",
            searchTerm: "",
          },
        },
      };

    // Backlog UI toggles
    case "SET_EPIC_PANEL_VISIBLE":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          epicPanelVisible: action.payload,
        },
      };

    // UI Actions - Preferences
    case "SET_THEME":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          preferences: { ...state.uiState.preferences, theme: action.payload },
        },
      };
    case "SET_COMPACT_MODE":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          preferences: {
            ...state.uiState.preferences,
            compactMode: action.payload,
          },
        },
      };
    case "SET_SHOW_SUBTASKS":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          preferences: {
            ...state.uiState.preferences,
            showSubtasks: action.payload,
          },
        },
      };
    case "SET_DEFAULT_VIEW":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          preferences: {
            ...state.uiState.preferences,
            defaultView: action.payload,
          },
        },
      };
    case "SET_SHOW_ASSIGNEE":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          preferences: {
            ...state.uiState.preferences,
            showAssignee: action.payload,
          },
        },
      };
    case "SET_SHOW_PRIORITY":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          preferences: {
            ...state.uiState.preferences,
            showPriority: action.payload,
          },
        },
      };
    case "SET_SHOW_STORY_POINTS":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          preferences: {
            ...state.uiState.preferences,
            showStoryPoints: action.payload,
          },
        },
      };
    case "SET_SHOW_DUE_DATE":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          preferences: {
            ...state.uiState.preferences,
            showDueDate: action.payload,
          },
        },
      };
    case "SET_SHOW_LABELS":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          preferences: {
            ...state.uiState.preferences,
            showLabels: action.payload,
          },
        },
      };
    case "SET_SHOW_REPORTER":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          preferences: {
            ...state.uiState.preferences,
            showReporter: action.payload,
          },
        },
      };
    case "SET_SHOW_TIME_TRACKING":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          preferences: {
            ...state.uiState.preferences,
            showTimeTracking: action.payload,
          },
        },
      };

    // UI Actions - Search
    case "SET_SEARCH_QUERY":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          search: { ...state.uiState.search, searchQuery: action.payload },
        },
      };
    case "SET_SEARCH_DROPDOWN_OPEN":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          search: {
            ...state.uiState.search,
            searchDropdownOpen: action.payload,
          },
        },
      };

    // UI Actions - Search Filters (separate from board filters)
    case "SET_SEARCH_SELECTED_STATUSES":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          search: {
            ...state.uiState.search,
            filters: {
              ...state.uiState.search.filters,
              selectedStatuses: action.payload,
            },
          },
        },
      };
    case "SET_SEARCH_SELECTED_ASSIGNEES":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          search: {
            ...state.uiState.search,
            filters: {
              ...state.uiState.search.filters,
              selectedAssignees: action.payload,
            },
          },
        },
      };
    case "SET_SEARCH_SELECTED_PROJECTS":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          search: {
            ...state.uiState.search,
            filters: {
              ...state.uiState.search.filters,
              selectedProjects: action.payload,
            },
          },
        },
      };
    case "SET_SEARCH_SELECTED_LABELS":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          search: {
            ...state.uiState.search,
            filters: {
              ...state.uiState.search.filters,
              selectedLabels: action.payload,
            },
          },
        },
      };
    case "CLEAR_SEARCH_FILTERS":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          search: {
            ...state.uiState.search,
            filters: {
              selectedStatuses: [],
              selectedAssignees: [],
              selectedProjects: [],
              selectedLabels: [],
            },
          },
        },
      };
    case "ADD_TO_RECENTLY_VIEWED": {
      const newItem = action.payload;
      const currentItems = state.uiState.search.recentlyViewed;

      // Remove the item if it already exists to avoid duplicates
      const filteredItems = currentItems.filter(
        (item) => !(item.type === newItem.type && item.id === newItem.id)
      );

      // Add the new item at the beginning and limit to 5 items
      const updatedItems = [newItem, ...filteredItems].slice(0, 5);

      return {
        ...state,
        uiState: {
          ...state.uiState,
          search: {
            ...state.uiState.search,
            recentlyViewed: updatedItems,
          },
        },
      };
    }
    case "CLEAR_RECENTLY_VIEWED":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          search: {
            ...state.uiState.search,
            recentlyViewed: [],
          },
        },
      };
    case "ADD_TO_RECENT_PROJECTS": {
      const newProject = action.payload;
      const currentProjects = state.uiState.search.recentProjects;

      // Remove the project if it already exists to avoid duplicates
      const filteredProjects = currentProjects.filter(
        (project) => project.id !== newProject.id
      );

      // Add the new project at the beginning and limit to 5 items
      const updatedProjects = [newProject, ...filteredProjects].slice(0, 5);

      return {
        ...state,
        uiState: {
          ...state.uiState,
          search: {
            ...state.uiState.search,
            recentProjects: updatedProjects,
          },
        },
      };
    }
    case "CLEAR_RECENT_PROJECTS":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          search: {
            ...state.uiState.search,
            recentProjects: [],
          },
        },
      };

    // UI Actions - Loading
    case "SET_GLOBAL_LOADING":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          loading: { ...state.uiState.loading, global: action.payload },
        },
      };
    case "SET_TICKETS_LOADING":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          loading: { ...state.uiState.loading, tickets: action.payload },
        },
      };
    case "SET_PROJECTS_LOADING":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          loading: { ...state.uiState.loading, projects: action.payload },
        },
      };
    case "SET_SPRINTS_LOADING":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          loading: { ...state.uiState.loading, sprints: action.payload },
        },
      };

    // UI Actions - Errors
    case "SET_GLOBAL_ERROR":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          errors: { ...state.uiState.errors, global: action.payload },
        },
      };
    case "SET_TICKETS_ERROR":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          errors: { ...state.uiState.errors, tickets: action.payload },
        },
      };
    case "SET_PROJECTS_ERROR":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          errors: { ...state.uiState.errors, projects: action.payload },
        },
      };
    case "SET_SPRINTS_ERROR":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          errors: { ...state.uiState.errors, sprints: action.payload },
        },
      };
    case "CLEAR_ALL_ERRORS":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          errors: {
            global: null,
            tickets: null,
            projects: null,
            sprints: null,
          },
        },
      };

    // UI Actions - Toasts
    case "ADD_TOAST": {
      const newToast = {
        ...action.payload,
        id: action.payload.id || Date.now().toString(),
      };

      return {
        ...state,
        uiState: {
          ...state.uiState,
          toasts: [newToast, ...state.uiState.toasts].slice(0, 1), // TOAST_LIMIT = 1
        },
      };
    }
    case "UPDATE_TOAST":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          toasts: state.uiState.toasts.map((t) =>
            t.id === action.payload.id ? { ...t, ...action.payload } : t
          ),
        },
      };
    case "DISMISS_TOAST": {
      const { payload: toastId } = action;
      return {
        ...state,
        uiState: {
          ...state.uiState,
          toasts: state.uiState.toasts.map((t) =>
            t.id === toastId || toastId === undefined
              ? { ...t, open: false }
              : t
          ),
        },
      };
    }
    case "REMOVE_TOAST":
      if (action.payload === undefined) {
        return {
          ...state,
          uiState: {
            ...state.uiState,
            toasts: [],
          },
        };
      }
      return {
        ...state,
        uiState: {
          ...state.uiState,
          toasts: state.uiState.toasts.filter((t) => t.id !== action.payload),
        },
      };

    // UI Actions - Navigation Tabs
    case "ADD_NAV_TAB": {
      const { projectId, label } = action.payload;
      const existing = state.uiState.customNavTabs || {};
      const projectTabs = new Set(existing[projectId] || []);
      projectTabs.add(label);
      return {
        ...state,
        uiState: {
          ...state.uiState,
          customNavTabs: { ...existing, [projectId]: Array.from(projectTabs) },
        },
      };
    }
    case "REMOVE_NAV_TAB": {
      const { projectId, label } = action.payload;
      const existing = state.uiState.customNavTabs || {};
      const remaining = (existing[projectId] || []).filter((l) => l !== label);
      return {
        ...state,
        uiState: {
          ...state.uiState,
          customNavTabs: { ...existing, [projectId]: remaining },
        },
      };
    }

    // Jira Actions - Tickets
    case "SET_TICKETS":
      return {
        ...state,
        jiraState: { ...state.jiraState, tickets: action.payload },
      };
    case "ADD_TICKET":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          tickets: [...state.jiraState.tickets, action.payload],
        },
      };

    case "UPDATE_TICKET":
      const updatedTicket = action.payload;
      const originalTicket = state.jiraState.tickets.find(
        (t) => t.id === updatedTicket.id
      );

      let updatedTickets = state.jiraState.tickets.map((ticket) =>
        ticket.id === updatedTicket.id
          ? updateTicketWithAttachments(ticket, updatedTicket)
          : ticket
      );

      // Handle subtask parent changes - ensure subtasks can only have one parent
      if (originalTicket && updatedTicket.type === TicketType.Subtask) {
        const oldParentId = originalTicket.parentId;
        const newParentId = updatedTicket.parentId;

        // If parent changed, remove subtask from old parent's subtasks array
        if (oldParentId && oldParentId !== newParentId) {
          updatedTickets = updatedTickets.map((ticket) =>
            ticket.id === oldParentId
              ? {
                  ...ticket,
                  subtasks: (ticket.subtasks || []).filter(
                    (subtaskId) => subtaskId !== updatedTicket.id
                  ),
                  updatedAt: new Date().toISOString(),
                }
              : ticket
          );
        }

        // If there's a new parent, add subtask to new parent's subtasks array
        if (newParentId && newParentId !== oldParentId) {
          updatedTickets = updatedTickets.map((ticket) =>
            ticket.id === newParentId
              ? {
                  ...ticket,
                  subtasks: [...(ticket.subtasks || []), updatedTicket.id],
                  updatedAt: new Date().toISOString(),
                }
              : ticket
          );
        }
      }

      console.log("🔍 Updated Ticket:", updatedTickets);
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          tickets: updatedTickets,
        },
      };

    case "DELETE_TICKET": {
      const ticketToDelete = state.jiraState.tickets.find(
        (t) => t.id === action.payload
      );
      let updatedTickets = state.jiraState.tickets.filter(
        (ticket) => ticket.id !== action.payload
      );

      // If deleting a subtask, remove it from parent's subtasks array
      if (
        ticketToDelete?.parentId &&
        ticketToDelete.type === TicketType.Subtask
      ) {
        updatedTickets = updatedTickets.map((ticket) =>
          ticket.id === ticketToDelete.parentId
            ? {
                ...ticket,
                subtasks: (ticket.subtasks || []).filter(
                  (subtask) => subtask !== action.payload
                ),
                updatedAt: new Date().toISOString(),
              }
            : ticket
        );
      }

      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          tickets: updatedTickets,
        },
      };
    }
    case "CREATE_TICKET": {
      const finalStatus = action.payload.status || StatusCategory.Todo;
      // Mutation handled in useAppReducer hook

      // Generate project-specific ticket ID
      const projectTickets = state.jiraState.tickets.filter(
        (t) => t.projectId === action.payload.projectId
      );

      const {
        title,
        description,
        type,
        priority,
        assignee,
        reporter,
        projectId,
        boardId,
        sprintId,
        status,
        storyPoints,
        dueDate,
        startDate,
        labels,
        parentId,
      } = action.payload;

      const newTicket: Ticket = {
        id: `TICKET-${projectTickets.length + 1}`,
        title,
        description: description || "", // Default to empty string if not provided
        type,
        status: status || StatusCategory.Todo,
        priority,
        assignee,
        reporter: reporter ||
          state.jiraState.users[0] || {
            id: "USER-1",
            name: "Default User",
            email: "default@example.com",
            avatar: "",
            initials: "DU",
            role: UserRole.Member,
            isActive: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        labels,
        parentId,
        subtasks: [],
        teams: [],
        storyPoints,
        dueDate,
        startDate,
        boardId,
        sprintId,
        projectId,
        timeSpent: 0,
        timeEstimate: 0,
        isArchived: false,
        attachments: [],
        linkedWorkItems: undefined,
        restrictsTo: [],
        color: undefined,
        comments: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      const newHistoryItem: HistoryItem = {
        id: `HIST-${state.jiraState.history.length + 1}`,
        author:
          (newTicket.reporter as any) ||
          (newTicket.assignee as any) ||
          state.jiraState.users[0],
        action: HistoryAction.CREATE,
        field: undefined,
        oldValue: undefined,
        newValue: undefined,
        ticket: newTicket,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      // Update parent ticket's subtasks array if this is a subtask
      let updatedTickets = [...state.jiraState.tickets, newTicket];
      if (action.payload.parentId && newTicket.type === TicketType.Subtask) {
        updatedTickets = updatedTickets.map((ticket) =>
          ticket.id === action.payload.parentId
            ? {
                ...ticket,
                subtasks: [...(ticket.subtasks || []), newTicket.id],
                updatedAt: new Date().toISOString(),
              }
            : ticket
        );
      }

      const newState = {
        ...state,
        jiraState: {
          ...state.jiraState,
          tickets: updatedTickets,
          history: [...state.jiraState.history, newHistoryItem],
        },
      };

      console.log(
        "📊 New state has",
        newState.jiraState.tickets.length,
        "tickets total"
      );

      return newState;
    }
    case "MOVE_TICKET_TO_SPRINT": {
      const sprint = state.jiraState.sprints.find(
        (s) => s.id === action.payload.sprintId
      );
      if (!sprint) return state;

      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          tickets: state.jiraState.tickets.map((ticket) =>
            ticket.id === action.payload.ticketId
              ? updateTicketWithAttachments(ticket, { sprintId: sprint.id })
              : ticket
          ),
        },
      };
    }
    case "REMOVE_TICKET_FROM_SPRINT":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          tickets: state.jiraState.tickets.map((ticket) =>
            ticket.id === action.payload.ticketId
              ? updateTicketWithAttachments(ticket, { sprintId: undefined })
              : ticket
          ),
        },
      };
    case "CHANGE_TICKET_STATUS":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          tickets: state.jiraState.tickets.map((ticket) =>
            ticket.id === action.payload.ticketId
              ? updateTicketWithAttachments(ticket, {
                  status: action.payload.status,
                  updatedAt: new Date().toISOString() as any,
                })
              : ticket
          ),
        },
      };
    case "ASSIGN_TICKET":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          tickets: state.jiraState.tickets.map((ticket) =>
            ticket.id === action.payload.ticketId
              ? updateTicketWithAttachments(ticket, {
                  assignee: action.payload.assignee,
                })
              : ticket
          ),
        },
      };
    case "UNASSIGN_TICKET":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          tickets: state.jiraState.tickets.map((ticket) =>
            ticket.id === action.payload.ticketId
              ? updateTicketWithAttachments(ticket, { assignee: undefined })
              : ticket
          ),
        },
      };
    case "ADD_LABEL_TO_TICKET":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          tickets: state.jiraState.tickets.map((ticket) =>
            ticket.id === action.payload.ticketId
              ? updateTicketWithAttachments(ticket, {
                  labels: [...(ticket.labels || []), action.payload.label],
                })
              : ticket
          ),
        },
      };
    case "REMOVE_LABEL_FROM_TICKET":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          tickets: state.jiraState.tickets.map((ticket) =>
            ticket.id === action.payload.ticketId
              ? updateTicketWithAttachments(ticket, {
                  labels: (ticket.labels || []).filter(
                    (label) => label.id !== action.payload.labelId
                  ),
                })
              : ticket
          ),
        },
      };
    case "ADD_WEB_LINK_TO_TICKET":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          tickets: state.jiraState.tickets.map((ticket) =>
            ticket.id === action.payload.ticketId
              ? updateTicketWithAttachments(ticket, {
                  webLinks: [
                    ...(ticket.webLinks || []),
                    action.payload.webLink,
                  ],
                })
              : ticket
          ),
        },
      };
    case "REMOVE_WEB_LINK_FROM_TICKET":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          tickets: state.jiraState.tickets.map((ticket) =>
            ticket.id === action.payload.ticketId
              ? updateTicketWithAttachments(ticket, {
                  webLinks: (ticket.webLinks || []).filter(
                    (webLink) => webLink.id !== action.payload.webLinkId
                  ),
                })
              : ticket
          ),
        },
      };
    case "ADD_WATCHER_TO_TICKET":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          tickets: state.jiraState.tickets.map((ticket) =>
            ticket.id === action.payload.ticketId
              ? updateTicketWithAttachments(ticket, {
                  watchers: [...(ticket.watchers || []), action.payload.user],
                })
              : ticket
          ),
        },
      };
    case "REMOVE_WATCHER_FROM_TICKET":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          tickets: state.jiraState.tickets.map((ticket) =>
            ticket.id === action.payload.ticketId
              ? updateTicketWithAttachments(ticket, {
                  watchers: (ticket.watchers || []).filter(
                    (watcher) => watcher.id !== action.payload.userId
                  ),
                })
              : ticket
          ),
        },
      };
    case "CREATE_ATTACHMENT": {
      // Find the target ticket to get current attachment count
      const targetTicket = state.jiraState.tickets.find(
        (ticket) => ticket.id === action.payload.ticket.id
      );
      const currentAttachmentCount = targetTicket?.attachments?.length || 0;

      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          tickets: state.jiraState.tickets.map((ticket) => {
            if (ticket.id === action.payload.ticket.id) {
              // Create a ticket reference without attachments to avoid circular reference
              const ticketRef = {
                ...ticket,
                attachments: [], // Empty array to avoid circular reference
              };

              const newAttachment: Attachment = {
                id: `ATT-${ticket.id}-${currentAttachmentCount + 1}`,
                name: action.payload.name,
                size: action.payload.size,
                type: action.payload.type,
                url: action.payload.url,
                uploader: action.payload.uploader,
                ticket: ticketRef,
                thumbnailUrl: action.payload.thumbnailUrl,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              };

              return {
                ...ticket,
                attachments: [...(ticket.attachments || []), newAttachment],
                updatedAt: new Date().toISOString(),
              };
            }
            return ticket;
          }),
        },
      };
    }
    case "DELETE_ATTACHMENT": {
      const attachmentId = action.payload;
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          tickets: state.jiraState.tickets.map((ticket) => {
            const hasDeletedAttachment = ticket.attachments?.some(
              (att) => att.id === attachmentId
            );

            if (hasDeletedAttachment) {
              // Filter out the deleted attachment and update remaining attachments
              const remainingAttachments = (ticket.attachments || []).filter(
                (attachment) => attachment.id !== attachmentId
              );

              return updateTicketWithAttachments(ticket, {
                attachments: remainingAttachments,
              });
            }

            return ticket;
          }),
        },
      };
    }
    case "DELETE_ATTACHMENTS_BY_TICKET": {
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          tickets: state.jiraState.tickets.map((ticket) =>
            ticket.id === action.payload
              ? updateTicketWithAttachments(ticket, { attachments: [] })
              : ticket
          ),
        },
      };
    }

    // Jira Actions - Linked Work Items
    case "ADD_MULTIPLE_LINKED_WORK_ITEMS": {
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          tickets: state.jiraState.tickets.map((ticket) =>
            ticket.id === action.payload.ticketId
              ? {
                  ...ticket,
                  linkedWorkItems: [
                    ...(ticket.linkedWorkItems || []),
                    ...action.payload.linkedWorkItems,
                  ],
                  updatedAt: new Date().toISOString(),
                }
              : ticket
          ),
        },
      };
    }

    case "REMOVE_LINKED_WORK_ITEM": {
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          tickets: state.jiraState.tickets.map((ticket) =>
            ticket.id === action.payload.ticketId
              ? {
                  ...ticket,
                  linkedWorkItems: (ticket.linkedWorkItems || []).filter(
                    (link) => link.id !== action.payload.linkedWorkItemId
                  ),
                  updatedAt: new Date().toISOString(),
                }
              : ticket
          ),
        },
      };
    }

    // Jira Actions - Comments
    case "SET_COMMENTS":
      return {
        ...state,
        jiraState: { ...state.jiraState, comments: action.payload },
      };
    case "ADD_COMMENT":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          comments: [...state.jiraState.comments, action.payload],
          tickets: state.jiraState.tickets.map((ticket) =>
            ticket.id === action.payload.ticketId
              ? {
                  ...ticket,
                  comments: ticket.comments
                    ? [...ticket.comments, action.payload]
                    : [action.payload],
                }
              : ticket
          ),
        },
      };
    case "UPDATE_COMMENT":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          comments: state.jiraState.comments.map((comment) =>
            comment.id === action.payload.id ? action.payload : comment
          ),
          tickets: state.jiraState.tickets.map((ticket) =>
            ticket.id === action.payload.ticketId
              ? {
                  ...ticket,
                  comments: ticket.comments?.map((comment) =>
                    comment.id === action.payload.id ? action.payload : comment
                  ),
                }
              : ticket
          ),
        },
      };
    case "DELETE_COMMENT": {
      const commentToDelete = state.jiraState.comments.find(
        (comment) => comment.id === action.payload
      );
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          comments: state.jiraState.comments.filter(
            (comment) => comment.id !== action.payload
          ),
          tickets: commentToDelete
            ? state.jiraState.tickets.map((ticket) =>
                ticket.id === commentToDelete.ticketId
                  ? {
                      ...ticket,
                      comments: ticket.comments?.filter(
                        (comment) => comment.id !== action.payload
                      ),
                    }
                  : ticket
              )
            : state.jiraState.tickets,
        },
      };
    }
    case "CREATE_COMMENT": {
      const newComment: Comment = {
        id: `COM-${state.jiraState.comments.length + 1}`,
        author: action.payload.author,
        content: action.payload.content,
        parent: action.payload.parent,
        ticketId: action.payload.ticket.id,
        isEdited: false,
        isDeleted: false,
        attachments: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          comments: [...state.jiraState.comments, newComment],
          tickets: state.jiraState.tickets.map((ticket) =>
            ticket.id === action.payload.ticket.id
              ? {
                  ...ticket,
                  comments: ticket.comments
                    ? [...ticket.comments, newComment]
                    : [newComment],
                }
              : ticket
          ),
        },
      };
    }
    case "EDIT_COMMENT": {
      const updatedComment = state.jiraState.comments.find(
        (comment) => comment.id === action.payload.commentId
      );
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          comments: state.jiraState.comments.map((comment) =>
            comment.id === action.payload.commentId
              ? {
                  ...comment,
                  content: action.payload.content,
                  editedBy: action.payload.editedBy,
                  editedAt: new Date().toISOString(),
                  isEdited: true,
                  updatedAt: new Date().toISOString(),
                }
              : comment
          ),
          tickets: updatedComment
            ? state.jiraState.tickets.map((ticket) =>
                ticket.id === updatedComment.ticketId
                  ? {
                      ...ticket,
                      comments: ticket.comments?.map((comment) =>
                        comment.id === action.payload.commentId
                          ? {
                              ...comment,
                              content: action.payload.content,
                              editedBy: action.payload.editedBy,
                              editedAt: new Date().toISOString(),
                              isEdited: true,
                              updatedAt: new Date().toISOString(),
                            }
                          : comment
                      ),
                    }
                  : ticket
              )
            : state.jiraState.tickets,
        },
      };
    }
    case "SOFT_DELETE_COMMENT": {
      const commentToSoftDelete = state.jiraState.comments.find(
        (comment) => comment.id === action.payload
      );
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          comments: state.jiraState.comments.map((comment) =>
            comment.id === action.payload
              ? {
                  ...comment,
                  isDeleted: true,
                  updatedAt: new Date().toISOString(),
                }
              : comment
          ),
          tickets: commentToSoftDelete
            ? state.jiraState.tickets.map((ticket) =>
                ticket.id === commentToSoftDelete.ticketId
                  ? {
                      ...ticket,
                      comments: ticket.comments?.map((comment) =>
                        comment.id === action.payload
                          ? {
                              ...comment,
                              isDeleted: true,
                              updatedAt: new Date().toISOString(),
                            }
                          : comment
                      ),
                    }
                  : ticket
              )
            : state.jiraState.tickets,
        },
      };
    }
    case "DELETE_COMMENTS_BY_TICKET": {
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          comments: state.jiraState.comments.filter(
            (comment) => comment.ticketId !== action.payload
          ),
          tickets: state.jiraState.tickets.map((ticket) =>
            ticket.id === action.payload ? { ...ticket, comments: [] } : ticket
          ),
        },
      };
    }

    // Jira Actions - Projects
    case "SET_PROJECTS":
      return {
        ...state,
        jiraState: { ...state.jiraState, projects: action.payload },
      };
    case "ADD_PROJECT":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          projects: [...state.jiraState.projects, action.payload],
        },
      };
    case "UPDATE_PROJECT": {
      const updatedProjects = state.jiraState.projects.map((project) =>
        project.id === action.payload.id ? action.payload : project
      );
      const updatedCurrentProject =
        state.uiState.currentProject &&
        state.uiState.currentProject.id === action.payload.id
          ? updatedProjects.find((p) => p.id === action.payload.id) ||
            action.payload
          : state.uiState.currentProject;
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          projects: updatedProjects,
        },
        uiState: {
          ...state.uiState,
          currentProject: updatedCurrentProject,
        },
      };
    }
    case "DELETE_PROJECT": {
      const deletedProjectId = action.payload;
      const deletedIndex = state.jiraState.projects.findIndex(
        (p) => p.id === deletedProjectId
      );
      const remainingProjects = state.jiraState.projects.filter(
        (p) => p.id !== deletedProjectId
      );

      // Compute next current project if the deleted was current
      let nextCurrentProject = state.uiState.currentProject;
      const deletedWasCurrent =
        state.uiState.currentProject?.id === deletedProjectId;
      if (deletedWasCurrent) {
        if (remainingProjects.length > 0) {
          const nextIndex = Math.min(
            Math.max(deletedIndex, 0),
            remainingProjects.length - 1
          );
          nextCurrentProject = remainingProjects[nextIndex] || (null as any);
        } else {
          nextCurrentProject = null as any;
        }
      } else if (nextCurrentProject) {
        // Ensure the reference points to the remaining array instance
        nextCurrentProject =
          remainingProjects.find((p) => p.id === nextCurrentProject!.id) ||
          nextCurrentProject;
      }

      // Remove deleted project from recent projects list
      const updatedRecentProjects = state.uiState.search.recentProjects.filter(
        (project) => project.id !== deletedProjectId
      );

      // Remove all tickets associated with the deleted project
      const remainingTickets = state.jiraState.tickets.filter(
        (ticket) => ticket.projectId !== deletedProjectId
      );

      // Remove all boards associated with the deleted project
      const remainingBoards = state.jiraState.boards.filter(
        (board) => board.projectId !== deletedProjectId
      );

      // Remove recently viewed items that are tickets from the deleted project
      const updatedRecentlyViewed = state.uiState.search.recentlyViewed.filter(
        (item) => {
          if (item.type === "ticket") {
            const ticket = item.entity as any;
            return ticket.projectId !== deletedProjectId;
          }
          // Keep non-ticket items (projects, users, comments, teams, epics)
          return true;
        }
      );

      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          projects: remainingProjects,
          tickets: remainingTickets,
          boards: remainingBoards,
        },
        uiState: {
          ...state.uiState,
          currentProject: nextCurrentProject,
          search: {
            ...state.uiState.search,
            recentProjects: updatedRecentProjects,
            recentlyViewed: updatedRecentlyViewed,
          },
        },
      };
    }
    case "CREATE_PROJECT": {
      const newProject: Project = {
        id: `PRJ-${state.jiraState.projects.length + 1}`,
        name: action.payload.name,
        key: action.payload.key,
        description: action.payload.description,
        category: action.payload.category,
        members: action.payload.members || [],
        boards: [],
        sprints: [],
        isActive: true,
        lead: action.payload.lead,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      // Create a default board with standard columns for the new project
      const defaultBoard: Board = {
        id: `BRD-${state.jiraState.boards.length + 1}`,
        name: `${newProject.name} Board`,
        projectId: newProject.id,
        description: `Default board for ${newProject.name}`,
        activeSprints: [],
        type: "scrum",
        boardColumns: [
          {
            id: `COL-${Date.now()}-1`,
            name: "To Do",
            type: "todo",
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          {
            id: `COL-${Date.now()}-2`,
            name: "In Progress",
            type: "in-progress",
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          {
            id: `COL-${Date.now()}-3`,
            name: "Testing",
            type: "testing",
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          {
            id: `COL-${Date.now()}-4`,
            name: "Done",
            type: "done",
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        ],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      } as any;

      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          projects: [...state.jiraState.projects, newProject],
          boards: [...state.jiraState.boards, defaultBoard],
        },
      };
    }
    case "ADD_MEMBER_TO_PROJECT": {
      const updatedProjects = state.jiraState.projects.map((project) => {
        if (project.id === action.payload.projectId) {
          // Check if member already exists in the project
          const existingMember = project.members.find(
            (m) =>
              m.id === action.payload.member.id ||
              m.email === action.payload.member.email
          );

          if (existingMember) {
            // If member exists, just update their role
            return {
              ...project,
              members: project.members.map((m) =>
                m.id === existingMember.id
                  ? {
                      ...m,
                      role: action.payload.member.role,
                      updatedAt: new Date().toISOString(),
                    }
                  : m
              ),
            };
          } else {
            // Add new member
            return {
              ...project,
              members: [...project.members, action.payload.member],
            };
          }
        }
        return project;
      });
      const updatedCurrentProject =
        state.uiState.currentProject &&
        state.uiState.currentProject.id === action.payload.projectId
          ? updatedProjects.find((p) => p.id === action.payload.projectId) ||
            state.uiState.currentProject
          : state.uiState.currentProject;
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          projects: updatedProjects,
        },
        uiState: {
          ...state.uiState,
          currentProject: updatedCurrentProject,
        },
      };
    }
    case "REMOVE_MEMBER_FROM_PROJECT": {
      const updatedProjects = state.jiraState.projects.map((project) =>
        project.id === action.payload.projectId
          ? {
              ...project,
              members: project.members.filter(
                (member) => member.id !== action.payload.memberId
              ),
            }
          : project
      );
      const updatedCurrentProject =
        state.uiState.currentProject &&
        state.uiState.currentProject.id === action.payload.projectId
          ? updatedProjects.find((p) => p.id === action.payload.projectId) ||
            state.uiState.currentProject
          : state.uiState.currentProject;
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          projects: updatedProjects,
        },
        uiState: {
          ...state.uiState,
          currentProject: updatedCurrentProject,
        },
      };
    }

    // Access Control Actions
    case "AUTO_ASSIGN_USER_TO_PROJECT": {
      const { projectId, user, role } = action.payload;
      const updatedProjects = state.jiraState.projects.map((project) => {
        if (project.id === projectId) {
          // Check if user is already a member
          const existingMember = project.members.find((m) => m.id === user.id);
          if (existingMember) {
            return project; // User already exists, no changes needed
          }

          // Add user with the specified role
          const newMember = {
            ...user,
            role,
            updatedAt: new Date().toISOString(),
          };

          return {
            ...project,
            members: [...project.members, newMember],
          };
        }
        return project;
      });

      const updatedCurrentProject =
        state.uiState.currentProject &&
        state.uiState.currentProject.id === projectId
          ? updatedProjects.find((p) => p.id === projectId) ||
            state.uiState.currentProject
          : state.uiState.currentProject;

      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          projects: updatedProjects,
        },
        uiState: {
          ...state.uiState,
          currentProject: updatedCurrentProject,
        },
      };
    }

    case "UPDATE_USER_ROLE_IN_PROJECT": {
      const { projectId, userId, newRole } = action.payload;
      const updatedProjects = state.jiraState.projects.map((project) => {
        if (project.id === projectId) {
          return {
            ...project,
            members: project.members.map((member) =>
              member.id === userId
                ? {
                    ...member,
                    role: newRole,
                    updatedAt: new Date().toISOString(),
                  }
                : member
            ),
          };
        }
        return project;
      });

      const updatedCurrentProject =
        state.uiState.currentProject &&
        state.uiState.currentProject.id === projectId
          ? updatedProjects.find((p) => p.id === projectId) ||
            state.uiState.currentProject
          : state.uiState.currentProject;

      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          projects: updatedProjects,
        },
        uiState: {
          ...state.uiState,
          currentProject: updatedCurrentProject,
        },
      };
    }

    case "UPDATE_PROJECT_ACCESS_LEVEL": {
      const { projectId, accessLevel } = action.payload;
      const updatedProjects = state.jiraState.projects.map((project) =>
        project.id === projectId
          ? {
              ...project,
              access: accessLevel,
              updatedAt: new Date().toISOString(),
            }
          : project
      );

      const updatedCurrentProject =
        state.uiState.currentProject &&
        state.uiState.currentProject.id === projectId
          ? updatedProjects.find((p) => p.id === projectId) ||
            state.uiState.currentProject
          : state.uiState.currentProject;

      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          projects: updatedProjects,
        },
        uiState: {
          ...state.uiState,
          currentProject: updatedCurrentProject,
        },
      };
    }

    // UI Actions - Access Control
    case "SET_USER_ROLE_FOR_PROJECT": {
      const { role } = action.payload;
      return {
        ...state,
        uiState: {
          ...state.uiState,
          accessControl: {
            ...state.uiState.accessControl,
            lastAccessCheck: new Date().toISOString(),
          },
        },
      };
    }

    case "SET_ACCESS_CHECK_RESULT": {
      const { projectId, result } = action.payload;
      return {
        ...state,
        uiState: {
          ...state.uiState,
          accessControl: {
            ...state.uiState.accessControl,
            accessCheckResults: {
              ...state.uiState.accessControl?.accessCheckResults,
              [projectId]: result,
            },
            lastAccessCheck: new Date().toISOString(),
          },
        },
      };
    }

    case "CLEAR_ACCESS_CHECK_RESULTS": {
      return {
        ...state,
        uiState: {
          ...state.uiState,
          accessControl: {
            ...state.uiState.accessControl,
            accessCheckResults: {},
            lastAccessCheck: new Date().toISOString(),
          },
        },
      };
    }

    // Jira Actions - Users
    case "SET_USERS":
      return {
        ...state,
        jiraState: { ...state.jiraState, users: action.payload },
      };
    case "ADD_USER":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          users: [...state.jiraState.users, action.payload],
        },
      };
    case "UPDATE_USER":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          users: state.jiraState.users.map((user) =>
            user.id === action.payload.id ? action.payload : user
          ),
        },
      };
    case "DELETE_USER":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          users: state.jiraState.users.filter(
            (user) => user.id !== action.payload
          ),
        },
      };

    // Jira Actions - Boards
    case "SET_BOARDS":
      return {
        ...state,
        jiraState: { ...state.jiraState, boards: action.payload },
      };
    case "ADD_BOARD":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          boards: [...state.jiraState.boards, action.payload],
        },
      };
    case "UPDATE_BOARD":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          boards: state.jiraState.boards.map((board) =>
            board.id === action.payload.id ? action.payload : board
          ),
        },
      };
    case "DELETE_BOARD":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          boards: state.jiraState.boards.filter(
            (board) => board.id !== action.payload
          ),
        },
      };
    case "CREATE_BOARD": {
      const newBoard: Board = {
        id: `BRD-${state.jiraState.boards.length + 1}`,
        name: action.payload.name,
        projectId: action.payload.project.id,
        description: action.payload.description,
        activeSprints: [],
        type: action.payload.type || "scrum",
        boardColumns: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          boards: [...state.jiraState.boards, newBoard],
        },
      };
    }

    case "ADD_BOARD_COLUMN": {
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          boards: state.jiraState.boards.map((board) =>
            board.id === action.payload.boardId
              ? {
                  ...board,
                  boardColumns: [...board.boardColumns, action.payload.column],
                }
              : board
          ),
        },
      };
    }

    case "CREATE_BOARD_COLUMN": {
      const newColumn: BoardColumn = {
        id: action.payload.id || `COL-${Date.now()}`,
        name: action.payload.name,
        type: action.payload.type,
        createdAt: action.payload.createdAt || new Date().toISOString(),
        updatedAt: action.payload.updatedAt || new Date().toISOString(),
      };
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          boards: state.jiraState.boards.map((board) =>
            board.id === action.payload.boardId
              ? { ...board, boardColumns: [...board.boardColumns, newColumn] }
              : board
          ),
        },
      };
    }

    case "DELETE_BOARD_COLUMN": {
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          boards: state.jiraState.boards.map((board) =>
            board.id === action.payload.boardId
              ? {
                  ...board,
                  boardColumns: board.boardColumns.filter(
                    (col) => col.id !== action.payload.columnId
                  ),
                }
              : board
          ),
        },
      };
    }

    case "UPDATE_BOARD_COLUMN": {
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          boards: state.jiraState.boards.map((board) =>
            board.id === action.payload.boardId
              ? {
                  ...board,
                  boardColumns: board.boardColumns.map((col) =>
                    col.id === action.payload.columnId
                      ? {
                          ...col,
                          ...action.payload.updates,
                          updatedAt: new Date().toISOString(),
                        }
                      : col
                  ),
                }
              : board
          ),
        },
      };
    }

    // Jira Actions - Sprints
    case "SET_SPRINTS":
      return {
        ...state,
        jiraState: { ...state.jiraState, sprints: action.payload },
      };
    case "ADD_SPRINT":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          sprints: [...state.jiraState.sprints, action.payload],
        },
      };
    case "UPDATE_SPRINT":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          sprints: state.jiraState.sprints.map((sprint) =>
            sprint.id === action.payload.id ? action.payload : sprint
          ),
        },
      };
    case "DELETE_SPRINT":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          sprints: state.jiraState.sprints.filter(
            (sprint) => sprint.id !== action.payload
          ),
        },
      };
    case "CREATE_SPRINT": {
      const newSprint: Sprint = {
        id: `SPR-${state.jiraState.sprints.length + 1}`,
        name: action.payload.name,
        goal: action.payload.goal,
        startDate: action.payload.startDate,
        endDate: action.payload.endDate,
        boardId: action.payload.board.id,
        tickets: [],
        status: SprintStatus.Upcoming,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          sprints: [...state.jiraState.sprints, newSprint],
        },
      };
    }
    case "START_SPRINT": {
      const sprintId = action.payload;
      // Find the sprint to get its boardId
      const sprintToStart = state.jiraState.sprints.find(
        (s) => s.id === sprintId
      );
      const boardIdForSprint = sprintToStart?.boardId;

      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          sprints: state.jiraState.sprints.map((sprint) =>
            sprint.id === sprintId
              ? {
                  ...sprint,
                  status: SprintStatus.InProgress,
                  startDate: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                }
              : sprint
          ),
          boards: state.jiraState.boards.map((board) =>
            board.id === boardIdForSprint
              ? {
                  ...board,
                  activeSprints: board.activeSprints
                    ? [...board.activeSprints, sprintToStart!]
                    : [sprintToStart!],
                }
              : board
          ),
        },
      };
    }
    case "COMPLETE_SPRINT":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          sprints: state.jiraState.sprints.map((sprint) =>
            sprint.id === action.payload
              ? {
                  ...sprint,
                  status: SprintStatus.Completed,
                  endDate: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                }
              : sprint
          ),
        },
      };
    case "ADD_TICKET_TO_SPRINT":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          sprints: state.jiraState.sprints.map((sprint) =>
            sprint.id === action.payload.sprintId
              ? {
                  ...sprint,
                  tickets: [...sprint.tickets, action.payload.ticket],
                  updatedAt: new Date().toISOString(),
                }
              : sprint
          ),
        },
      };
    case "REMOVE_TICKET_FROM_SPRINT":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          sprints: state.jiraState.sprints.map((sprint) =>
            sprint.id === action.payload.sprintId
              ? {
                  ...sprint,
                  tickets: sprint.tickets.filter(
                    (ticket) => ticket.id !== action.payload.ticketId
                  ),
                  updatedAt: new Date().toISOString(),
                }
              : sprint
          ),
        },
      };

    // Jira Actions - Backlogs
    case "SET_BACKLOGS":
      return {
        ...state,
        jiraState: { ...state.jiraState, backlogs: action.payload },
      };
    case "ADD_BACKLOG":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          backlogs: [...state.jiraState.backlogs, action.payload],
        },
      };
    case "UPDATE_BACKLOG":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          backlogs: state.jiraState.backlogs.map((backlog) =>
            backlog.id === action.payload.id ? action.payload : backlog
          ),
        },
      };
    case "DELETE_BACKLOG":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          backlogs: state.jiraState.backlogs.filter(
            (backlog) => backlog.id !== action.payload
          ),
        },
      };
    case "CREATE_BACKLOG": {
      const newBacklog: Backlog = {
        id: `BL-${state.jiraState.backlogs.length + 1}`,
        name: action.payload.name,
        projectId: action.payload.project.id,
        tickets: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          backlogs: [...state.jiraState.backlogs, newBacklog],
        },
      };
    }
    case "ADD_TICKET_TO_BACKLOG":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          backlogs: state.jiraState.backlogs.map((backlog) =>
            backlog.id === action.payload.backlogId
              ? {
                  ...backlog,
                  tickets: [...backlog.tickets, action.payload.ticket],
                  updatedAt: new Date().toISOString(),
                }
              : backlog
          ),
        },
      };
    case "REMOVE_TICKET_FROM_BACKLOG":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          backlogs: state.jiraState.backlogs.map((backlog) =>
            backlog.id === action.payload.backlogId
              ? {
                  ...backlog,
                  tickets: backlog.tickets.filter(
                    (ticket) => ticket.id !== action.payload.ticketId
                  ),
                  updatedAt: new Date().toISOString(),
                }
              : backlog
          ),
        },
      };

    // Jira Actions - Labels
    case "SET_LABELS":
      return {
        ...state,
        jiraState: { ...state.jiraState, labels: action.payload },
      };
    case "ADD_LABEL":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          labels: [...state.jiraState.labels, action.payload],
        },
      };
    case "UPDATE_LABEL":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          labels: state.jiraState.labels.map((label) =>
            label.id === action.payload.id ? action.payload : label
          ),
        },
      };
    case "DELETE_LABEL":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          labels: state.jiraState.labels.filter(
            (label) => label.id !== action.payload
          ),
        },
      };
    case "CREATE_LABEL": {
      const newLabel: Label = {
        id: `LBL-${state.jiraState.labels.length + 1}`,
        name: action.payload.name,
        color: action.payload.color,
        description: action.payload.description,
        isDefault: action.payload.isDefault || false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          labels: [...state.jiraState.labels, newLabel],
        },
      };
    }

    // Jira Actions - Statuses
    case "SET_STATUSES":
      return {
        ...state,
        jiraState: { ...state.jiraState, statuses: action.payload },
      };
    case "ADD_STATUS":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          statuses: [...state.jiraState.statuses, action.payload],
        },
      };
    case "UPDATE_STATUS":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          statuses: state.jiraState.statuses.map((status) =>
            status.id === action.payload.id ? action.payload : status
          ),
        },
      };
    case "DELETE_STATUS":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          statuses: state.jiraState.statuses.filter(
            (status) => status.id !== action.payload
          ),
        },
      };
    case "CREATE_STATUS": {
      const newStatus: Status = {
        id: `STS-${state.jiraState.statuses.length + 1}`,
        name: action.payload.name,
        category: action.payload.category,
        color: action.payload.color,
        order: action.payload.order || 0,
        isDefault: action.payload.isDefault || false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          statuses: [...state.jiraState.statuses, newStatus],
        },
      };
    }

    // Jira Actions - Teams
    case "SET_TEAMS":
      return {
        ...state,
        jiraState: { ...state.jiraState, teams: action.payload },
      };
    case "ADD_TEAM":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          teams: [...state.jiraState.teams, action.payload],
        },
      };
    case "UPDATE_TEAM":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          teams: state.jiraState.teams.map((team) =>
            team.id === action.payload.id ? action.payload : team
          ),
        },
      };
    // case "DELETE_TEAM":
    //   return {
    //     ...state,
    //     jiraState: {
    //       ...state.jiraState,
    //       teams: state.jiraState.teams.filter(
    //         (team) => team.id !== action.payload
    //       ),
    //     },
    //   };
    // case "CREATE_TEAM": {
    //   const newTeam: Team = {
    //     id: `TEAM-${state.jiraState.teams.length + 1}`,
    //     name: action.payload.name,
    //     description: action.payload.description,
    //     members: action.payload.members || [],
    //     projects: action.payload.projects || [],
    //     tickets: [],
    //     createdAt: new Date().toISOString(),
    //     updatedAt: new Date().toISOString(),
    //   };
    //   return {
    //     ...state,
    //     jiraState: {
    //       ...state.jiraState,
    //       teams: [...state.jiraState.teams, newTeam],
    //     },
    //   };
    // }
    case "ADD_MEMBER_TO_TEAM":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          teams: state.jiraState.teams.map((team) =>
            team.id === action.payload.teamId
              ? {
                  ...team,
                  members: [
                    ...(team.members || []),
                    // Only add member if they're not already in the team
                    ...(!team.members?.some(
                      (member) => member.id === action.payload.member.id
                    )
                      ? [action.payload.member]
                      : []),
                  ],
                }
              : team
          ),
        },
      };
    case "REMOVE_MEMBER_FROM_TEAM":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          teams: state.jiraState.teams.map((team) =>
            team.id === action.payload.teamId
              ? {
                  ...team,
                  members: (team.members || []).filter(
                    (member) => member.id !== action.payload.memberId
                  ),
                }
              : team
          ),
        },
      };
    case "ADD_PROJECT_TO_TEAM":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          teams: state.jiraState.teams.map((team) =>
            team.id === action.payload.teamId
              ? {
                  ...team,
                  projects: [...(team.projects || []), action.payload.project],
                }
              : team
          ),
        },
      };
    case "REMOVE_PROJECT_FROM_TEAM":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          teams: state.jiraState.teams.map((team) =>
            team.id === action.payload.teamId
              ? {
                  ...team,
                  projects: (team.projects || []).filter(
                    (project) => project.id !== action.payload.projectId
                  ),
                }
              : team
          ),
        },
      };

    // Jira Actions - History
    case "SET_HISTORY":
      return {
        ...state,
        jiraState: { ...state.jiraState, history: action.payload },
      };
    case "ADD_HISTORY":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          history: [...state.jiraState.history, action.payload],
        },
      };
    case "UPDATE_HISTORY":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          history: state.jiraState.history.map((historyItem) =>
            historyItem.id === action.payload.id ? action.payload : historyItem
          ),
        },
      };
    case "DELETE_HISTORY":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          history: state.jiraState.history.filter(
            (historyItem) => historyItem.id !== action.payload
          ),
        },
      };
    case "DELETE_HISTORY_BY_TICKET":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          history: state.jiraState.history.filter(
            (historyItem) => historyItem.ticket?.id !== action.payload
          ),
        },
      };
    case "ADD_HISTORY_ITEM": {
      const newHistoryItem: HistoryItem = {
        id: `HIST-${state.jiraState.history.length + 1}`,
        author: action.payload.author,
        action: action.payload.action,
        field: action.payload.field,
        oldValue: action.payload.oldValue,
        newValue: action.payload.newValue,
        ticket: action.payload.ticket,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          history: [...state.jiraState.history, newHistoryItem],
        },
      };
    }

    // Jira Actions - Work Logs
    case "ADD_WORK_LOG": {
      const newWorkLog: WorkLogItem = {
        id: `WORK-${state.jiraState.workLogs.length + 1}`,
        author: action.payload.author,
        timeSpent: action.payload.timeSpent,
        timeRemaining: action.payload.timeRemaining,
        dateStarted: action.payload.dateStarted,
        workDescription: action.payload.workDescription,
        ticket: action.payload.ticket,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          workLogs: [...state.jiraState.workLogs, newWorkLog],
        },
      };
    }

    case "UPDATE_WORK_LOG": {
      const updatedWorkLogs = state.jiraState.workLogs.map((workLog) =>
        workLog.id === action.payload.id
          ? { ...action.payload, updatedAt: new Date().toISOString() }
          : workLog
      );
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          workLogs: updatedWorkLogs,
        },
      };
    }

    case "DELETE_WORK_LOG": {
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          workLogs: state.jiraState.workLogs.filter(
            (workLog) => workLog.id !== action.payload
          ),
        },
      };
    }

    // Jira Actions - Forms
    case "UPDATE_FORM": {
      console.log("🔧 Reducer - UPDATE_FORM action received:", action.payload);

      const existingForm = state.jiraState.forms.find(
        (f) => f.id === action.payload.id
      );
      const newHistoryItem: HistoryItem | undefined = existingForm
        ? {
            id: `hist-${Date.now()}`,
            author: state.jiraState.currentUser,
            action: HistoryAction.UPDATE_FORM,
            form: action.payload,
            project: action.payload.project,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          }
        : undefined;

      const updatedForms = state.jiraState.forms.map((form) =>
        form.id === action.payload.id
          ? { ...action.payload, updatedAt: new Date().toISOString() }
          : form
      );

      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          forms: updatedForms,
          history: newHistoryItem
            ? [newHistoryItem, ...state.jiraState.history]
            : state.jiraState.history,
        },
      };
    }

    case "DELETE_FORM": {
      console.log("🔧 Reducer - DELETE_FORM action received:", action.payload);

      const formToDelete = state.jiraState.forms.find(
        (f) => f.id === action.payload
      );
      const newHistoryItem: HistoryItem | undefined = formToDelete
        ? {
            id: `hist-${Date.now()}`,
            author: state.jiraState.currentUser,
            action: HistoryAction.DELETE_FORM,
            form: formToDelete,
            project: formToDelete.project,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          }
        : undefined;

      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          forms: state.jiraState.forms.filter(
            (form) => form.id !== action.payload
          ),
          history: newHistoryItem
            ? [newHistoryItem, ...state.jiraState.history]
            : state.jiraState.history,
        },
      };
    }

    case "DEACTIVATE_FORM": {
      console.log(
        "🔧 Reducer - DEACTIVATE_FORM action received:",
        action.payload
      );

      const formToDeactivate = state.jiraState.forms.find(
        (f) => f.id === action.payload
      );
      const newHistoryItem: HistoryItem | undefined = formToDeactivate
        ? {
            id: `hist-${Date.now()}`,
            author: state.jiraState.currentUser,
            action: HistoryAction.DEACTIVATE_FORM,
            form: formToDeactivate,
            project: formToDeactivate.project,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          }
        : undefined;

      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          forms: state.jiraState.forms.map((form) =>
            form.id === action.payload
              ? {
                  ...form,
                  isActive: false,
                  updatedAt: new Date().toISOString(),
                }
              : form
          ),
          history: newHistoryItem
            ? [newHistoryItem, ...state.jiraState.history]
            : state.jiraState.history,
        },
      };
    }

    case "ACTIVATE_FORM": {
      console.log(
        "🔧 Reducer - ACTIVATE_FORM action received:",
        action.payload
      );

      const formToActivate = state.jiraState.forms.find(
        (f) => f.id === action.payload
      );
      const newHistoryItem: HistoryItem | undefined = formToActivate
        ? {
            id: `hist-${Date.now()}`,
            author: state.jiraState.currentUser,
            action: HistoryAction.ACTIVATE_FORM,
            form: formToActivate,
            project: formToActivate.project,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          }
        : undefined;

      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          forms: state.jiraState.forms.map((form) =>
            form.id === action.payload
              ? { ...form, isActive: true, updatedAt: new Date().toISOString() }
              : form
          ),
          history: newHistoryItem
            ? [newHistoryItem, ...state.jiraState.history]
            : state.jiraState.history,
        },
      };
    }

    case "CREATE_FORM": {
      console.log(
        "🔧 Reducer - CREATE_FORM action received:",
        JSON.stringify(action.payload, null, 2)
      );

      // Check if we're updating an existing form or creating a new one
      const existingFormIndex = action.payload.id
        ? state.jiraState.forms.findIndex(
            (form) => form.id === action.payload.id
          )
        : state.jiraState.forms.findIndex(
            (form) =>
              form.name === action.payload.name &&
              form.project.id === action.payload.project.id &&
              form.type === action.payload.type
          );

      console.log("🔧 Reducer - Existing form index:", existingFormIndex);
      console.log(
        "🔧 Reducer - Current forms count:",
        state.jiraState.forms.length
      );

      if (existingFormIndex !== -1) {
        // Update existing form
        const updatedForm = {
          ...state.jiraState.forms[existingFormIndex],
          name: action.payload.name,
          description: action.payload.description,
          type: action.payload.type,
          project: action.payload.project,
          fields: action.payload.fields,
          updatedAt: new Date().toISOString(),
        };

        const updatedForms = [...state.jiraState.forms];
        updatedForms[existingFormIndex] = updatedForm;

        console.log("🔧 Reducer - Updated existing form:", updatedForm);

        // Check if form builder is open and this is the current form
        const shouldUpdateCurrent =
          state.uiState.formBuilder.isOpen &&
          state.uiState.formBuilder.currentForm?.id === updatedForm.id;

        console.log(
          "🔧 Reducer - CREATE_FORM: Should update current form:",
          shouldUpdateCurrent
        );

        const updateHistoryItem: HistoryItem = {
          id: `hist-${Date.now()}`,
          author: state.jiraState.currentUser,
          action: HistoryAction.UPDATE_FORM,
          form: updatedForm,
          project: updatedForm.project,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        return {
          ...state,
          jiraState: {
            ...state.jiraState,
            forms: updatedForms,
            history: [updateHistoryItem, ...state.jiraState.history],
          },
          uiState: {
            ...state.uiState,
            formBuilder: {
              ...state.uiState.formBuilder,
              // Update current form if it's the one being updated, but preserve isDirty state
              currentForm: shouldUpdateCurrent
                ? updatedForm
                : state.uiState.formBuilder.currentForm,
              // Don't override formFields if form builder is actively being used
              formFields:
                shouldUpdateCurrent && !state.uiState.formBuilder.isDirty
                  ? updatedForm.fields
                  : state.uiState.formBuilder.formFields,
            },
          },
        };
      } else {
        // Create new form
        const newForm = {
          id: action.payload.id || `FORM-${Date.now()}`, // Use provided ID or generate one
          name: action.payload.name,
          description: action.payload.description,
          type: action.payload.type,
          project: action.payload.project,
          fields: action.payload.fields,
          isActive: true,
          submissionCount: 0,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        console.log("🔧 Reducer - Created new form:", newForm);

        // Check if form builder is open and matches this form's type and project
        const shouldSetAsCurrent =
          state.uiState.formBuilder.isOpen &&
          state.uiState.formBuilder.selectedType === action.payload.type &&
          state.uiState.currentProject?.id === action.payload.project.id;

        console.log(
          "🔧 Reducer - CREATE_FORM: Should set as current form:",
          shouldSetAsCurrent
        );

        const newHistoryItem: HistoryItem = {
          id: `hist-${Date.now()}`,
          author: state.jiraState.currentUser,
          action: HistoryAction.CREATE_FORM,
          form: newForm,
          project: newForm.project,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        return {
          ...state,
          jiraState: {
            ...state.jiraState,
            forms: [...state.jiraState.forms, newForm],
            history: [newHistoryItem, ...state.jiraState.history],
          },
          uiState: {
            ...state.uiState,
            formBuilder: {
              ...state.uiState.formBuilder,
              // Keep form builder open if it was open, and set the new form as current if it matches
              currentForm: shouldSetAsCurrent
                ? newForm
                : state.uiState.formBuilder.currentForm,
              // Only update formFields if not actively editing
              formFields:
                shouldSetAsCurrent && !state.uiState.formBuilder.isDirty
                  ? newForm.fields
                  : state.uiState.formBuilder.formFields,
              // Only reset isDirty if we're not actively editing
              isDirty:
                shouldSetAsCurrent && state.uiState.formBuilder.isDirty
                  ? state.uiState.formBuilder.isDirty
                  : false,
            },
          },
        };
      }
    }

    // UI Actions - Form Builder
    case "OPEN_FORM_BUILDER": {
      // Find existing form for the selected type and current project
      const selectedType = action.payload?.type;
      const currentProject = state.uiState.currentProject;

      let existingForm = action.payload?.form || null;

      if (!existingForm && selectedType && currentProject) {
        // No specific form provided, find the most recent form of this type
        const matchingForms = state.jiraState.forms.filter(
          (form) =>
            form.project.id === currentProject.id && form.type === selectedType
        );

        // Find the form with the highest ID number (most recently created)
        if (matchingForms.length > 0) {
          existingForm = matchingForms.reduce((latest, current) => {
            const latestNum = parseInt(latest.id.match(/-(\d+)$/)?.[1] || "0");
            const currentNum = parseInt(
              current.id.match(/-(\d+)$/)?.[1] || "0"
            );
            return currentNum > latestNum ? current : latest;
          });
        } else {
          console.log(
            "🔧 Reducer - OPEN_FORM_BUILDER: No existing forms found, will create new"
          );
        }
      }

      // If we have a form but it has no fields, add a default summary field
      let formFields = existingForm?.fields || [];
      let updatedForm = existingForm;

      if (existingForm && existingForm.fields.length === 0) {
        console.log(
          "🔧 Reducer - OPEN_FORM_BUILDER: Adding default summary field to empty form:",
          existingForm.id
        );

        // Create default summary field
        const defaultSummaryField = {
          id: `${existingForm.id}-field-summary`,
          label: "Summary",
          description: "",
          required: true,
          type: "text",
          order: 0,
          isCustom: false,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        formFields = [defaultSummaryField];
        updatedForm = {
          ...existingForm,
          fields: formFields,
          updatedAt: new Date().toISOString(),
        };

        // Update the form in Jira state with the new field
        const updatedForms = state.jiraState.forms.map((form) =>
          form.id === existingForm.id ? updatedForm! : form
        );

        return {
          ...state,
          jiraState: {
            ...state.jiraState,
            forms: updatedForms,
          },
          uiState: {
            ...state.uiState,
            formBuilder: {
              ...state.uiState.formBuilder,
              isOpen: true,
              currentForm: updatedForm,
              selectedType: selectedType || null,
              formFields: formFields,
              isDirty: false,
            },
          },
        };
      }

      return {
        ...state,
        uiState: {
          ...state.uiState,
          formBuilder: {
            ...state.uiState.formBuilder,
            isOpen: true,
            currentForm: existingForm,
            selectedType: selectedType || null,
            formFields: formFields,
            isDirty: false,
          },
        },
      };
    }
    case "CLOSE_FORM_BUILDER":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          formBuilder: {
            ...state.uiState.formBuilder,
            isOpen: false,
            currentForm: null,
            selectedType: null,
            formFields: [],
            isDirty: false,
          },
        },
      };
    case "SET_FORM_BUILDER_CURRENT_FORM":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          formBuilder: {
            ...state.uiState.formBuilder,
            currentForm: action.payload,
            formFields: action.payload?.fields || [],
            isDirty: false,
          },
        },
      };
    case "ADD_FORM_FIELD": {
      // Ensure the field has all required properties with defaults
      const defaults = {
        type: "text",
        order: state.uiState.formBuilder.formFields.length,
        isCustom: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const completeField = {
        ...defaults,
        ...action.payload, // Payload overrides defaults
      };

      return {
        ...state,
        uiState: {
          ...state.uiState,
          formBuilder: {
            ...state.uiState.formBuilder,
            formFields: [
              ...state.uiState.formBuilder.formFields,
              completeField,
            ],
            isDirty: true,
          },
        },
      };
    }
    case "UPDATE_FORM_FIELD":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          formBuilder: {
            ...state.uiState.formBuilder,
            formFields: state.uiState.formBuilder.formFields.map((field) =>
              field.id === action.payload.id ? action.payload : field
            ),
            isDirty: true,
          },
        },
      };

    case "REMOVE_FORM_FIELD":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          formBuilder: {
            ...state.uiState.formBuilder,
            formFields: state.uiState.formBuilder.formFields.filter(
              (field) => field.id !== action.payload
            ),
            isDirty: true,
          },
        },
      };

    case "REORDER_FORM_FIELDS":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          formBuilder: {
            ...state.uiState.formBuilder,
            formFields: action.payload,
            isDirty: true,
          },
        },
      };

    case "SET_FORM_BUILDER_TYPE":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          formBuilder: {
            ...state.uiState.formBuilder,
            selectedType: action.payload,
          },
        },
      };

    case "SET_FORM_BUILDER_DIRTY":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          formBuilder: {
            ...state.uiState.formBuilder,
            isDirty: action.payload,
          },
        },
      };

    case "CLEAR_FORM_FIELDS":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          formBuilder: {
            ...state.uiState.formBuilder,
            formFields: [],
            isDirty: false,
          },
        },
      };

    case "LOAD_FORM_FIELDS":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          formBuilder: {
            ...state.uiState.formBuilder,
            formFields: action.payload,
            isDirty: false,
          },
        },
      };

    // Custom Field Management
    case "CREATE_CUSTOM_FIELD":
      console.log("🔧 Reducer - CREATE_CUSTOM_FIELD:", action.payload);
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          customFields: [...state.jiraState.customFields, action.payload],
        },
      };

    case "UPDATE_CUSTOM_FIELD":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          customFields: state.jiraState.customFields.map((field) =>
            field.id === action.payload.id ? action.payload : field
          ),
        },
      };

    case "DELETE_CUSTOM_FIELD":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          customFields: state.jiraState.customFields.filter(
            (field) => field.id !== action.payload
          ),
        },
      };

    case "ADD_AVAILABLE_FIELD_TYPE":
      console.log("🔧 Reducer - ADD_AVAILABLE_FIELD_TYPE:", action.payload);
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          availableFieldTypes: [
            ...state.jiraState.availableFieldTypes,
            action.payload,
          ],
        },
      };

    // Jira Actions - Pages
    case "SET_PAGES":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          pages: action.payload,
        },
      };

    case "ADD_PAGE":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          pages: [...state.jiraState.pages, action.payload],
        },
      };

    case "UPDATE_PAGE": {
      // Find the existing page
      const existingPage = state.jiraState.pages.find(
        (page) => page.id === action.payload.id
      );
      if (!existingPage) {
        console.error("Page not found for update:", action.payload.id);
        return state;
      }

      // Simple validation
      const title = action.payload.title || existingPage.title;
      if (!title || title.trim().length === 0) {
        console.error("Page title is required");
        return state;
      }

      // Simple parent validation if parent is being changed
      if (action.payload.parent !== undefined && action.payload.parent) {
        const parentExists = state.jiraState.pages.some(
          (page) => page.id === action.payload.parent?.id
        );
        if (!parentExists) {
          console.error("Parent page does not exist");
          return state;
        }

        if (action.payload.parent.projectId !== existingPage.projectId) {
          console.error("Parent page must belong to the same project");
          return state;
        }
      }

      // Extract mentions from updated content
      const content = action.payload.content || existingPage.content;
      const mentionRegex = /@([^<\s@]+)/g;
      const mentionMatches = content.match(mentionRegex) || [];
      const mentionNames = mentionMatches.map((match) =>
        match.substring(1).toLowerCase()
      );

      const mentionedUsers = state.jiraState.users.filter((user) =>
        mentionNames.some(
          (name) =>
            user.name.toLowerCase().includes(name) ||
            user.email.toLowerCase().includes(name)
        )
      );

      const updatedPage = {
        ...existingPage,
        ...action.payload,
        mentions: mentionedUsers,
        lastEditedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          pages: state.jiraState.pages.map((page) =>
            page.id === action.payload.id ? updatedPage : page
          ),
        },
      };
    }

    // Epics
    case "SET_EPICS":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          epics: action.payload,
        },
      };
    case "ADD_EPIC":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          epics: [...(state.jiraState.epics || []), action.payload],
        },
      };
    // case "UPDATE_EPIC":
    //   return {
    //     ...state,
    //     jiraState: {
    //       ...state.jiraState,
    //       epics: (state.jiraState.epics || []).map((epic) =>
    //         epic.id === action.payload.id ? action.payload : epic
    //       ),
    //     },
    //   };
    // case "DELETE_EPIC":
    //   return {
    //     ...state,
    //     jiraState: {
    //       ...state.jiraState,
    //       epics: (state.jiraState.epics || []).filter(
    //         (epic) => epic.id !== action.payload
    //       ),
    //       // Also remove epic association from all tickets
    //       tickets: state.jiraState.tickets.map((ticket) =>
    //         ticket.epicId === action.payload
    //           ? {
    //               ...ticket,
    //               epic: undefined,
    //               updatedAt: new Date().toISOString(),
    //             }
    //           : ticket
    //       ),
    //     },
    //   };
    // case "CREATE_EPIC": {
    //   const newEpic: Epic = {
    //     id: `EPC-${(state.jiraState.epics?.length || 0) + 1}`,
    //     name: action.payload.name,
    //     projectId: action.payload.projectId,
    //     createdAt: new Date().toISOString(),
    //     updatedAt: new Date().toISOString(),
    //     tickets: [],
    //   };
    //   return {
    //     ...state,
    //     jiraState: {
    //       ...state.jiraState,
    //       epics: [...(state.jiraState.epics || []), newEpic],
    //     },
    //   };
    // }
    case "ASSIGN_TICKET_TO_EPIC":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          tickets: state.jiraState.tickets.map((ticket) =>
            ticket.id === action.payload.ticketId
              ? {
                  ...ticket,
                  epic: (state.jiraState.epics || []).find(
                    (epic) => epic.id === action.payload.epicId
                  ),
                  updatedAt: new Date().toISOString(),
                }
              : ticket
          ),
        },
      };
    case "REMOVE_TICKET_FROM_EPIC":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          tickets: state.jiraState.tickets.map((ticket) =>
            ticket.id === action.payload.ticketId
              ? {
                  ...ticket,
                  epic: undefined,
                  updatedAt: new Date().toISOString(),
                }
              : ticket
          ),
        },
      };

    case "DELETE_PAGE":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          pages: state.jiraState.pages.filter(
            (page) => page.id !== action.payload
          ),
        },
      };

    case "CREATE_PAGE": {
      // Simple validation
      if (!action.payload.title || action.payload.title.trim().length === 0) {
        console.error("Page title is required");
        return state;
      }

      if (!action.payload.author || !action.payload.project) {
        console.error("Page author and project are required");
        return state;
      }

      // Simple parent validation
      if (action.payload.parent) {
        const parentExists = state.jiraState.pages.some(
          (page) => page.id === action.payload.parent?.id
        );
        if (!parentExists) {
          console.error("Parent page does not exist");
          return state;
        }

        if (action.payload.parent.projectId !== action.payload.project.id) {
          console.error("Parent page must belong to the same project");
          return state;
        }
      }

      // Extract mentions from content
      const content = action.payload.content || "";
      const mentionRegex = /@([^<\s@]+)/g;
      const mentionMatches = content.match(mentionRegex) || [];
      const mentionNames = mentionMatches.map((match) =>
        match.substring(1).toLowerCase()
      );

      const mentionedUsers = state.jiraState.users.filter((user) =>
        mentionNames.some(
          (name) =>
            user.name.toLowerCase().includes(name) ||
            user.email.toLowerCase().includes(name)
        )
      );

      // Simple ID generation
      const pageId = `PAGE-${Date.now()}-${Math.random()
        .toString(36)
        .substr(2, 9)}`;

      const newPage = {
        id: pageId,
        title: action.payload.title,
        content: content,
        status: action.payload.status || PageStatus.Draft,
        author: action.payload.author,
        projectId: action.payload.project.id,
        parent: action.payload.parent,
        template: action.payload.template,
        lastEditedBy: action.payload.author,
        lastEditedAt: new Date().toISOString(),
        isStarred: false,
        viewCount: 0,
        mentions: mentionedUsers,
        tags: action.payload.template ? [action.payload.template] : [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          pages: [...state.jiraState.pages, newPage],
        },
      };
    }

    case "PUBLISH_PAGE":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          pages: state.jiraState.pages.map((page) =>
            page.id === action.payload
              ? {
                  ...page,
                  status: PageStatus.Published,
                  updatedAt: new Date().toISOString(),
                }
              : page
          ),
        },
      };

    case "ARCHIVE_PAGE":
      return {
        ...state,
        jiraState: {
          ...state.jiraState,
          pages: state.jiraState.pages.map((page) =>
            page.id === action.payload
              ? {
                  ...page,
                  status: PageStatus.Archived,
                  updatedAt: new Date().toISOString(),
                }
              : page
          ),
        },
      };

    // Global Actions - State Management
    case "RESET_STATE":
      return initialState;
    case "SYNC_STATE":
      return action.payload;
    case "SET_PENDING_DELETE_PROJECT_ID":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          pendingDeleteProjectId: action.payload,
        },
      };
    case "SET_PENDING_ADD_PEOPLE_PROJECT_ID":
      return {
        ...state,
        uiState: {
          ...state.uiState,
          pendingAddPeopleProjectId: action.payload,
        },
      };
    default:
      console.warn("🚨 REDUCER: Unhandled action type:", (action as any).type);
      return state;
  }
};

export const useAppReducer = (initialState: AppState) => {
  const [state, baseDispatch] = React.useReducer(reducer, initialState);
  const { mutateAsync: createTicket } = useCreateTicketMutation();
  const { mutateAsync: createTeam } = useCreateTeamMutation();
  const { mutateAsync: createUser } = useCreateUserMutation();
  const { mutateAsync: updateUser } = useUpdateUserMutation();
  const { mutateAsync: deleteUser } = useDeleteUserMutation();
  const { mutateAsync: addMemberToTeam } = useAddMemberToTeamMutation();
  const { mutateAsync: deleteTeam } = useDeleteTeamMutation();
  const { mutateAsync: createProject } = useCreateProjectMutation();
  const { mutateAsync: addMemberToProject } = useAddMemberToProjectMutation();
  const { mutateAsync: removeMemberFromProject } =
    useRemoveMemberFromProjectMutation();
  const { mutateAsync: updateProject } = useUpdateProjectMutation();
  const { mutateAsync: deleteProject } = useDeleteProjectMutation();
  const { mutateAsync: updateProjectMemberRole } =
    useUpdateProjectMemberRoleMutation();

  const { mutateAsync: createBoard } = useCreateBoardMutation();
  const { mutateAsync: createBoardColumn } = useCreateBoardColumnMutation();
  const { mutateAsync: createBoardColumnsBatch } =
    useCreateBoardColumnsBatchMutation();
  const { mutateAsync: updateBoard } = useUpdateBoardMutation();
  const { mutateAsync: deleteBoard } = useDeleteBoardMutation();
  const { mutateAsync: updateBoardColumn } = useUpdateBoardColumnMutation();
  const { mutateAsync: deleteBoardColumn } = useDeleteBoardColumnMutation();
  const { mutateAsync: createEpicMutation } = useCreateEpicMutation();
  const { mutateAsync: updateEpicMutation } = useUpdateEpicMutation();
  const { mutateAsync: deleteEpicMutation } = useDeleteEpicMutation();
  const { mutateAsync: createSprint } = useCreateSprintMutation();
  const { mutateAsync: updateSprint } = useUpdateSprintMutation();
  const { mutateAsync: deleteSprint } = useDeleteSprintMutation();
  const { mutateAsync: startSprint } = useStartSprintMutation();
  const { mutateAsync: completeSprint } = useCompleteSprintMutation();
  const { mutateAsync: assignTicketToEpic } = useAssignTicketToEpicMutation();

  const dispatch = async (action: AppAction) => {
    switch (action.type) {
      case "CREATE_TICKET": {
        const {
          title,
          description,
          type,
          priority,
          assignee,
          reporter,
          projectId,
          boardId,
          sprintId,
          status,
          storyPoints,
          dueDate,
          startDate,
          labels,
          parentId,
        } = action.payload;

        // Extract and convert assignee ID
        const assigneeId = assignee
          ? typeof assignee.id === "number"
            ? assignee.id
            : parseInt(String(assignee.id).replace(/\D/g, "")) || undefined
          : undefined;

        // Extract and convert reporter ID
        const reporterId = reporter
          ? typeof reporter.id === "number"
            ? reporter.id
            : parseInt(String(reporter.id).replace(/\D/g, "")) || undefined
          : undefined;

        // Convert project ID to number
        const numericProjectId =
          typeof projectId === "number"
            ? projectId
            : parseInt(String(projectId).replace(/\D/g, "")) || 1;

        // Convert board ID to number
        const numericBoardId =
          typeof boardId === "number"
            ? boardId
            : parseInt(String(boardId).replace(/\D/g, "")) || 1;

        // Convert sprint ID to number if provided
        const numericSprintId = sprintId
          ? typeof sprintId === "number"
            ? sprintId
            : parseInt(String(sprintId).replace(/\D/g, "")) || undefined
          : undefined;

        const apiPayload = {
          title,
          description,
          type,
          priority: priority ?? TicketPriority.Medium,
          assignee_id: assigneeId,
          reporter_id: reporterId,
          project_id: numericProjectId,
          board_id: numericBoardId,
          sprint_id: numericSprintId,
          parent_id: parentId,
          story_points: storyPoints,
          due_date: dueDate,
          start_date: startDate,
          labelIds: labels?.map((l) => l.id),
          summary: "",
          status: status ?? StatusCategory.InProgress,
        };

        const createdTicket = await createTicket(apiPayload);
        /**
         * TODO
         * - Update parent ticket's subtasks array if this is a subtask through API
         *
         */
        return createdTicket; // Return the created ticket with its server-generated ID
      }
      case "ASSIGN_TICKET_TO_EPIC": {
        await assignTicketToEpic({
          id: action.payload.ticketId,
          epicId: action.payload.epicId,
        });
        break;
      }
      case "CREATE_TEAM":
        await createTeam({
          name: action.payload.name,
          description: action.payload.description,
          memberIds: action.payload.members?.map((m) => m.id),
          projectIds: action.payload.projects?.map((p) => p.id),
        });
        break;
      case "CREATE_USER":
        await createUser({
          name: action.payload.name,
          display_name: action.payload.name,
          email: action.payload.email,
          role: action.payload.role,
          avatar: action.payload.avatar,
        });
        break;
      case "ADD_MEMBER_TO_TEAM": {
        const { teamId, member } = action.payload;
        await addMemberToTeam({
          teamId,
          userId: member.id,
        });
        break;
      }
      case "DELETE_TEAM":
        await deleteTeam(action.payload);
        break;
      case "UPDATE_USER":
        await updateUser({
          id: action.payload.id,
          updates: {
            name: action.payload.name,
            role: action.payload.role,
            isActive: action.payload.isActive,
          },
        });
        break;
      case "DELETE_USER":
        await deleteUser(action.payload);
        break;
      case "UPDATE_USER_ROLE_IN_PROJECT": {
        const { projectId, userId, newRole } = action.payload;
        try {
          await updateProjectMemberRole({
            projectId,
            userId,
            role: newRole,
          });
        } catch (error) {
          console.error("Failed to update project member role via API:", error);
          throw error;
        }
        break;
      }
      case "CREATE_PROJECT": {
        const { name, key, description, category, lead, members } =
          action.payload;
        // Get the lead user ID
        const leadId = lead
          ? typeof lead.id === "number"
            ? lead.id
            : parseInt(String(lead.id).replace(/\D/g, "")) || 1
          : 1;
        // Get member IDs
        const memberIds = members?.map((m) =>
          typeof m.id === "number"
            ? m.id
            : parseInt(String(m.id).replace(/\D/g, "")) || 1
        ) || [leadId];

        try {
          const createdProject = await createProject({
            name,
            key,
            description,
            category,
            leadId,
            memberIds,
          });
          return createdProject; // Return the created project for navigation
        } catch (error) {
          console.error("Failed to create project via API:", error);
          throw error; // Re-throw so the component can handle the error
        }
      }
      case "ADD_MEMBER_TO_PROJECT": {
        const { projectId, member } = action.payload;
        try {
          const response = await addMemberToProject({
            projectId,
            userId: member.id,
            role: member.role?.toLowerCase() || "member",
          });
          // The mutation's onSuccess already invalidates the projects cache
          return response;
        } catch (error) {
          console.error("Failed to add member to project via API:", error);
          throw error; // Re-throw so the component can handle the error
        }
      }
      case "REMOVE_MEMBER_FROM_PROJECT": {
        const { projectId, memberId } = action.payload;
        try {
          await removeMemberFromProject({
            projectId,
            userId: memberId,
          });
          // The mutation's onSuccess already invalidates the projects cache
        } catch (error) {
          console.error("Failed to remove member from project via API:", error);
          throw error; // Re-throw so the component can handle the error
        }
        break;
      }
      case "UPDATE_PROJECT": {
        const project = action.payload;
        if (!project?.id) break;

        try {
          const response = await updateProject({
            projectId: project.id,
            name: project.name,
            description: project.description,
            access: project.access,
            category: project.category,
          });
          // The mutation's onSuccess already invalidates the projects cache
          return response;
        } catch (error) {
          console.error("Failed to update project via API:", error);
          throw error; // Re-throw so the component can handle the error
        }
      }
      case "DELETE_PROJECT": {
        const projectId = action.payload;
        if (!projectId) break;

        try {
          await deleteProject(projectId);
          // The mutation's onSuccess already invalidates the projects cache
        } catch (error) {
          console.error("Failed to delete project via API:", error);
          throw error; // Re-throw so the component can handle the error
        }
        break;
      }

      case "ADD_BOARD": {
        const board = action.payload;
        try {
          const newBoard = await createBoard({
            name: board.name,
            projectId: board.projectId,
            description: board.description,
            type: "scrum",
          });

          // Create default columns using batch endpoint with default colors
          const defaultColumns = [
            {
              name: "To Do",
              type: "todo",
              order: 1,
              color: DEFAULT_BOARD_COLUMN_COLORS[0],
              isDefault: false,
            },
            {
              name: "In Progress",
              type: "in-progress",
              order: 2,
              color: DEFAULT_BOARD_COLUMN_COLORS[1],
              isDefault: false,
            },
            {
              name: "Testing",
              type: "testing",
              order: 3,
              color: DEFAULT_BOARD_COLUMN_COLORS[2],
              isDefault: false,
            },
            {
              name: "Done",
              type: "done",
              order: 4,
              color: DEFAULT_BOARD_COLUMN_COLORS[3],
              isDefault: false,
            },
          ];

          await createBoardColumnsBatch({
            boardId: String(newBoard.id),
            columns: defaultColumns,
          });
        } catch (error) {
          console.error("Failed to lazily create board:", error);
        }
        break;
      }
      case "UPDATE_BOARD": {
        try {
          await updateBoard({
            id: action.payload.id,
            updates: {
              name: action.payload.name,
              description: action.payload.description,
            },
          });
        } catch (error) {
          console.error("Failed to update board via API:", error);
          throw error;
        }
        break;
      }
      case "DELETE_BOARD": {
        try {
          await deleteBoard(action.payload);
        } catch (error) {
          console.error("Failed to delete board via API:", error);
          throw error;
        }
        break;
      }
      case "CREATE_BOARD_COLUMN": {
        const { boardId, name, type, order, color, isDefault } = action.payload;
        try {
          await createBoardColumn({
            boardId,
            column: {
              name,
              type,
              order,
              color,
              isDefault: isDefault ?? false,
            },
          });
        } catch (error) {
          console.error("Failed to create board column via API:", error);
          throw error;
        }
        break;
      }
      case "UPDATE_BOARD_COLUMN": {
        const { boardId, updates, columnId } = action.payload;
        try {
          await updateBoardColumn({
            boardId,
            columnId,
            updates: {
              name: updates.name,
              color: updates.color,
              order: updates.order,
              isDefault: updates.isDefault,
            },
          });
        } catch (error) {
          console.error("Failed to update board column via API:", error);
          throw error;
        }
        break;
      }
      case "DELETE_BOARD_COLUMN": {
        const { boardId, columnId } = action.payload;
        try {
          await deleteBoardColumn({
            boardId,
            columnId,
          });
        } catch (error) {
          console.error("Failed to delete board column via API:", error);
          throw error;
        }
        break;
      }
      // Epics: centralize API mutations here
      case "CREATE_EPIC": {
        const { name, projectId, description } = action.payload as any;
        const reporterId =
          (state.jiraState.currentUser?.id || state.jiraState.users[0]?.id) ??
          "1";
        try {
          const createdEpic = await createEpicMutation({
            name,
            description,
            projectId,
            reporterId,
          });
          // Update local state with server epic (preserves server ID)
          return createdEpic;
        } catch (error) {
          console.error("Failed to create epic via API:", error);
          throw error;
        }
      }
      case "UPDATE_EPIC": {
        const { id, name, description, startDate, dueDate } =
          action.payload as any;
        if (!id) {
          break;
        }
        try {
          const updates: any = {};
          if (name !== undefined) updates.name = name;
          if (description !== undefined) updates.description = description;
          if (startDate !== undefined) updates.startDate = startDate;
          if (dueDate !== undefined) updates.dueDate = dueDate;

          const updatedEpic = await updateEpicMutation({ id, updates });
          // Reflect server response in state
          return updatedEpic;
        } catch (error) {
          console.error("Failed to update epic via API:", error);
          throw error;
        }
      }
      case "DELETE_EPIC": {
        const epicId = action.payload as any;
        try {
          await deleteEpicMutation(epicId);
          // Remove from local state after successful delete
          return;
        } catch (error) {
          console.error("Failed to delete epic via API:", error);
          throw error;
        }
      }
      // Sprints: centralized API mutations
      case "CREATE_SPRINT": {
        const { name, goal, startDate, endDate, board } = action.payload as any;
        try {
          const isNumericId = (val: any) => {
            const n = parseInt(String(val), 10);
            return Number.isFinite(n) && n > 0;
          };
          let targetBoardId: string | null = null;
          targetBoardId = String(parseInt(String(board.id), 10));
          // // Prefer a numeric board id from payload/currentBoard
          // if (board?.id && isNumericId(board.id)) {
          //   targetBoardId = String(parseInt(String(board.id), 10));
          // } else if (
          //   state.uiState.currentBoard?.id &&
          //   isNumericId(state.uiState.currentBoard.id)
          // ) {
          //   targetBoardId = String(
          //     parseInt(String(state.uiState.currentBoard.id), 10)
          //   );
          // } else {
          //   // Try to find an existing board for the current project that has a numeric id
          //   const projectId =
          //     board?.projectId ||
          //     state.uiState.currentProject?.id ||
          //     state.jiraState.projects[0]?.id;
          //   const existing = state.jiraState.boards.find(
          //     (b) => b.projectId === projectId && isNumericId(b.id)
          //   );
          //   if (existing) {
          //     targetBoardId = String(parseInt(String(existing.id), 10));
          //   } else if (projectId) {
          //     // Create a real board tied to the project so sprint creation can succeed
          //     const numericProjectId = isNumericId(projectId)
          //       ? String(parseInt(String(projectId), 10))
          //       : String(
          //           parseInt(String(state.jiraState.projects[0]?.id || 1), 10)
          //         );
          //     const newBoard = await createBoard({
          //       name: "Board",
          //       projectId: numericProjectId,
          //       description: "",
          //       type: "scrum",
          //     });
          //     // add new board to local state immediately so sprint appears without waiting for refetch

          //     targetBoardId = String(parseInt(String(newBoard.id), 10));
          //   }
          // }

          if (!targetBoardId)
            throw new Error("No board available to create sprint");

          const created = await createSprint({
            name,
            goal,
            startDate,
            endDate,
            boardId: targetBoardId,
          });
          // baseDispatch({ type: "ADD_SPRINT", payload: created });
          return created;
        } catch (error) {
          console.error("Failed to create sprint via API:", error);
          throw error;
        }
      }
      case "UPDATE_SPRINT": {
        const sprint = action.payload as Sprint;
        if (!sprint?.id) break;
        try {
          const updates: any = {};
          if (sprint.name !== undefined) updates.name = sprint.name;
          if (sprint.goal !== undefined) updates.goal = sprint.goal;
          if (sprint.startDate !== undefined)
            updates.startDate = sprint.startDate;
          if (sprint.endDate !== undefined) updates.endDate = sprint.endDate;
          if (sprint.status !== undefined) updates.status = sprint.status;
          const updated = await updateSprint({ id: sprint.id, updates });
          return updated;
        } catch (error) {
          console.error("Failed to update sprint via API:", error);
          throw error;
        }
      }
      case "DELETE_SPRINT": {
        const id = action.payload as string;
        if (!id) break;
        try {
          await deleteSprint(id);
        } catch (error) {
          // If an invalid, non-numeric id (e.g. UI temp id) is passed, skip throwing
          // so a subsequent dispatch with the real server id can proceed.
          console.warn(
            "Skipping DELETE_SPRINT API call due to invalid id:",
            id
          );
        }
        return;
      }
      case "START_SPRINT": {
        const id = action.payload as string;
        if (!id) break;
        try {
          await startSprint(id);
          return;
        } catch (error) {
          console.error("Failed to start sprint via API:", error);
          throw error;
        }
      }
      case "COMPLETE_SPRINT": {
        const id = action.payload as string;
        if (!id) break;
        try {
          await completeSprint(id);
          baseDispatch({ type: "COMPLETE_SPRINT", payload: id });
          return;
        } catch (error) {
          console.error("Failed to complete sprint via API:", error);
          throw error;
        }
      }
    }

    baseDispatch(action);
  };

  return { state, dispatch };
};

export { reducer as appReducer };
