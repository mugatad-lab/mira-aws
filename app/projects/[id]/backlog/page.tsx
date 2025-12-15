"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useParams, usePathname } from "next/navigation";
import {
  type Ticket,
  type Sprint,
  SprintStatus,
  TicketType,
  HistoryAction,
  type User,
  StatusCategory,
  TicketPriority,
} from "@/hooks/types";
import { X, Plus, AlertTriangle, MoreHorizontal } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { useAppState } from "@/hooks/use-app-state";
import BacklogView from "@/components/dashboard/backlog-view";
import TicketDetailsPane from "@/components/dashboard/ticket-details-pane";
import BacklogInsights from "@/components/dashboard/backlog-insights";
import { Button } from "@/components/ui/button";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

// Helper function to format field values for history display
const formatValueForHistory = (value: any, field: string): string => {
  switch (field) {
    case "assignee":
    case "reporter":
      if (typeof value === "object" && value.name) {
        return value.name;
      }
      return value ? String(value) : "None";
    case "type":
      return value ? String(value) : "";
    case "priority":
      return value ? String(value) : "";
    case "status":
      return value ? String(value) : "";
    case "title":
    case "description":
      return value ? String(value) : "";
    case "epic":
      if (typeof value === "object" && value.name) {
        return value.name;
      }
      return value ? String(value) : "None";
    case "sprint":
      if (typeof value === "object" && value.name) {
        return value.name;
      }
      return value ? String(value) : "None";
    case "teams":
      if (Array.isArray(value) && value.length > 0) {
        return value
          .map((team) => (typeof team === "object" ? team.name : String(team)))
          .join(", ");
      }
      return value && (!Array.isArray(value) || value.length > 0)
        ? String(value)
        : "None";
    case "labels":
      if (Array.isArray(value) && value.length > 0) {
        return value.join(", ");
      }
      return value && (!Array.isArray(value) || value.length > 0)
        ? String(value)
        : "None";
    case "storyPoints":
      return value ? String(value) : "None";
    case "dueDate":
    case "startDate":
      if (value) {
        try {
          return new Date(value).toLocaleDateString();
        } catch {
          return String(value);
        }
      }
      return "None";
    default:
      return value ? String(value) : "None";
  }
};

// Helper function to determine history action based on field and change
const getHistoryAction = (
  field: string,
  oldValue: any,
  newValue: any
): HistoryAction => {
  switch (field) {
    case "status":
      return HistoryAction.CHANGE_STATUS;
    case "priority":
      return HistoryAction.CHANGE_PRIORITY;
    case "type":
      return HistoryAction.CHANGE_TYPE;
    case "assignee":
      return newValue ? HistoryAction.ASSIGN : HistoryAction.UNASSIGN;
    case "epic":
      return newValue ? HistoryAction.SET_EPIC : HistoryAction.REMOVE_EPIC;
    case "sprint":
      return newValue
        ? HistoryAction.ADD_TO_SPRINT
        : HistoryAction.REMOVE_FROM_SPRINT;
    case "dueDate":
      return newValue
        ? HistoryAction.SET_DUE_DATE
        : HistoryAction.REMOVE_DUE_DATE;
    case "startDate":
      return newValue
        ? HistoryAction.SET_START_DATE
        : HistoryAction.REMOVE_START_DATE;
    case "teams":
      // Determine if teams were added or removed
      const oldTeams = Array.isArray(oldValue) ? oldValue : [];
      const newTeams = Array.isArray(newValue) ? newValue : [];
      if (newTeams.length > oldTeams.length) {
        return HistoryAction.ADD_MEMBER;
      } else if (newTeams.length < oldTeams.length) {
        return HistoryAction.REMOVE_MEMBER;
      }
      return HistoryAction.UPDATE;
    default:
      return HistoryAction.UPDATE;
  }
};

