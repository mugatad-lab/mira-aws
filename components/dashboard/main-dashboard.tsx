"use client";

import React, { useState, type DragEvent, useMemo, useEffect } from "react";
import {
  type Ticket,
  type Sprint,
  TicketType,
  TicketPriority,
  StatusCategory,
  SprintStatus,
} from "@/hooks/types";
import { useAppState } from "@/hooks/use-app-state";
import ProjectHeader from "./project-header";
import BoardControls from "./board-controls";
import KanbanBoard from "./kanban-board";
import TicketModalRTK from "../ticket/ticket-modal-rtk";
import CreateTicketModal from "../ticket/create-ticket-modal";
import CloneTicketModal from "../ticket/clone-ticket-modal";
import { usePathname } from "next/navigation";
import { FilterState } from "./filter-modal";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AlertTriangle, X } from "lucide-react";
import {
  getUserRoleInProject,
  canUserEditTickets,
  canUserCreateTickets,
  canUserDragDropTickets,
  canUserMoveTickets,
} from "@/lib/utils/access-control";

export default function MainDashboard() {
  const sprintStartTime = (sprint: Sprint) =>
    sprint.startDate
      ? new Date(sprint.startDate).getTime()
      : Number.NEGATIVE_INFINITY;
  const sprintCreatedTime = (sprint: Sprint) =>
    sprint.createdAt
      ? new Date(sprint.createdAt).getTime()
      : Number.NEGATIVE_INFINITY;
  // Use the new appReducer directly
  const { state, dispatch } = useAppState();
  const { tickets, boards } = state.jiraState;
  const pathname = usePathname();

  // Get current user and their role in this project
  const currentUser = state.jiraState.users[0]; // In a real app, this would come from auth
  const currentProject = state.uiState.currentProject;
  const uiSelectedBoard = state.uiState.currentBoard;
  const userRole =
    currentProject && currentUser
      ? getUserRoleInProject(currentProject, currentUser.id)
      : null;

  // Check permissions
  const canEdit = userRole ? canUserEditTickets(userRole) : false;
  const baseCanCreate = userRole ? canUserCreateTickets(userRole) : false;
  const canDragDrop = userRole ? canUserDragDropTickets(userRole) : false;
  const canMoveTickets = userRole ? canUserMoveTickets(userRole) : false;

  // Determine route context
  const isBoardOrBacklogRoute = Boolean(
    pathname?.includes("/board") || pathname?.includes("/backlog")
  );

  // Resolve current project id from context or URL
  const currentProjectIdFromState = state.uiState.currentProject?.id;
  const currentProjectIdFromPath = React.useMemo(() => {
    if (!pathname) return undefined;
    const parts = pathname.split("/");
    const idx = parts.indexOf("projects");
    if (idx >= 0 && parts.length > idx + 1) return parts[idx + 1];
    return undefined;
  }, [pathname]);
  const currentProjectId =
    currentProjectIdFromState || currentProjectIdFromPath;

  // Base tickets filtered by current project when applicable
  const globalTickets = state.jiraState.tickets;

  const projectScopedTickets = useMemo(() => {
    if (!currentProjectId) return globalTickets.filter((t) => !t.isArchived);
    return globalTickets.filter(
      (t) => t.projectId === currentProjectId && !t.isArchived
    );
  }, [globalTickets, currentProjectId]);

  // Local state for ticket reordering and newly created tickets
  const [localTickets, setLocalTickets] = useState<Ticket[]>([]);
  const [newlyCreatedTickets, setNewlyCreatedTickets] = useState<Ticket[]>([]);

  // Use API tickets as base, but allow local modifications for reordering and include newly created tickets
  // Filter out any duplicates that might exist in both arrays
  const apiTicketsSet = new Set(
    (localTickets.length > 0 ? localTickets : projectScopedTickets).map(
      (t: Ticket) => t.id
    )
  );
  const uniqueNewTickets = newlyCreatedTickets.filter(
    (ticket) => !apiTicketsSet.has(ticket.id)
  );
  const allTickets = [
    ...(globalTickets.length > 0 ? globalTickets : projectScopedTickets),
    ...uniqueNewTickets,
  ];

  // Debug logging to track ticket counts
  React.useEffect(() => {
    console.log("Ticket counts:", {
      apiTickets: globalTickets.length,
      localTickets: localTickets.length,
      newlyCreatedTickets: newlyCreatedTickets.length,
      uniqueNewTickets: uniqueNewTickets.length,
      totalTickets: allTickets.length,
    });
  }, [
    globalTickets.length,
    localTickets.length,
    newlyCreatedTickets.length,
    uniqueNewTickets.length,
    allTickets.length,
  ]);

  // // Update local tickets when API data changes
  // React.useEffect(() => {
  //   if (projectScopedTickets.length > 0) {
  //     // Only update local tickets from API if we don't have any local modifications
  //     // This prevents the global state from overriding our drag and drop positioning
  //     if (localTickets.length === 0) {
  //       setLocalTickets(projectScopedTickets);
  //     } else {
  //       // If we have local tickets, only sync individual ticket updates
  //       // This preserves our local ordering while keeping ticket data in sync
  //       setLocalTickets((prev) => {
  //         const updated = [...prev];
  //         let hasChanges = false;

  //         projectScopedTickets.forEach((apiTicket) => {
  //           const localIndex = updated.findIndex((t) => t.id === apiTicket.id);
  //           if (localIndex !== -1) {
  //             // Update the ticket data but preserve its position
  //             updated[localIndex] = { ...updated[localIndex], ...apiTicket };
  //             hasChanges = true;
  //           } else {
  //             // This is a new ticket that wasn't in local state - add it
  //             updated.push(apiTicket);
  //             hasChanges = true;
  //           }
  //         });

  //         return hasChanges ? updated : prev;
  //       });
  //     }

  //     // Clean up newly created tickets that might have been persisted to API
  //     setNewlyCreatedTickets((prev) => {
  //       const apiTicketIds = new Set(
  //         projectScopedTickets.map((t: Ticket) => t.id)
  //       );
  //       return prev.filter((ticket) => !apiTicketIds.has(ticket.id));
  //     });
  //   }
  // }, [projectScopedTickets]);

  // // Whenever global tickets array changes, ensure archived tickets are removed from local caches
  // React.useEffect(() => {
  //   if (localTickets.length === 0 && newlyCreatedTickets.length === 0) return;
  //   const aliveIds = new Set(
  //     globalTickets.filter((t) => !t.isArchived).map((t) => t.id)
  //   );
  //   setLocalTickets((prev) => prev.filter((t) => aliveIds.has(t.id)));
  //   setNewlyCreatedTickets((prev) => prev.filter((t) => aliveIds.has(t.id)));
  // }, [globalTickets]);

  // Helper function to get column color based on type
  const getColumnColor = (type: string): string => {
    const colorMap: Record<string, string> = {
      todo: "bg-gray-700",
      bugs: "bg-red-900",
      "in-progress": "bg-blue-900",
      testing: "bg-yellow-900",
      done: "bg-green-900",
    };
    return colorMap[type] || "bg-gray-700";
  };
  // Get current board for the current project
  const currentBoard = useMemo(() => {
    if (!currentProjectId) return boards[0]; // Fallback to first board if no project context
    return (
      boards.find((board) => +board.projectId === +currentProjectId) ||
      boards[0]
    );
  }, [boards, currentProjectId]);
  const hasActiveSprint =
    !!currentBoard &&
    state.jiraState.sprints.some(
      (sprint) =>
        sprint.status === SprintStatus.InProgress &&
        sprint.boardId === currentBoard.id
    );
  const canCreate = baseCanCreate && hasActiveSprint;

  console.log({ baseCanCreate, hasActiveSprint, currentBoard });

  // Map board columns to status columns format
  const statusColumns = useMemo(() => {
    return (
      currentBoard?.boardColumns?.map((column) => ({
        id: column.type,
        title: column.name,
        count: 0,
        color: getColumnColor(column.type),
      })) || [
        // Fallback to hardcoded columns if no board columns exist
        { id: "todo", title: "TO DO", count: 0, color: "bg-gray-700" },
        { id: "bugs", title: "BUGS", count: 0, color: "bg-red-900" },
        {
          id: "in-progress",
          title: "IN PROGRESS",
          count: 0,
          color: "bg-blue-900",
        },
        { id: "testing", title: "TESTING", count: 0, color: "bg-yellow-900" },
        { id: "done", title: "DONE", count: 0, color: "bg-green-900" },
      ]
    );
  }, [currentBoard?.boardColumns]);

  // Use global search state
  const boardSearchTerm = state.uiState.search.searchQuery;
  const setBoardSearchTerm = (term: string) => {
    dispatch({ type: "SET_SEARCH_QUERY", payload: term });
  };
  const selectedTicket = state.uiState.selectedTicket;
  const editTicketModalOpen = state.uiState.modals.editTicket;
  const [draggedTicket, setDraggedTicket] = useState<Ticket | null>(null);

  // Get modal states from global state
  const createModalOpen = state.uiState.modals.createTicket;
  const cloneModalOpen = state.uiState.modals.cloneTicket;
  const deleteModalOpen = state.uiState.modals.deleteTicket;

  // Use global filter state instead of local state
  const activeFilters: FilterState = {
    priorities: state.uiState.filters.selectedPriorities as TicketPriority[],
    assignees: state.uiState.filters.selectedAssignees,
    statuses: state.uiState.filters.selectedStatuses,
    types: state.uiState.filters.selectedTypes,
    labels: [], // Not in global state yet
    sprints: [], // Not in global state yet
    parent: [], // Not in global state yet
  };

  // Handle filter changes by dispatching to global state
  const handleFiltersChange = (filters: FilterState) => {
    dispatch({ type: "SET_SELECTED_PRIORITIES", payload: filters.priorities });
    dispatch({ type: "SET_SELECTED_ASSIGNEES", payload: filters.assignees });
    dispatch({ type: "SET_SELECTED_STATUSES", payload: filters.statuses });
    dispatch({
      type: "SET_SELECTED_TYPES",
      payload: filters.types as TicketType[],
    });
    // TODO: Add support for labels, sprints, parent filters in global state
  };

  // Keep local state for modal-related data
  const [ticketToClone, setTicketToClone] = useState<Ticket | null>(null);
  const [ticketToDelete, setTicketToDelete] = useState<Ticket | null>(null);
  const [deleteConfirmation, setDeleteConfirmation] = useState("");

  // Helper functions
  const getTicketsByStatus = (columnId: string) => {
    return allTickets.filter((ticket) => {
      // Exclude subtasks from showing as individual tickets on board
      if (ticket.type === TicketType.Subtask || ticket.parentId) {
        return false;
      }
      const matchesStatus = ticket.status === columnId;

      // Board should only show tickets that are in active (InProgress) sprints
      // Tickets in these scenarios belong in backlog, NOT on the board:
      // - No sprint assignment (cloned tickets, new tickets)
      // - Upcoming sprints (not yet started)
      // - Completed sprints (finished work)
      // - Deleted sprints
      const sprint = state.jiraState.sprints.find(
        (s) => s.id === ticket.sprintId
      );
      const isInActiveSprint =
        ticket.sprintId && sprint?.status === SprintStatus.InProgress;

      if (ticket.title?.includes("DEBUG")) {
        console.log("🔍 Debug ticket filtering:", {
          ticketId: ticket.id,
          title: ticket.title,
          sprintId: ticket.sprintId,
          sprintStatus: sprint?.status,
          isInActiveSprint,
          matchesStatus,
        });
      }

      // Search functionality - search by ticket title and ID
      const searchTerm = boardSearchTerm.toLowerCase();
      const matchesSearch =
        boardSearchTerm === "" ||
        ticket.title?.toLowerCase().includes(searchTerm) ||
        ticket.id.toLowerCase().includes(searchTerm);

      // Apply filters
      const matchesPriority =
        activeFilters.priorities.length === 0 ||
        activeFilters.priorities.includes(ticket.priority);
      const matchesAssignee =
        activeFilters.assignees.length === 0 ||
        (ticket.assignee &&
          activeFilters.assignees.includes(ticket.assignee.id));
      const matchesType =
        activeFilters.types.length === 0 ||
        activeFilters.types.includes(ticket.type);
      const matchesStatusFilter =
        activeFilters.statuses.length === 0 ||
        activeFilters.statuses.includes(ticket.status);

      return (
        matchesStatus &&
        isInActiveSprint &&
        matchesSearch &&
        matchesPriority &&
        matchesAssignee &&
        matchesType &&
        matchesStatusFilter
      );
    });
  };

  // Update counts based on actual tickets
  const updatedStatusColumns = statusColumns.map((column) => ({
    ...column,
    count: getTicketsByStatus(column.id).length,
  }));

  // Helper functions

  const handleCreateColumn = (columnName: string, color: string) => {
    if (!currentBoard) return;

    // Generate column type from name (lowercase, replace spaces with hyphens)
    const columnType = columnName.toLowerCase().replace(/\s+/g, "-");

    // Get the next order number based on existing columns
    const existingColumns = currentBoard.boardColumns || [];
    const maxOrder = existingColumns.reduce(
      (max, col) => Math.max(max, col.order || 0),
      0
    );

    dispatch({
      type: "CREATE_BOARD_COLUMN",
      payload: {
        boardId: currentBoard.id,
        name: columnName,
        type: columnType,
        color: color,
        order: maxOrder + 1,
        isDefault: false,
      },
    });
  };

  const handleDeleteColumn = (columnId: string) => {
    if (!currentBoard) return;

    // Find the actual column by type (since columnId is the column type)
    const actualColumn = currentBoard.boardColumns?.find(
      (col) => col.type === columnId
    );
    if (!actualColumn) {
      console.error("Column not found:", columnId);
      return;
    }

    // Move all tickets from this column to backlog (todo status)
    const ticketsInColumn = getTicketsByStatus(columnId);
    ticketsInColumn.forEach((ticket) => {
      dispatch({
        type: "CHANGE_TICKET_STATUS",
        payload: { ticketId: ticket.id, status: "todo" as any },
      });
    });

    // Delete the column from the board using the actual column ID
    dispatch({
      type: "DELETE_BOARD_COLUMN",
      payload: {
        boardId: currentBoard.id,
        columnId: actualColumn.id, // Use the actual column ID, not the type
      },
    });
  };

  const handleUpdateColumnName = (columnId: string, newName: string) => {
    if (!currentBoard) return;

    // Find the actual column by type
    const actualColumn = currentBoard.boardColumns?.find(
      (col) => col.type === columnId
    );
    if (!actualColumn) return;

    dispatch({
      type: "UPDATE_BOARD_COLUMN",
      payload: {
        boardId: currentBoard.id,
        columnId: actualColumn.id, // Use the actual column ID, not the type
        updates: { name: newName },
      },
    });
  };

  const handleStatusChange = async (ticketId: string, newStatus: string) => {
    try {
      // Check if this is a newly created ticket (not in API)
      const isNewlyCreated = newlyCreatedTickets.some(
        (ticket) => ticket.id === ticketId
      );

      if (isNewlyCreated) {
        // Update newly created ticket in local state
        setNewlyCreatedTickets((prev) =>
          prev.map((ticket) =>
            ticket.id === ticketId
              ? { ...ticket, status: newStatus as any }
              : ticket
          )
        );
      } else {
        // Update existing ticket via appReducer
        dispatch({
          type: "CHANGE_TICKET_STATUS",
          payload: { ticketId, status: newStatus as any },
        });
      }
    } catch (error) {
      console.error("Error updating ticket status:", error);
    }
  };

  const handleDragStart = (e: DragEvent, ticket: Ticket) => {
    // Check if user has drag/drop permissions
    if (!canDragDrop) {
      e.preventDefault();
      return;
    }

    // Initialize local tickets if they're empty to preserve positioning during drag and drop
    if (localTickets.length === 0 && projectScopedTickets.length > 0) {
      setLocalTickets(projectScopedTickets);
    }

    setDraggedTicket(ticket);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", ticket.id);
  };

  const handleDrop = async (
    e: DragEvent,
    targetStatus: string,
    targetIndex?: number
  ) => {
    e.preventDefault();
    if (!draggedTicket || !canMoveTickets) return;

    const draggedTicketId = e.dataTransfer.getData("text/plain");
    const draggedTicketObj = allTickets.find((t) => t.id === draggedTicketId);

    if (!draggedTicketObj) return;

    // If moving to a different column, update status and preserve exact drop position
    if (draggedTicketObj.status !== targetStatus) {
      // Check if this is a newly created ticket
      const isNewlyCreated = newlyCreatedTickets.some(
        (ticket) => ticket.id === draggedTicketId
      );

      if (isNewlyCreated) {
        // Update newly created ticket in local state
        setNewlyCreatedTickets((prev) =>
          prev.map((ticket) =>
            ticket.id === draggedTicketId
              ? { ...ticket, status: targetStatus as any }
              : ticket
          )
        );
      } else {
        // Update existing ticket via appReducer
        try {
          dispatch({
            type: "CHANGE_TICKET_STATUS",
            payload: { ticketId: draggedTicketId, status: targetStatus as any },
          });

          // Update local state and preserve the exact visual position
          setLocalTickets((prev) => {
            const newTickets = [...prev];

            // Remove the dragged ticket from its current position
            const draggedIndex = newTickets.findIndex(
              (t) => t.id === draggedTicketId
            );
            if (draggedIndex === -1) return prev;
            const [removed] = newTickets.splice(draggedIndex, 1);

            // Find the exact position to insert based on targetIndex
            // targetIndex represents the visual position in the target column
            let insertIndex: number;
            let targetColumnIndices: number[] = [];

            if (targetIndex === undefined) {
              // If no specific position, add to the end of the target column
              const lastTargetIndex = newTickets.findLastIndex(
                (t) => t.status === targetStatus
              );
              insertIndex =
                lastTargetIndex >= 0 ? lastTargetIndex + 1 : newTickets.length;
            } else {
              // Find the tickets in the target column to determine exact insert position
              targetColumnIndices = [];
              newTickets.forEach((ticket, index) => {
                if (ticket.status === targetStatus) {
                  targetColumnIndices.push(index);
                }
              });

              if (targetColumnIndices.length === 0) {
                // Target column is empty, insert at the beginning
                insertIndex = 0;
              } else if (targetIndex === 0) {
                // Insert at the beginning of the target column
                insertIndex = targetColumnIndices[0];
              } else if (targetIndex >= targetColumnIndices.length) {
                // Insert at the end of the target column
                insertIndex =
                  targetColumnIndices[targetColumnIndices.length - 1] + 1;
              } else {
                // Insert at the exact visual position specified by targetIndex
                // This preserves the user's intended positioning regardless of ticket ID
                insertIndex = targetColumnIndices[targetIndex];
              }
            }

            // Insert the ticket at the exact visual position where it was dropped
            newTickets.splice(insertIndex, 0, {
              ...draggedTicketObj,
              ...removed,
              status: targetStatus as any,
            });
            return newTickets;
          });
        } catch (error) {
          console.error("Failed to update ticket status:", error);
        }
      }
    } else {
      // If reordering within the same column, handle locally
      // Check if this is a newly created ticket
      const isNewlyCreated = newlyCreatedTickets.some(
        (ticket) => ticket.id === draggedTicketId
      );

      if (isNewlyCreated) {
        // For newly created tickets, we can just update the status if needed
        // Since they're already in the correct column, no reordering needed
        console.log("Reordering newly created ticket within same column");
      } else {
        // If no explicit target index, default to the end of the column
        const effectiveTargetIndex =
          targetIndex !== undefined
            ? targetIndex
            : allTickets.filter((t) => t.status === targetStatus).length;

        // Reorder existing tickets
        setLocalTickets((prev) => {
          const newTickets = [...prev];

          // Remove the dragged ticket from its current position
          const draggedIndex = newTickets.findIndex(
            (t) => t.id === draggedTicketId
          );
          if (draggedIndex === -1) {
            return prev;
          }
          const [removed] = newTickets.splice(draggedIndex, 1);

          // Build a list of indices in the full array that belong to the target column
          const indicesInColumn: number[] = [];
          for (let i = 0; i < newTickets.length; i++) {
            if (newTickets[i].status === targetStatus) {
              indicesInColumn.push(i);
            }
          }

          // Compute insert index in the full array based on desired position
          let insertIndex: number;
          if (indicesInColumn.length === 0) {
            // Column is empty, insert at the beginning
            insertIndex = 0;
          } else if (effectiveTargetIndex <= 0) {
            // Insert at the beginning of the column
            insertIndex = indicesInColumn[0];
          } else if (effectiveTargetIndex >= indicesInColumn.length) {
            // Insert at the end of the column
            insertIndex = indicesInColumn[indicesInColumn.length - 1] + 1;
          } else {
            // Insert at the specific position within the column
            insertIndex = indicesInColumn[effectiveTargetIndex];
          }

          newTickets.splice(insertIndex, 0, {
            ...draggedTicketObj,
            ...removed,
          });

          return newTickets;
        });
      }
    }

    setDraggedTicket(null);
  };

  const handleDragOver = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDragEnd = () => {
    setDraggedTicket(null);
  };

  // Archive: set ticket.isArchived=true and remove from local/visible lists
  const handleArchiveTicket = (ticket: Ticket) => {
    // Get current user for history logging
    const currentUser = state.jiraState.users[0];

    // Add history item for archiving
    if (currentUser) {
      dispatch({
        type: "ADD_HISTORY_ITEM",
        payload: {
          author: currentUser,
          action: "archive" as any,
          field: "archived",
          oldValue: "false",
          newValue: "true",
          ticket: ticket,
        },
      });
    }

    // Update global state
    dispatch({
      type: "UPDATE_TICKET",
      payload: { ...ticket, isArchived: true } as Ticket,
    });
    // Remove from local tickets view
    setLocalTickets((prev) => prev.filter((t) => t.id !== ticket.id));
    // Also remove from newly created tickets list if present
    setNewlyCreatedTickets((prev) => prev.filter((t) => t.id !== ticket.id));

    // Toast with link to Archived work items
    const projectIdForLink =
      currentProjectId ||
      state.uiState.currentProject?.id ||
      state.jiraState.projects[0]?.id;
    dispatch({
      type: "ADD_TOAST",
      payload: {
        id: `toast-${Date.now()}`,
        title: "Work item archived",
        description: (
          <span>
            "{ticket.title}" has been moved to archive.{" "}
            <a
              href={`/projects/${projectIdForLink}/archived`}
              className="underline font-medium"
            >
              View archived items
            </a>
            .
          </span>
        ),
        open: true,
      },
    });
  };

  // Delete: permanently remove ticket and all related data
  const handleDeleteTicket = (ticket: Ticket) => {
    setTicketToDelete(ticket);
    dispatch({
      type: "SET_MODAL_OPEN",
      payload: { modal: "deleteTicket", isOpen: true },
    });
  };

  // Confirm delete: actually perform the deletion
  const confirmDeleteTicket = () => {
    const target = ticketToDelete || selectedTicket;
    if (!target || deleteConfirmation !== "delete") return;

    // Get current user for history tracking
    const currentUser = state.jiraState.users[0];

    // Add history item for deletion
    if (currentUser) {
      dispatch({
        type: "ADD_HISTORY_ITEM",
        payload: {
          author: currentUser,
          action: "DELETE" as any,
          field: "ticket",
          oldValue: target.title,
          newValue: "deleted",
          ticket: target,
        },
      });
    }

    // Clean up related data first
    dispatch({
      type: "DELETE_COMMENTS_BY_TICKET",
      payload: target.id,
    });

    dispatch({
      type: "DELETE_ATTACHMENTS_BY_TICKET",
      payload: target.id,
    });

    dispatch({
      type: "DELETE_HISTORY_BY_TICKET",
      payload: target.id,
    });

    // Finally delete the ticket itself
    dispatch({
      type: "DELETE_TICKET",
      payload: target.id,
    });

    // Remove from local tickets view
    setLocalTickets((prev) => prev.filter((t) => t.id !== target.id));

    // Show success toast
    dispatch({
      type: "ADD_TOAST",
      payload: {
        id: `toast-${Date.now()}`,
        title: "Work item deleted",
        description: `"${target.title}" has been permanently deleted.`,
        open: true,
        variant: "default",
      },
    });

    // Close modals and reset state
    dispatch({
      type: "SET_MODAL_OPEN",
      payload: { modal: "deleteTicket", isOpen: false },
    });

    // If the deleted ticket was the currently selected ticket, close the ticket modal too
    if (selectedTicket && selectedTicket.id === target.id) {
      dispatch({ type: "SET_SELECTED_TICKET", payload: null });
    }

    setTicketToDelete(null);
    setDeleteConfirmation("");
  };

  // Clone: open clone modal for the selected ticket
  const handleCloneTicket = (ticket: Ticket) => {
    setTicketToClone(ticket);
    dispatch({
      type: "SET_MODAL_OPEN",
      payload: { modal: "cloneTicket", isOpen: true },
    });
  };

  // Sync local ticket references when modals are opened via TicketModalRTK menu
  // NOTE: These hooks must be called before any early returns to maintain consistent hook order
  useEffect(() => {
    if (cloneModalOpen) {
      setTicketToClone(selectedTicket || null);
    } else {
      setTicketToClone(null);
    }
  }, [cloneModalOpen, selectedTicket]);

  useEffect(() => {
    if (deleteModalOpen && !ticketToDelete) {
      setTicketToDelete(selectedTicket || null);
    }
  }, [deleteModalOpen, selectedTicket, ticketToDelete]);

  // Show loading state
  if (state.uiState.loading.tickets) {
    return (
      <div className="flex items-center justify-center h-full">
        Loading tickets...
      </div>
    );
  }

  // Show error state
  if (state.uiState.errors.tickets) {
    return (
      <div className="flex items-center justify-center h-full text-red-500">
        Error loading tickets. Please try again.
      </div>
    );
  }

  // Map column IDs to StatusCategory enum values
  const mapColumnToStatus = (columnId: string): StatusCategory => {
    switch (columnId) {
      case "todo":
        return StatusCategory.Todo;
      case "bugs":
        return StatusCategory.Bugs;
      case "in-progress":
        return StatusCategory.InProgress;
      case "testing":
        return StatusCategory.Testing;
      case "done":
        return StatusCategory.Done;
      default:
        return StatusCategory.Todo;
    }
  };

  const handleInlineCreateTicket = (
    title: string,
    type: TicketType,
    columnId: string
  ) => {
    // Check if user has create permissions
    if (!canCreate) {
      return;
    }
    // Resolve current project and board for ticket creation
    const projectForTicket =
      currentProject ??
      (currentProjectId
        ? state.jiraState.projects.find((p) => p.id === currentProjectId)
        : undefined) ??
      state.jiraState.projects[0] ??
      null;
    const boardForTicket =
      currentBoard ??
      (projectForTicket
        ? state.jiraState.boards.find(
            (b) => b.projectId === projectForTicket.id
          )
        : undefined) ??
      (uiSelectedBoard &&
      (!projectForTicket || uiSelectedBoard.projectId === projectForTicket.id)
        ? state.jiraState.boards.find((b) => b.id === uiSelectedBoard.id) ||
          uiSelectedBoard
        : undefined) ??
      state.jiraState.boards[0] ??
      null;

    if (!projectForTicket || !boardForTicket) {
      console.error("Unable to resolve project or board for ticket creation", {
        projectId: projectForTicket?.id,
        boardId: boardForTicket?.id,
      });
      return;
    }

    // Determine priority from current filters (only if single priority is selected)
    const selectedPriorities = state.uiState.filters.selectedPriorities;
    const priority =
      selectedPriorities.length === 1
        ? (selectedPriorities[0] as TicketPriority)
        : TicketPriority.Medium;

    // Determine status: prioritize filtered status over column status
    const selectedStatuses = state.uiState.filters.selectedStatuses;
    let targetStatus;

    if (selectedStatuses.length === 1) {
      // Use filtered status if exactly one status is selected
      // Map string status to StatusCategory enum
      const statusMap: Record<string, StatusCategory> = {
        todo: StatusCategory.Todo,
        bugs: StatusCategory.Bugs,
        "in-progress": StatusCategory.InProgress,
        testing: StatusCategory.Testing,
        done: StatusCategory.Done,
      };
      targetStatus =
        statusMap[selectedStatuses[0]] || mapColumnToStatus(columnId);
    } else {
      // Fall back to column-based status when no single status is filtered
      targetStatus = mapColumnToStatus(columnId);
    }

    // Ensure we have valid project and board
    if (!currentProject) {
      console.error("No current project available for ticket creation");
      return;
    }

    // Find the most recently started active sprint to assign the ticket to
    const activeSprints = state.jiraState.sprints
      .filter(
        (sprint) =>
          sprint.status === SprintStatus.InProgress &&
          sprint.boardId === boardForTicket.id
      )
      .sort((a, b) => {
        const bStart = sprintStartTime(b);
        const aStart = sprintStartTime(a);
        if (bStart !== aStart) {
          return bStart - aStart;
        }
        return sprintCreatedTime(b) - sprintCreatedTime(a);
      });

    const activeSprint = activeSprints[0]; // Get the most recently started active sprint

    console.log("🎯 Creating ticket with sprint assignment:", {
      activeSprints: activeSprints.length,
      selectedSprint: activeSprint?.id,
      sprintStatus: activeSprint?.status,
      boardId: boardForTicket.id,
      allSprints: state.jiraState.sprints.map((s) => ({
        id: s.id,
        status: s.status,
        boardId: s.boardId,
      })),
    });

    // Use app reducer to create ticket with the correct status directly
    const createTicketRequest = {
      title,
      description: "", // Ensure description is always empty string by default
      type, // Use the selected type from the form
      status: targetStatus, // Use filtered status or column status
      priority, // Use priority from filters or default to Medium
      projectId: projectForTicket.id, // Use actual current project
      boardId: boardForTicket.id, // Use board resolved for the current project
      sprintId: activeSprint?.id, // Assign to active sprint so it shows on board
      reporter: currentUser,
    };

    // Dispatch to app reducer - this will create the ticket with the correct status immediately
    dispatch({
      type: "CREATE_TICKET",
      payload: createTicketRequest,
    });

    // Also update local state immediately for instant UI feedback
    // This ensures the ticket appears in the UI right away
    const projectTickets = state.jiraState.tickets.filter(
      (t) => t.projectId === currentProject.id
    );
    const newTicket: Ticket = {
      id: `TICKET-${projectTickets.length + 1}`,
      title,
      description: "",
      type,
      status: targetStatus,
      priority,
      assignee: undefined,
      reporter: state.jiraState.users[0],
      labels: [],
      parentId: undefined,
      subtasks: [],
      teams: [],
      storyPoints: undefined,
      dueDate: undefined,
      startDate: undefined,
      boardId: boardForTicket.id,
      sprintId: activeSprint?.id,
      projectId: projectForTicket.id,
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

    // Add to local tickets immediately
    setLocalTickets((prev) => [...prev, newTicket]);

    // Show success toast notification
    dispatch({
      type: "ADD_TOAST",
      payload: {
        id: `toast-${Date.now()}`,
        title: "Ticket created successfully",
        description: `"${title}" has been added to ${columnId
          .toUpperCase()
          .replace("-", " ")} column.`,
        open: true,
        variant: "default",
      },
    });
  };

  // Content-only for project routes; avoid duplicating layout. Only render header/controls here
  // when not on dedicated board/backlog pages, since those pages have their own layout wrappers.
  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {!isBoardOrBacklogRoute && (
        <>
          <ProjectHeader
            projectName={state.uiState.currentProject?.name || "Project"}
          />
          <BoardControls
            boardSearchTerm={boardSearchTerm}
            onBoardSearchChange={setBoardSearchTerm}
            onFiltersChange={handleFiltersChange}
            activeFilters={activeFilters}
            searchPlaceholder="Search board"
          />
        </>
      )}

      {/* Kanban Board */}
      <KanbanBoard
        columns={updatedStatusColumns}
        tickets={allTickets}
        onTicketClick={(ticket) => {
          dispatch({ type: "SET_SELECTED_TICKET", payload: ticket });
          dispatch({
            type: "SET_MODAL_OPEN",
            payload: { modal: "editTicket", isOpen: true },
          });
        }}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        getTicketsByStatus={getTicketsByStatus}
        onCreateTicket={handleInlineCreateTicket}
        onCreateColumn={handleCreateColumn}
        onDeleteColumn={handleDeleteColumn}
        onUpdateColumnName={handleUpdateColumnName}
        onArchiveTicket={handleArchiveTicket}
        onCloneTicket={handleCloneTicket}
        onDeleteTicket={handleDeleteTicket}
        canEdit={canEdit}
        canCreate={canCreate}
        canDragDrop={canDragDrop}
      />
      {/* Ticket Modal */}
      {selectedTicket && (
        <TicketModalRTK
          ticket={selectedTicket}
          isOpen={editTicketModalOpen}
          onClose={() => {
            dispatch({ type: "SET_SELECTED_TICKET", payload: null });
            dispatch({
              type: "SET_MODAL_OPEN",
              payload: { modal: "editTicket", isOpen: false },
            });
          }}
          onStatusChange={handleStatusChange}
        />
      )}

      <CreateTicketModal
        isOpen={createModalOpen}
        onClose={() =>
          dispatch({
            type: "SET_MODAL_OPEN",
            payload: { modal: "createTicket", isOpen: false },
          })
        }
      />
      <CloneTicketModal
        isOpen={cloneModalOpen}
        onClose={() => {
          dispatch({
            type: "SET_MODAL_OPEN",
            payload: { modal: "cloneTicket", isOpen: false },
          });
          setTicketToClone(null);
        }}
        ticket={ticketToClone}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteModalOpen}
        onOpenChange={(isOpen) =>
          dispatch({
            type: "SET_MODAL_OPEN",
            payload: { modal: "deleteTicket", isOpen },
          })
        }
      >
        <DialogContent className="sm:max-w-md z-[9999] bg-white border-2 border-gray-200 shadow-2xl">
          <DialogTitle className="flex items-center space-x-2 text-gray-900 font-semibold">
            <div className="w-6 h-6 bg-red-100 rounded-full flex items-center justify-center">
              <AlertTriangle className="w-4 h-4 text-red-600" />
            </div>
            <span>
              Delete or archive{" "}
              {ticketToDelete?.id ? `TICKET-${ticketToDelete?.id}` : "ticket"}?
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                dispatch({
                  type: "SET_MODAL_OPEN",
                  payload: { modal: "deleteTicket", isOpen: false },
                })
              }
              className="ml-auto h-6 w-6 p-0"
            >
              <X className="w-4 h-4" />
            </Button>
          </DialogTitle>

          <div className="space-y-4">
            <div className="space-y-2">
              <p className="text-sm text-gray-700">
                You can choose to delete or archive this work item.
              </p>
              <p className="text-sm text-gray-600">
                Deleting is irreversible. It permanently removes the work item,
                comments and attachments.
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-gray-900">
                Type <span className="font-bold">delete</span> to continue
              </p>
              <Input
                value={deleteConfirmation}
                onChange={(e) => setDeleteConfirmation(e.target.value)}
                placeholder="Type 'delete' to confirm"
                className="border-gray-300 focus:border-red-500 focus:ring-red-500 bg-white"
              />
            </div>

            <div className="flex justify-end space-x-2">
              <Button
                variant="outline"
                onClick={() => {
                  if (ticketToDelete) {
                    handleArchiveTicket(ticketToDelete);
                  }
                  dispatch({
                    type: "SET_MODAL_OPEN",
                    payload: { modal: "deleteTicket", isOpen: false },
                  });
                  setDeleteConfirmation("");
                }}
                className="border-gray-300 text-gray-700 hover:bg-gray-50 bg-white"
              >
                Archive
              </Button>
              <Button
                onClick={confirmDeleteTicket}
                disabled={deleteConfirmation !== "delete"}
                className={`${
                  deleteConfirmation === "delete"
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-gray-300 text-gray-500 cursor-not-allowed"
                } text-white`}
              >
                Delete
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