export default function BacklogPage() {
  // Get project ID from URL params using client-side hook
  const routeParams = useParams<{ id: string }>();
  const projectId = routeParams?.id as string;
  const pathname = usePathname();

  const { state, dispatch } = useAppState();
  const project =
    state.jiraState.projects.find((p) => p.id === projectId) || null;
  const isLoading = state.uiState.loading.tickets;
  const showEpicPanel = !!state.uiState.epicPanelVisible;

  // Build epic names from state.jiraState.epics scoped to current project
  const epicLabelSet = useMemo(() => {
    const set = new Set<string>();
    (state.jiraState.epics || [])
      .filter((e) => e.projectId === projectId)
      .forEach((e) => set.add(e.name));
    return set;
  }, [state.jiraState.epics, projectId]);

  // Build epic stats for panel
  const epicStats = useMemo(() => {
    const projectTickets = state.jiraState.tickets.filter(
      (t) => t.projectId === projectId && !t.isArchived
    );
    const map = new Map<string, { count: number; done: number }>();
    // initialize from epics so zero-ticket epics show
    epicLabelSet.forEach((name) => map.set(name, { count: 0, done: 0 }));
    projectTickets.forEach((t) => {
      const epic = t.epicId
        ? state.jiraState.epics?.find((e) => e.id === t.epicId)
        : null;
      const name = epic?.name;
      if (!name) return;
      const cur = map.get(name) || { count: 0, done: 0 };
      cur.count += 1;
      if (String(t.status).toLowerCase() === "done") cur.done += 1;
      map.set(name, cur);
    });
    return Array.from(map.entries());
  }, [state.jiraState.tickets, projectId, epicLabelSet]);
  const selectedEpics: string[] = (state.uiState.filters.selectedEpics ||
    []) as string[];
  const toggleEpicSelection = (name: string) => {
    const k = name === "No epic" ? "NO_EPIC" : name;
    const next = new Set(selectedEpics);
    if (next.has(k)) next.delete(k);
    else next.add(k);
    dispatch({ type: "SET_SELECTED_EPICS", payload: Array.from(next) });
  };
  // Create-epic inline input state
  const [creatingEpic, setCreatingEpic] = useState(false);
  const [newEpicName, setNewEpicName] = useState("");
  const handleCreateEpic = () => setCreatingEpic(true);
  const commitCreateEpic = () => {
    const name = newEpicName.trim();
    if (!name) return;
    // Create an Epic tied to the current project
    if (project) {
      dispatch({
        type: "CREATE_EPIC",
        payload: { name, projectId: project.id },
      });
    }
    setNewEpicName("");
    setCreatingEpic(false);
  };

  // Edit Epic modal state
  const [editEpicOpen, setEditEpicOpen] = useState(false);
  const [editingEpicId, setEditingEpicId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editStartDate, setEditStartDate] = useState("");
  const [editDueDate, setEditDueDate] = useState("");

  const openEditEpic = (epicId: string) => {
    const epic = (state.jiraState.epics || []).find((e) => e.id === epicId);
    if (!epic) return;
    setEditingEpicId(epic.id);
    setEditName(epic.name || "");
    setEditDescription(epic.description || "");
    setEditStartDate(epic.startDate ? epic.startDate.split("T")[0] : "");
    setEditDueDate(epic.dueDate ? epic.dueDate.split("T")[0] : "");
    setEditEpicOpen(true);
  };

  const saveEditedEpic = () => {
    if (!editingEpicId) return;
    const epic = (state.jiraState.epics || []).find(
      (e) => e.id === editingEpicId
    );
    if (!epic) return;

    const toISO = (d: string) => (d ? new Date(d).toISOString() : undefined);
    const updates = {
      name: editName || undefined,
      description: editDescription || undefined,
      startDate: toISO(editStartDate),
      dueDate: toISO(editDueDate),
    };

    // updateEpicMutation.mutate({ id: editingEpicId, updates });

    // Optimistic UI update
    dispatch({
      type: "UPDATE_EPIC",
      payload: {
        ...epic,
        name: editName,
        description: editDescription || undefined,
        startDate: updates.startDate,
        dueDate: updates.dueDate,
        updatedAt: new Date().toISOString(),
      },
    });

    setEditEpicOpen(false);
    setEditingEpicId(null);
  };

  const deleteEpic = (epicId: string) => {
    const epic = (state.jiraState.epics || []).find((e) => e.id === epicId);
    if (!epic) return;
    const ok = window.confirm(
      `Delete epic "${epic.name}"? This cannot be undone.`
    );
    if (!ok) return;
    // deleteEpicMutation.mutate(epicId);
    dispatch({ type: "DELETE_EPIC", payload: epicId });
  };

  // Local state for sprint assignments only (performance optimization)
  const [localSprintAssignments, setLocalSprintAssignments] = useState<
    Map<string, string | undefined>
  >(new Map());
  const [insightsOpen, setInsightsOpen] = useState(false);

  // Delete confirmation state
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [ticketsToDelete, setTicketsToDelete] = useState<string[]>([]);
  const [deleteConfirmation, setDeleteConfirmation] = useState("");

  useEffect(() => {
    const openHandler = () => setInsightsOpen(true);
    const closeHandler = () => setInsightsOpen(false);
    window.addEventListener(
      "open-backlog-insights",
      openHandler as EventListener
    );
    window.addEventListener(
      "close-backlog-insights",
      closeHandler as EventListener
    );
    return () => {
      window.removeEventListener(
        "open-backlog-insights",
        openHandler as EventListener
      );
      window.removeEventListener(
        "close-backlog-insights",
        closeHandler as EventListener
      );
    };
  }, []);

  // Simplified filtering - direct and immediate
  const tickets = useMemo(() => {
    console.log("🔄 FILTERING TICKETS");

    // Step 1: Get base tickets for this project
    const baseTickets = state.jiraState.tickets.filter(
      (t) => t.projectId === projectId && !t.isArchived
    );
    console.log("📊 Base tickets:", baseTickets.length);

    // Step 2: Apply all filters including search
    const {
      selectedPriorities,
      selectedAssignees,
      selectedTypes,
      selectedStatuses,
      selectedEpics = [],
    } = state.uiState.filters as any;
    const searchTerm = state.uiState.search.searchQuery.toLowerCase().trim();

    console.log("🔍 Search term:", `"${searchTerm}"`);

    const filtered = baseTickets.filter((ticket) => {
      // Exclude subtasks from showing as individual tickets in backlog
      if (ticket.type === TicketType.Subtask || ticket.parentId) {
        return false;
      }

      // Priority filter
      if (
        selectedPriorities.length > 0 &&
        !selectedPriorities.includes(ticket.priority)
      ) {
        return false;
      }

      // Type filter
      if (selectedTypes.length > 0 && !selectedTypes.includes(ticket.type)) {
        return false;
      }

      // Status filter
      if (
        selectedStatuses.length > 0 &&
        !selectedStatuses.includes(ticket.status)
      ) {
        return false;
      }

      // Assignee filter
      if (
        selectedAssignees.length > 0 &&
        (!ticket.assignee || !selectedAssignees.includes(ticket.assignee.id))
      ) {
        return false;
      }

      // Epic filter
      if (selectedEpics.length > 0) {
        const epicNames = new Set(selectedEpics);
        const epic = ticket.epicId
          ? state.jiraState.epics?.find((e) => e.id === ticket.epicId)
          : null;
        const ticketEpicName = epic?.name || "NO_EPIC";
        if (!epicNames.has(ticketEpicName)) return false;
      }

      // SEARCH FILTER - Search by both title and ticket ID
      if (searchTerm) {
        const titleLower = ticket.title.toLowerCase();
        const idLower = ticket.id.toLowerCase();
        const matches =
          titleLower.includes(searchTerm) || idLower.includes(searchTerm);
        if (!matches) {
          console.log("❌ SEARCH REJECT:", ticket.title);
          return false;
        }
        console.log("✅ SEARCH MATCH:", ticket.title);
      }

      return true;
    });

    console.log("🎯 FINAL RESULT:", {
      filtered: filtered.length,
      searchTerm,
      titles: filtered.map((t) => t.title),
    });

    // Only override the sprint if the ticket has NOT yet been persisted with a sprint.
    // This ensures we don’t keep showing stale sprint references after the ticket has
    // been moved between sprints and the change has already been written to global state.
    return filtered.map((ticket) => {
      const localSprintId = localSprintAssignments.get(ticket.id);
      if (localSprintId !== undefined) {
        return { ...ticket, sprintId: localSprintId };
      }
      return ticket;
    });
  }, [
    state.jiraState.tickets,
    projectId,
    state.uiState.filters.selectedPriorities,
    state.uiState.filters.selectedAssignees,
    state.uiState.filters.selectedTypes,
    state.uiState.filters.selectedStatuses,
    (state.uiState.filters as any).selectedEpics,
    state.uiState.search.searchQuery,
    localSprintAssignments,
  ]);

  // State for selected ticket
  const selectedTicket = state.uiState.selectedTicket;

  // Optimized ticket update handler with history tracking
  const handleTicketUpdate = useCallback(
    (updatedTicket: Partial<Ticket>) => {
      if (!updatedTicket.id) return;

      // Get the original ticket for comparison
      const originalTicket = state.jiraState.tickets.find(
        (t: any) => t.id === updatedTicket.id
      );
      if (!originalTicket) return;

      // Get current user for history tracking
      const currentUser = state.jiraState.users[0];
      if (!currentUser) return;

      // Handle sprint assignment changes locally for performance
      if ("sprintId" in updatedTicket) {
        setLocalSprintAssignments((prev) => {
          const newMap = new Map(prev);
          newMap.set(updatedTicket.id!, updatedTicket.sprintId);
          return newMap;
        });
      }

      // Keep the details pane in sync
      if (selectedTicket?.id === updatedTicket.id) {
        dispatch({
          type: "SET_SELECTED_TICKET",
          payload: selectedTicket
            ? { ...selectedTicket, ...updatedTicket }
            : null,
        });
      }

      // Update global state (for persistence)
      const fullUpdatedTicket = {
        ...originalTicket,
        ...updatedTicket,
      } as Ticket;
      dispatch({
        type: "UPDATE_TICKET",
        payload: fullUpdatedTicket,
      });

      // Add history items for each changed field
      Object.keys(updatedTicket).forEach((field) => {
        // Skip id and timestamps from history tracking
        if (field === "id" || field === "createdAt" || field === "updatedAt") {
          return;
        }

        const oldValue = (originalTicket as any)[field];
        const newValue = (updatedTicket as any)[field];

        // Skip if values are the same (no actual change)
        if (JSON.stringify(oldValue) === JSON.stringify(newValue)) {
          return;
        }

        const oldValueFormatted = formatValueForHistory(oldValue, field);
        const newValueFormatted = formatValueForHistory(newValue, field);

        // Only add history if there's a meaningful change
        if (oldValueFormatted !== newValueFormatted) {
          const action = getHistoryAction(field, oldValue, newValue);

          dispatch({
            type: "ADD_HISTORY_ITEM",
            payload: {
              author: currentUser,
              action: action,
              field: field,
              oldValue: oldValueFormatted,
              newValue: newValueFormatted,
              ticket: fullUpdatedTicket,
            },
          });
        }
      });
    },
    [
      selectedTicket?.id,
      state.jiraState.tickets,
      state.jiraState.users,
      dispatch,
    ]
  );

  const handleTicketClick = (ticket: Ticket | null) => {
    if (ticket) {
      dispatch({ type: "SET_SELECTED_TICKET", payload: ticket });
    }
  };

  const handleStatusChange = useCallback(
    (ticketId: string, newStatus: Ticket["status"]) => {
      // Get the original ticket for comparison
      const originalTicket = state.jiraState.tickets.find(
        (t: any) => t.id === ticketId
      );
      if (!originalTicket) return;

      // Get current user for history tracking
      const currentUser = state.jiraState.users[0];

      // Update selected ticket if needed
      if (selectedTicket?.id === ticketId) {
        dispatch({
          type: "SET_SELECTED_TICKET",
          payload: selectedTicket
            ? { ...selectedTicket, status: newStatus }
            : null,
        });
      }

      // Update global state directly (no local state management needed for status)
      dispatch({
        type: "CHANGE_TICKET_STATUS",
        payload: { ticketId, status: newStatus },
      });

      // Add history item for status change if user is available and status actually changed
      if (currentUser && originalTicket.status !== newStatus) {
        const oldValueFormatted = formatValueForHistory(
          originalTicket.status,
          "status"
        );
        const newValueFormatted = formatValueForHistory(newStatus, "status");

        const updatedTicket = { ...originalTicket, status: newStatus };

        dispatch({
          type: "ADD_HISTORY_ITEM",
          payload: {
            author: currentUser,
            action: HistoryAction.CHANGE_STATUS,
            field: "status",
            oldValue: oldValueFormatted,
            newValue: newValueFormatted,
            ticket: updatedTicket as Ticket,
          },
        });
      }
    },
    [
      selectedTicket?.id,
      state.jiraState.tickets,
      state.jiraState.users,
      dispatch,
    ]
  );

  const handleTicketDelete = useCallback((ticketIds: string[]) => {
    setTicketsToDelete(ticketIds);
    setShowDeleteDialog(true);
  }, []);

  const confirmDeleteTickets = () => {
    if (deleteConfirmation === "delete" && ticketsToDelete.length > 0) {
      // Clear local sprint assignments for deleted tickets
      setLocalSprintAssignments((prev) => {
        const newMap = new Map(prev);
        ticketsToDelete.forEach((id) => newMap.delete(id));
        return newMap;
      });

      // Clear selected ticket if it's being deleted
      if (selectedTicket && ticketsToDelete.includes(selectedTicket.id)) {
        dispatch({ type: "SET_SELECTED_TICKET", payload: null });
      }

      // Dispatch delete actions to global state and record history
      const author = state.jiraState.users[0];
      ticketsToDelete.forEach((ticketId) => {
        const t = state.jiraState.tickets.find((tt) => tt.id === ticketId);
        if (author && t) {
          dispatch({
            type: "ADD_HISTORY_ITEM",
            payload: {
              author: author as any,
              action: "DELETE" as any,
              field: "ticket",
              oldValue: t.title,
              ticket: t as any,
            },
          });
        }
        dispatch({ type: "DELETE_TICKET", payload: ticketId });
      });

      // Reset state
      setShowDeleteDialog(false);
      setTicketsToDelete([]);
      setDeleteConfirmation("");

      // Notify backlog view to clear selection so the toolbar closes
      try {
        window.dispatchEvent(new Event("clear-backlog-selection"));
      } catch {}
    }
  };

  const handleTicketCreate = useCallback(
    async (title: string, type: TicketType, containerId: string) => {
      try {
        const projectBoard = project
          ? state.jiraState.boards.find((b) => b.projectId === project.id)
          : state.jiraState.boards[0];

        // Determine sprint assignment
        let sprintId: string | undefined = undefined;
        if (containerId !== "backlog") {
          const foundSprint = state.jiraState.sprints.find(
            (s) => s.id === containerId
          );
          if (foundSprint) {
            sprintId = foundSprint.id;
          }
        }

        const normalizedType = type || TicketType.Task;

        // Dispatch CREATE_TICKET with camelCase fields
        const createdTicket = (await dispatch({
          type: "CREATE_TICKET",
          payload: {
            title,
            description: "",
            type: normalizedType,
            status: StatusCategory.Backlog,
            priority: TicketPriority.Medium,
            assignee: undefined,
            reporter: state.jiraState.currentUser,
            projectId: project?.id || state.jiraState.projects[0]?.id,
            boardId: projectBoard?.id || state.jiraState.boards[0]?.id,
            sprintId: sprintId,
          },
        })) as any;

        // Store sprint assignment locally for immediate UI update if needed
        if (createdTicket?.id && sprintId) {
          setLocalSprintAssignments((prev) => {
            const newMap = new Map(prev);
            newMap.set(createdTicket.id, sprintId);
            return newMap;
          });
        }

        // If this is an epic, also create it via API
        if (normalizedType === TicketType.Epic && createdTicket?.id) {
          dispatch({
            type: "CREATE_EPIC",
            payload: {
              name: title,
              projectId: project?.id || state.jiraState.projects[0]?.id,
            },
          });
        }

        // Record history for creation so Summary → Recent activity shows "created" instead of "updated"
        const currentUser = state.jiraState.users[0];
        if (currentUser) {
          dispatch({
            type: "ADD_HISTORY_ITEM",
            payload: {
              author: currentUser as any,
              action: "CREATE" as any,
              field: normalizedType === TicketType.Epic ? "epic" : "ticket",
              newValue: createdTicket.title,
              ticket: createdTicket as any,
            },
          });
        }
      } catch (error) {
        console.error("Failed to create ticket:", error);
      }
    },
    [
      project,
      state.jiraState.sprints,
      state.jiraState.boards,
      state.jiraState.currentUser,
      state.jiraState.projects,
      dispatch,
    ]
  );

  // Show loading state
  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        Loading project tickets...
      </div>
    );
  }

  return (
    <div className="flex flex-1 overflow-hidden bg-jira-primary p-4">
      {/* Epic side panel */}
      {showEpicPanel && (
        <aside className="hidden md:block w-80 mr-4 mt-4">
          <div className="bg-white rounded-md border border-gray-200 shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b">
              <div className="text-base font-semibold">Epic</div>
              <button
                className="h-6 w-6 flex items-center justify-center"
                onClick={() =>
                  dispatch({ type: "SET_EPIC_PANEL_VISIBLE", payload: false })
                }
                aria-label="Close epic panel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="px-4 py-3 space-y-3">
              {/* No epic */}
              <div
                className={`rounded-md border p-2 cursor-pointer ${
                  selectedEpics.includes("NO_EPIC")
                    ? "border-blue-500 bg-blue-50"
                    : "border-transparent hover:bg-neutral-50"
                }`}
                onClick={() => toggleEpicSelection("No epic")}
              >
                <div className="flex items-center gap-2">
                  <Checkbox
                    checked={selectedEpics.includes("NO_EPIC")}
                    onCheckedChange={() => {}}
                  />
                  <div className="text-sm">No epic</div>
                </div>
              </div>

              {/* Epic list */}
              {epicStats.length === 0 ? (
                <div className="mt-6 text-sm text-gray-600 flex flex-col items-center text-center py-8">
                  <div className="w-24 h-24 rounded-lg bg-blue-100 flex items-center justify-center mb-3">
                    🛠️
                  </div>
                  <div>Plan and prioritize large chunks of work.</div>
                  <div>
                    Create your first epic to start capturing and breaking down
                    work for your team.
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {epicStats.map(([name, stats]) => {
                    const pct =
                      stats.count > 0
                        ? Math.round((100 * stats.done) / stats.count)
                        : 0;
                    const active = selectedEpics.includes(name);
                    const epicObj = (state.jiraState.epics || []).find(
                      (e) => e.name === name && e.projectId === projectId
                    );
                    return (
                      <div
                        key={name}
                        className={`rounded-md border p-2 cursor-pointer ${
                          active
                            ? "border-blue-500 bg-blue-50"
                            : "border-transparent hover:bg-neutral-50"
                        }`}
                        onClick={() => toggleEpicSelection(name)}
                      >
                        <div className="flex items-center gap-2 justify-between">
                          <div className="flex items-center gap-2">
                            <div
                              className={`w-6 h-6 rounded-md ${
                                active ? "bg-purple-500" : "bg-purple-300"
                              }`}
                            />
                            <div className="text-sm capitalize">
                              {name.toLowerCase()}
                            </div>
                          </div>
                          {epicObj && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <button
                                  className="h-6 w-6 flex items-center justify-center rounded hover:bg-gray-100"
                                  onClick={(e) => e.stopPropagation()}
                                  aria-label="Epic options"
                                >
                                  <MoreHorizontal className="w-4 h-4 text-gray-600" />
                                </button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent
                                className="w-56 bg-white border-gray-200 shadow-lg"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <DropdownMenuItem
                                  onClick={() => openEditEpic(epicObj.id)}
                                >
                                  Edit epic
                                </DropdownMenuItem>
                                <DropdownMenuSeparator className="bg-gray-200" />
                                <DropdownMenuItem
                                  className="text-red-600 hover:bg-red-50"
                                  onClick={() => deleteEpic(epicObj.id)}
                                >
                                  Delete epic
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </div>
                        <div className="mt-2 h-2 bg-gray-200 rounded">
                          <div
                            className="h-2 bg-blue-600 rounded"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Create epic */}
              {!creatingEpic ? (
                <button
                  className="mt-2 px-1 flex items-center gap-2 text-blue-600 text-base"
                  type="button"
                  onClick={handleCreateEpic}
                >
                  <Plus className="w-4 h-4" />
                  <span>Create epic</span>
                </button>
              ) : (
                <div className="mt-2">
                  <Input
                    autoFocus
                    placeholder="What will the epic be called?"
                    value={newEpicName}
                    onChange={(e) => setNewEpicName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") commitCreateEpic();
                      if (e.key === "Escape") {
                        setCreatingEpic(false);
                        setNewEpicName("");
                      }
                    }}
                  />
                </div>
              )}
            </div>
          </div>
        </aside>
      )}
      {/* Backlog View */}
      <BacklogView
        backlogItems={tickets}
        onTicketClick={handleTicketClick}
        selectedTicketId={selectedTicket?.id}
        onStatusChange={handleStatusChange}
        onTicketCreate={handleTicketCreate}
        onUpdateTicket={handleTicketUpdate}
        onDeleteTickets={handleTicketDelete}
        epicOptions={[...Array.from(epicLabelSet)]}
        onSetTicketEpic={(ticketId, epicName) => {
          const t = state.jiraState.tickets.find((tt) => tt.id === ticketId);
          if (!t) return;
          const epic = epicName
            ? (state.jiraState.epics || []).find(
                (e) => e.name === epicName && e.projectId === projectId
              ) || null
            : null;
          // Use handleTicketUpdate to get automatic history tracking
          handleTicketUpdate({ id: ticketId, epicId: epic?.id });
        }}
      />
      {/* Details Pane */}
      {selectedTicket && (
        <TicketDetailsPane
          key={pathname}
          ticket={selectedTicket}
          onClose={() => {
            dispatch({ type: "SET_SELECTED_TICKET", payload: null });
            dispatch({
              type: "SET_MODAL_OPEN",
              payload: { modal: "editTicket", isOpen: false },
            });
          }}
          onUpdate={handleTicketUpdate}
        />
      )}
      {/* Insights Pane */}
      {insightsOpen && (
        <div className="w-[420px] max-w-[420px] min-w-[320px] bg-white border-l border-border-primary h-full overflow-y-auto">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border-primary">
            <div className="text-sm font-medium">Backlog insights</div>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 p-0"
              onClick={() => setInsightsOpen(false)}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
          <div className="p-4">
            <BacklogInsights onClose={() => setInsightsOpen(false)} />
          </div>
        </div>
      )}

      {/* Edit Epic Modal */}
      <Dialog open={editEpicOpen} onOpenChange={setEditEpicOpen}>
        <DialogContent className="sm:max-w-[520px] bg-white">
          <DialogTitle className="text-lg font-semibold text-gray-900">
            Edit Epic
          </DialogTitle>
          <div className="space-y-4 pt-2">
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1 block">
                Name
              </label>
              <Input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1 block">
                Description
              </label>
              <Textarea
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                rows={4}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1 block">
                  Start date
                </label>
                <Input
                  type="date"
                  value={editStartDate}
                  onChange={(e) => setEditStartDate(e.target.value)}
                />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1 block">
                  Due date
                </label>
                <Input
                  type="date"
                  value={editDueDate}
                  onChange={(e) => setEditDueDate(e.target.value)}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setEditEpicOpen(false)}>
                Cancel
              </Button>
              <Button onClick={saveEditedEpic}>Save</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent className="sm:max-w-md z-[9999] bg-white border-2 border-gray-200 shadow-2xl">
          <DialogTitle className="flex items-center space-x-2 text-gray-900 font-semibold">
            <div className="w-6 h-6 bg-red-100 rounded-full flex items-center justify-center">
              <AlertTriangle className="w-4 h-4 text-red-600" />
            </div>
            <span>
              Delete{" "}
              {ticketsToDelete.length === 1
                ? "ticket"
                : `${ticketsToDelete.length} tickets`}
              ?
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setShowDeleteDialog(false);
                setDeleteConfirmation("");
                setTicketsToDelete([]);
              }}
              className="ml-auto h-6 w-6 p-0"
            >
              <X className="w-4 h-4" />
            </Button>
          </DialogTitle>

          <div className="space-y-4 pt-4">
            <div className="text-sm text-gray-600">
              This action cannot be undone.{" "}
              {ticketsToDelete.length === 1 ? "The ticket" : "These tickets"}{" "}
              will be permanently deleted.
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-gray-900">
                Type <span className="font-bold">delete</span> to continue
              </p>
              <Input
                value={deleteConfirmation}
                onChange={(e) => setDeleteConfirmation(e.target.value)}
                placeholder="Type 'delete' here..."
                className="w-full border-2 border-red-200 focus:border-red-500"
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === "Enter" && deleteConfirmation === "delete") {
                    confirmDeleteTickets();
                  }
                }}
              />
            </div>

            <div className="flex justify-end space-x-2 pt-4">
              <Button
                variant="outline"
                onClick={() => {
                  setShowDeleteDialog(false);
                  setDeleteConfirmation("");
                  setTicketsToDelete([]);
                }}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={confirmDeleteTickets}
                disabled={deleteConfirmation !== "delete"}
              >
                Delete {ticketsToDelete.length === 1 ? "Ticket" : "Tickets"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
