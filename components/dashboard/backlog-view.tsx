"use client";

import { useState, type DragEvent, useEffect, useRef } from "react";
import React from "react";
import { Button } from "@/components/ui/button";
import {
  Plus,
  ChevronDown,
  MoreHorizontal,
  Trash2,
  Pencil,
  Eye,
  Workflow,
  ListChecks,
  X,
  AlertTriangle,
} from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  type Ticket,
  type Sprint,
  SprintStatus,
  TicketType,
} from "@/hooks/types";
import TicketCard from "./backlog-ticket-card";
import { Checkbox } from "@/components/ui/checkbox";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import NewTicketForm from "./new-ticket-form";
import { type Label } from "@/hooks/types";
import { useAppState } from "@/hooks/use-app-state";
import { dateToISOStringLocal } from "@/lib/utils";
import StartSprintModal from "./start-sprint-modal";
import CompleteSprintModal from "./complete-sprint-modal";
import { useRouter } from "next/navigation";
import EditSprintModal from "./edit-sprint-modal";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog as ConfirmDialog,
  DialogContent as ConfirmDialogContent,
  DialogHeader as ConfirmDialogHeader,
  DialogTitle as ConfirmDialogTitle,
  DialogFooter as ConfirmDialogFooter,
} from "@/components/ui/dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  getUserRoleInProject,
  canUserEditTickets,
  canUserCreateTickets,
  canUserDragDropTickets,
  canUserMoveTickets,
} from "@/lib/utils/access-control";
import { type Board } from "@/hooks/types";

interface BacklogItem {
  id: string;
  title: string;
  tickets: Ticket[];
  boardId?: string;
  status?: SprintStatus;
}

interface DropIndicator {
  containerId: string;
  index: number;
}

interface DragItem {
  ticket: Ticket;
  sourceContainerId: string;
  sourceIndex: number;
}

interface BacklogViewProps {
  backlogItems: Ticket[];
  onTicketClick: (ticket: Ticket) => void;
  selectedTicketId?: string | null;
  onStatusChange: (ticketId: string, newStatus: Ticket["status"]) => void;
  onTicketCreate: (
    title: string,
    type: TicketType,
    containerId: string
  ) => void;
  onUpdateTicket: (updatedTicket: Ticket) => void;
  onDeleteTickets?: (ticketIds: string[]) => void;
  epicOptions?: string[]; // dynamic epic names (exclude 'No epic')
  onSetTicketEpic?: (ticketId: string, epicName: string | null) => void;
}

export default function BacklogView({
  backlogItems,
  onTicketClick,
  selectedTicketId,
  onStatusChange,
  onTicketCreate,
  onUpdateTicket, // Destructure new prop
  onDeleteTickets,
  epicOptions = [],
  onSetTicketEpic,
}: BacklogViewProps) {
  // Get dispatch function to update global state directly
  const { state, dispatch } = useAppState();
  const router = useRouter();

  // Get current user and their role in this project
  const currentUser = state.jiraState.users[0];
  const sprints = state.jiraState.sprints;
  const currentProject = state.uiState.currentProject;
  const userRole =
    currentProject && currentUser
      ? getUserRoleInProject(currentProject, currentUser.id)
      : null;

  // Check permissions
  const canEdit = userRole ? canUserEditTickets(userRole) : false;
  const canCreate = userRole ? canUserCreateTickets(userRole) : false;
  const canDragDrop = userRole ? canUserDragDropTickets(userRole) : false;
  const canMoveTickets = userRole ? canUserMoveTickets(userRole) : false;

  // Debug logs
  const renderCount = useRef(0);
  renderCount.current += 1;
  useEffect(() => {
    console.log("🔄 BacklogView RENDER #" + renderCount.current);
  });

  // Helpers to persist sprint assignment to global state so it survives navigation
  const moveTicketToSprint = (ticketId: string, sprintId: string) => {
    dispatch({
      type: "MOVE_TICKET_TO_SPRINT",
      payload: { ticketId, sprintId },
    });
  };
  const removeTicketFromSprint = (ticketId: string, sprintId: string) => {
    dispatch({
      type: "REMOVE_TICKET_FROM_SPRINT",
      payload: { ticketId, sprintId },
    });
  };
  const [internalSprints, setInternalSprints] = useState<BacklogItem[]>([]);
  const [selectedTicketIds, setSelectedTicketIds] = useState<Set<string>>(
    new Set()
  );
  const [creatingInContainer, setCreatingInContainer] = useState<string | null>(
    null
  );
  const [isEditing, setIsEditing] = useState(false);
  const [internalBacklogItems, setInternalBacklogItems] =
    useState<Ticket[]>(backlogItems);
  const [draggedItem, setDraggedItem] = useState<DragItem | null>(null);
  const [dropIndicator, setDropIndicator] = useState<DropIndicator | null>(
    null
  );
  const dragTimeout = useRef<NodeJS.Timeout | null>(null);
  // Get modal states from global state
  const startSprintModalOpen = state.uiState.modals.startSprint;
  const completeSprintModalOpen = state.uiState.modals.completeSprint;
  const editSprintModalOpen = state.uiState.modals.editSprint;
  const deleteSprintModalOpen = state.uiState.modals.deleteSprint;

  // Keep local state for modal-related data
  const [sprintToStart, setSprintToStart] = useState<BacklogItem | null>(null);
  const [sprintToComplete, setSprintToComplete] = useState<BacklogItem | null>(
    null
  );
  const [sprintToEdit, setSprintToEdit] = useState<BacklogItem | null>(null);
  const [sprintToDelete, setSprintToDelete] = useState<BacklogItem | null>(
    null
  );
  const [openSprintIds, setOpenSprintIds] = useState<string[]>([]);
  // Move confirmation modal state
  const [moveConfirmOpen, setMoveConfirmOpen] = useState(false);
  const [moveTarget, setMoveTarget] = useState<string | "backlog" | null>(null);
  const [movingTicketIds, setMovingTicketIds] = useState<string[]>([]);

  // Helper: determine if a sprint is already in progress by state or board
  const isSprintInProgress = (localSprint: BacklogItem): boolean => {
    const matchingById = state.jiraState.sprints.find(
      (s) => s.id === localSprint.id
    );
    if (matchingById) {
      return matchingById.status === SprintStatus.InProgress;
    }

    const preferredBoardId =
      localSprint.boardId ?? state.uiState.currentBoard?.id ?? undefined;

    const matchingByName = state.jiraState.sprints.find(
      (s) =>
        s.name === localSprint.title &&
        (!preferredBoardId || s.boardId === preferredBoardId)
    );
    if (matchingByName) {
      return matchingByName.status === SprintStatus.InProgress;
    }

    return state.jiraState.boards.some((b) => {
      if (preferredBoardId && b.id !== preferredBoardId) return false;
      return (b.activeSprints || []).some(
        (s) =>
          (s.id === localSprint.id || s.name === localSprint.title) &&
          s.status === SprintStatus.InProgress
      );
    });
  };

  // Helper function to ensure no duplicate tickets in sprints
  const deduplicateSprintTickets = (sprints: BacklogItem[]): BacklogItem[] => {
    return sprints.map((sprint) => ({
      ...sprint,
      tickets: Array.from(
        new Map(sprint.tickets.map((ticket) => [ticket.id, ticket])).values()
      ),
    }));
  };

  // Helper function to ensure no duplicate tickets in backlog
  const deduplicateBacklogItems = (tickets: Ticket[]): Ticket[] => {
    return Array.from(
      new Map(tickets.map((ticket) => [ticket.id, ticket])).values()
    );
  };

  // Format helpers for sprint date range next to name
  const formatShortDate = (iso?: string) => {
    if (!iso) return null;
    try {
      const d = new Date(iso);
      return d.toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
      });
    } catch {
      return null;
    }
  };

  const getSprintDateRangeText = (sprintId: string, sprintTitle: string) => {
    const s = state.jiraState.sprints.find(
      (sp) => sp.id === sprintId || sp.name === sprintTitle
    );
    const start = formatShortDate(s?.startDate);
    const end = formatShortDate(s?.endDate);
    if (start && end) return `${start} – ${end}`;
    return null;
  };

  // Synchronize internal sprints with global state and backlog tickets
  const prevBacklogItemsJson = useRef("");

  useEffect(() => {
    // Check if backlog items actually changed content-wise to avoid reference-based loops
    const currentJson = JSON.stringify(
      backlogItems.map((t) => ({ id: t.id, sprintId: t.sprintId }))
    );
    if (
      prevBacklogItemsJson.current === currentJson &&
      internalSprints.length > 0
    ) {
      // If content is same and we already have sprints, skip full rebuild unless board/sprints changed separately
      // We still need to check if board/sprints.length changed, which they are in deps.
      // But if ONLY backlogItems ref changed, we can skip.
      // Actually, let's just use the JSON string as the dependency logic or guard.
    }
    prevBacklogItemsJson.current = currentJson;

    console.log("🔄 BacklogView EFFECT triggered", {
      backlogItemsLen: backlogItems.length,
      currentBoardId: state.uiState.currentBoard?.id,
      sprintsLen: sprints.length,
    });

    // Use the filtered tickets directly from parent - these are already filtered!
    setInternalBacklogItems(backlogItems);

    // Build sprints list from global state for current board, include even empty/started sprints
    const currentProject = state.uiState.currentProject;
    const selectedBoardId = state.uiState.currentBoard?.id;

    // Prefer exact board match; fallback to project match (numeric normalization to tolerate differing ID formats)
    const sprintsForBoard = sprints.filter((s) => {
      if (!s.boardId) return false;
      if (selectedBoardId) {
        return String(s.boardId) === String(selectedBoardId);
      }
      const board = state.jiraState.boards.find((b) => b.id === s.boardId);
      const normalize = (v: any) => String(v ?? "").replace(/\D/g, "");
      return (
        !!currentProject &&
        normalize(board?.projectId) === normalize(currentProject.id)
      );
    });

    // Initialize ordered sprints based on global order
    const sprintMap = new Map<string, BacklogItem>();
    sprintsForBoard.forEach((s) => {
      sprintMap.set(s.id, {
        id: s.id,
        title: s.name,
        tickets: [],
        boardId: s.boardId,
        status: s.status,
      });
    });

    // Assign tickets from backlogItems into their sprints
    backlogItems.forEach((ticket) => {
      const sprintId = ticket.sprintId;
      if (sprintId) {
        let entry = sprintMap.get(sprintId);
        if (!entry) {
          const globalSprint = sprints.find((s) => s.id === sprintId);
          entry = {
            id: sprintId,
            title: globalSprint?.name || `Sprint ${sprintId}`,
            tickets: [],
            boardId: globalSprint?.boardId,
            status: globalSprint?.status,
          };
          sprintMap.set(sprintId, entry);
        }
        entry.tickets.push(ticket);
        sprintMap.set(sprintId, entry);
      }
    });

    const ordered = Array.from(sprintMap.values());

    // Only update internal states if the serialized data has actually changed
    // This deep check prevents infinite loops where object references change but data is identical
    setOpenSprintIds((prev) => {
      if (prev.length === 0) {
        return ordered.map((s) => s.id);
      }

      const currentSprintIds = new Set(prev);
      const newSprints = ordered
        .filter((s) => !currentSprintIds.has(s.id))
        .map((s) => s.id);

      if (newSprints.length > 0) {
        return [...prev, ...newSprints];
      }
      return prev;
    });

    const newSprintsState = deduplicateSprintTickets(ordered);
    setInternalSprints((prev) => {
      if (JSON.stringify(prev) === JSON.stringify(newSprintsState)) {
        return prev;
      }
      return newSprintsState;
    });

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    // Use a stringified version of backlog items IDs and Sprint IDs to be stable against reference changes
    JSON.stringify(backlogItems.map((t) => t.id + t.sprintId)),
    state.uiState.currentBoard?.id,
    sprints,
    state.jiraState.boards.length,
  ]);

  // Helper: find an existing board for the current project or create one on-the-fly
  const getOrCreateProjectBoard = (): Board => {
    const currentProject = state.uiState.currentProject;
    if (!currentProject) {
      // Fallback to first board or create a default one
      if (state.jiraState.boards[0]) return state.jiraState.boards[0];
      const fallback: Board = {
        id: "BOARD-0",
        name: "Default Board",
        projectId: "P-0",
        description: "Default fallback board",
        activeSprints: [],
        type: "scrum",
        boardColumns: [
          {
            id: "COL-fallback-1",
            name: "To Do",
            type: "todo",
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          {
            id: "COL-fallback-2",
            name: "In Progress",
            type: "in-progress",
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          {
            id: "COL-fallback-3",
            name: "Testing",
            type: "testing",
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          {
            id: "COL-fallback-4",
            name: "Done",
            type: "done",
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        ],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      } as any;
      dispatch({ type: "ADD_BOARD", payload: fallback });
      return fallback;
    }
    if (state.jiraState.boards.length === 0) {
      // Should not happen, but guard against empty array - create a proper board
      const guardBoard: Board = {
        id: "BOARD-guard",
        name: "Default Board",
        projectId: currentProject?.id || "P-0",
        description: "Guard board with default columns",
        activeSprints: [],
        type: "scrum",
        boardColumns: [
          {
            id: "COL-guard-1",
            name: "To Do",
            type: "todo",
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          {
            id: "COL-guard-2",
            name: "In Progress",
            type: "in-progress",
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          {
            id: "COL-guard-3",
            name: "Testing",
            type: "testing",
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          {
            id: "COL-guard-4",
            name: "Done",
            type: "done",
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        ],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      } as any;
      dispatch({ type: "ADD_BOARD", payload: guardBoard });
      return guardBoard;
    }

    // Try to find an existing board belonging to this project (avoid union type)
    const existing = state.jiraState.boards.find(
      (b) => b.projectId === currentProject.id
    );
    if (existing) return existing;

    // Create a board with default columns for the project so sprint creation works
    const now = new Date().toISOString();
    const board = {
      id: `BOARD-${state.jiraState.boards.length + 1}`,
      name: `${currentProject.name} Board`,
      projectId: currentProject.id,
      description: `Default board for ${currentProject.name}`,
      activeSprints: [],
      type: "scrum",
      boardColumns: [
        {
          id: `COL-${Date.now()}-1`,
          name: "To Do",
          type: "todo",
          createdAt: now,
          updatedAt: now,
        },
        {
          id: `COL-${Date.now()}-2`,
          name: "In Progress",
          type: "in-progress",
          createdAt: now,
          updatedAt: now,
        },
        {
          id: `COL-${Date.now()}-3`,
          name: "Testing",
          type: "testing",
          createdAt: now,
          updatedAt: now,
        },
        {
          id: `COL-${Date.now()}-4`,
          name: "Done",
          type: "done",
          createdAt: now,
          updatedAt: now,
        },
      ],
      createdAt: now,
      updatedAt: now,
    } as any;

    dispatch({ type: "ADD_BOARD", payload: board });
    return board;
  };

  // Handle the creation of a new sprint
  const handleCreateSprint = async () => {
    const name = `SCRUM Sprint ${internalSprints.length + 1}`;
    const now = new Date().toISOString();

    // Use project-specific board (create if missing)
    const board = getOrCreateProjectBoard();

    try {
      // Dispatch CREATE_SPRINT which calls the API and returns the created sprint
      const createdSprint = (await dispatch({
        type: "CREATE_SPRINT",
        payload: {
          name,
          goal: "",
          startDate: now,
          endDate: now,
          board: board!,
        },
      })) as any;

      console.log("Sprint created successfully:", createdSprint);

      // The useEffect will automatically pick up the new sprint from global state
      // No need to manually update internalSprints here
    } catch (error) {
      console.error("Failed to create sprint:", error);
    }
  };

  // Filter out tickets that have been moved to sprints
  const getBacklogTickets = () => {
    const sprintTicketIds = new Set(
      internalSprints.flatMap((sprint) =>
        sprint.tickets.map((ticket) => ticket.id)
      )
    );
    const backlogTickets = internalBacklogItems.filter(
      (ticket) => !sprintTicketIds.has(ticket.id) && !ticket.sprintId
    );

    console.log("🎯 BacklogView displaying:", {
      total: internalBacklogItems.length,
      inSprints: Array.from(sprintTicketIds).length,
      inBacklog: backlogTickets.length,
      titles: backlogTickets.map((t) => t.title),
    });

    // Additional safeguard: ensure no duplicate tickets by ID
    const uniqueTickets = new Map<string, Ticket>();
    backlogTickets.forEach((ticket) => {
      if (!uniqueTickets.has(ticket.id)) {
        uniqueTickets.set(ticket.id, ticket);
      }
    });

    return Array.from(uniqueTickets.values());
  };

  const backlogTicketsToDisplay = getBacklogTickets();

  const handleTicketCheckedChange = (ticketId: string, checked: boolean) => {
    setSelectedTicketIds((prev) => {
      const newSet = new Set(prev);
      if (checked) {
        newSet.add(ticketId);
      } else {
        newSet.delete(ticketId);
      }
      return newSet;
    });
  };

  const handleSelectAllInSprint = (sprintId: string, checked: boolean) => {
    const sprint = internalSprints.find((s) => s.id === sprintId);
    if (!sprint) return;

    setSelectedTicketIds((prev) => {
      const newSet = new Set(prev);
      sprint.tickets.forEach((ticket) => {
        if (checked) {
          newSet.add(ticket.id);
        } else {
          newSet.delete(ticket.id);
        }
      });
      return newSet;
    });
  };

  const handleSelectAllInBacklog = (checked: boolean) => {
    setSelectedTicketIds((prev) => {
      const newSet = new Set(prev);
      backlogTicketsToDisplay.forEach((ticket) => {
        if (checked) {
          newSet.add(ticket.id);
        } else {
          newSet.delete(ticket.id);
        }
      });
      return newSet;
    });
  };

  const numSelected = selectedTicketIds.size;

  const handleDeleteSelected = () => {
    const ticketIdsToDelete = Array.from(selectedTicketIds);
    // Defer deletion to parent so it can show the confirmation dialog
    if (onDeleteTickets) {
      onDeleteTickets(ticketIdsToDelete);
    }
    // Do not mutate local lists or clear selection here; wait for parent-confirmed delete
  };

  // Close the selection toolbar when parent confirms deletion
  useEffect(() => {
    const clearSelection = () => setSelectedTicketIds(new Set());
    window.addEventListener(
      "clear-backlog-selection",
      clearSelection as EventListener
    );
    return () =>
      window.removeEventListener(
        "clear-backlog-selection",
        clearSelection as EventListener
      );
  }, []);

  const handleSaveNewTicket = (
    title: string,
    type: "Task" | "Bug" | "Story" | "Request" | "Feature"
  ) => {
    if (creatingInContainer) {
      // Map the string type to TicketType enum
      let enumType: TicketType;
      switch (type) {
        case "Task":
          enumType = TicketType.Task;
          break;
        case "Bug":
          enumType = TicketType.Bug;
          break;
        case "Story":
          enumType = TicketType.Story;
          break;
        case "Request":
          enumType = TicketType.Request;
          break;
        case "Feature":
          enumType = TicketType.Feature;
          break;
        default:
          enumType = TicketType.Task;
      }
      // Create the ticket via parent component
      onTicketCreate(title, enumType, creatingInContainer);
      setCreatingInContainer(null);
    }
  };

  // Handle opening the start sprint modal
  const handleStartSprintClick = (sprint: BacklogItem) => {
    setSprintToStart(sprint);
    dispatch({
      type: "SET_MODAL_OPEN",
      payload: { modal: "startSprint", isOpen: true },
    });
  };

  // Handle starting the sprint from modal
  const handleStartSprint = (sprintData: {
    name: string;
    duration: string;
    startDate: Date;
    endDate: Date;
    goal: string;
  }) => {
    if (!sprintToStart) return;

    // Find the sprint in global state to get its ID
    const globalSprint = state.jiraState.sprints.find(
      (s) => s.name === sprintToStart.title
    );
    if (globalSprint) {
      // Start the sprint
      dispatch({
        type: "START_SPRINT",
        payload: globalSprint.id,
      });
      // Update the sprint with the form data
      const updatedSprint: Sprint = {
        ...globalSprint,
        name: sprintData.name,
        goal: sprintData.goal,
        startDate: dateToISOStringLocal(sprintData.startDate),
        endDate: dateToISOStringLocal(sprintData.endDate),
        status: SprintStatus.InProgress,
        updatedAt: new Date().toISOString(),
      };

      const sprintTicketIds = new Set(
        (sprintToStart?.tickets || []).map((ticket) => ticket.id)
      );

      dispatch({
        type: "UPDATE_SPRINT",
        payload: updatedSprint,
      });

      // Propagate updated sprint timestamps to all tickets in this sprint
      if (sprintToStart?.tickets?.length) {
        sprintToStart.tickets.forEach((ticket) => {
          const updatedTicket = {
            ...ticket,
            sprintId: updatedSprint.id,
          } as Ticket;
          dispatch({ type: "UPDATE_TICKET", payload: updatedTicket });
          onUpdateTicket(updatedTicket);
        });
        setInternalBacklogItems((prev) =>
          prev.map((t) =>
            sprintTicketIds.has(t.id) ? { ...t, sprintId: updatedSprint.id } : t
          )
        );
      }
      // Update local sprint representation
      setInternalSprints((prev) =>
        prev.map((s) => {
          if (
            s.id === sprintToStart.id ||
            s.id === updatedSprint.id ||
            s.title === sprintToStart.title
          ) {
            const updatedTickets =
              s.tickets.length && sprintTicketIds.size
                ? s.tickets.map((t) =>
                    sprintTicketIds.has(t.id)
                      ? { ...t, sprintId: updatedSprint.id }
                      : t
                  )
                : s.tickets;
            return {
              ...s,
              id: updatedSprint.id,
              title: sprintData.name,
              boardId: updatedSprint.boardId ?? s.boardId,
              status: SprintStatus.InProgress,
              tickets: updatedTickets,
            };
          }
          return s;
        })
      );

      // Ensure the sprint is included in the board's active sprints
      const sprintBoardId = updatedSprint.boardId;
      const targetBoard = sprintBoardId
        ? state.jiraState.boards.find((b) => b.id === sprintBoardId)
        : state.jiraState.boards[0];
      if (targetBoard) {
        const alreadyActive = (targetBoard.activeSprints || []).some(
          (s) => s.id === updatedSprint.id
        );
        const updatedBoard = {
          ...targetBoard,
          activeSprints: alreadyActive
            ? targetBoard.activeSprints
            : [...(targetBoard.activeSprints || []), updatedSprint],
          updatedAt: new Date().toISOString(),
        } as any;
        dispatch({ type: "UPDATE_BOARD", payload: updatedBoard });
      }

      // Toast notification: Sprint started
      const toastId = `toast-${Date.now()}`;
      dispatch({
        type: "ADD_TOAST",
        payload: {
          id: toastId,
          title: "Sprint started",
          description: (
            <span>
              We've filtered the board to show your new sprint. Good luck, team!
            </span>
          ),
          open: true,
          variant: "default",
        },
      });

      // Auto-dismiss after 4 seconds
      setTimeout(() => {
        dispatch({
          type: "REMOVE_TOAST",
          payload: toastId,
        });
      }, 4000);

      // Close modal and navigate
      dispatch({
        type: "SET_MODAL_OPEN",
        payload: { modal: "startSprint", isOpen: false },
      });
      setSprintToStart(null);

      // Navigate to the board page
      // Find the board associated with this sprint to get project ID
      const sprintBoard = state.jiraState.boards.find(
        (b) => b.id === updatedSprint.boardId
      );
      const projectIdForLink =
        state.uiState.currentProject?.id ||
        sprintBoard?.projectId ||
        state.jiraState.projects[0]?.id;

      if (projectIdForLink) {
        router.push(`/projects/${projectIdForLink}/board`);
      }
    }
  };

  // Handle opening the complete sprint modal
  const handleCompleteSprintClick = (sprint: BacklogItem) => {
    setSprintToComplete(sprint);
    dispatch({
      type: "SET_MODAL_OPEN",
      payload: { modal: "completeSprint", isOpen: true },
    });
  };

  // Handle completing the sprint from modal
  const handleCompleteSprint = (sprintData: {
    sprintId: string;
    moveOpenItemsTo: string;
  }) => {
    if (!sprintToComplete) return;

    // Find the sprint in global state
    const globalSprint = state.jiraState.sprints.find(
      (s) => s.name === sprintToComplete.title || s.id === sprintToComplete.id
    );

    if (globalSprint) {
      // Complete the sprint
      dispatch({
        type: "COMPLETE_SPRINT",
        payload: globalSprint.id,
      });

      // Handle moving open tickets
      const openTickets = sprintToComplete.tickets.filter(
        (ticket) => ticket.status !== "done"
      );

      if (openTickets.length > 0) {
        if (sprintData.moveOpenItemsTo === "new-sprint") {
          // Create a new sprint with incremented name
          const numberMatch = sprintToComplete.title.match(/(\d+)$/);
          let newSprintName: string;

          if (numberMatch) {
            const currentNumber = parseInt(numberMatch[1]);
            const nextNumber = currentNumber + 1;
            newSprintName = sprintToComplete.title.replace(
              /(\d+)$/,
              nextNumber.toString()
            );
          } else {
            newSprintName = `${sprintToComplete.title} 2`;
          }

          // Calculate the new sprint ID (same logic as in the reducer)
          const newSprintId = `SPR-${state.jiraState.sprints.length + 1}`;

          // Create new sprint
          const now = new Date().toISOString();
          // Find the board for the current project instead of always using the first board
          const currentProject = state.uiState.currentProject;
          const board = currentProject
            ? state.jiraState.boards.find(
                (b) => b.projectId === currentProject.id
              ) || state.jiraState.boards[0]
            : state.jiraState.boards[0];
          if (board) {
            dispatch({
              type: "CREATE_SPRINT",
              payload: {
                name: newSprintName,
                goal: "",
                startDate: now,
                endDate: now,
                board: board!,
              },
            });

            // Create the sprint object that will be created
            const newSprint: Sprint = {
              id: newSprintId,
              name: newSprintName,
              goal: "",
              startDate: now,
              endDate: now,
              boardId: board.id,
              tickets: [],
              status: SprintStatus.Upcoming,
              createdAt: now,
              updatedAt: now,
            };

            // Move tickets to the new sprint
            openTickets.forEach((ticket) => {
              const updatedTicket = {
                ...ticket,
                sprintId: newSprint.id,
              } as Ticket;
              dispatch({ type: "UPDATE_TICKET", payload: updatedTicket });
              // Inform parent so its local state updates immediately
              onUpdateTicket(updatedTicket);
            });

            // Update local state immediately to reflect the changes
            setInternalBacklogItems((prev) =>
              prev.map((ticket) =>
                openTickets.find((openTicket) => openTicket.id === ticket.id)
                  ? { ...ticket, sprintId: newSprint.id }
                  : ticket
              )
            );

            // Add the new sprint to local sprints with the moved tickets
            const newBacklogItem: BacklogItem = {
              id: newSprintId,
              title: newSprintName,
              tickets: openTickets.map((ticket) => ({
                ...ticket,
                sprintId: newSprint.id,
              })),
              boardId: board.id,
              status: SprintStatus.Upcoming,
            };

            setInternalSprints((prev) => [...prev, newBacklogItem]);
          }
        } else if (sprintData.moveOpenItemsTo === "backlog") {
          // Move tickets to backlog
          openTickets.forEach((ticket) => {
            const updatedTicket = { ...ticket, sprintId: undefined } as Ticket;
            dispatch({ type: "UPDATE_TICKET", payload: updatedTicket });
            // Inform parent so its local state updates immediately
            onUpdateTicket(updatedTicket);
          });

          // Update local state immediately
          setInternalBacklogItems((prev) =>
            prev.map((ticket) =>
              openTickets.find((openTicket) => openTicket.id === ticket.id)
                ? { ...ticket, sprintId: undefined }
                : ticket
            )
          );
        } else {
          // Move to another sprint
          const targetSprint = state.jiraState.sprints.find(
            (s) => s.id === sprintData.moveOpenItemsTo
          );
          if (targetSprint) {
            openTickets.forEach((ticket) => {
              const updatedTicket = {
                ...ticket,
                sprintId: targetSprint.id,
              } as Ticket;
              dispatch({ type: "UPDATE_TICKET", payload: updatedTicket });
              // Inform parent so its local state updates immediately
              onUpdateTicket(updatedTicket);
            });

            // Update local state immediately
            setInternalBacklogItems((prev) =>
              prev.map((ticket) =>
                openTickets.find((openTicket) => openTicket.id === ticket.id)
                  ? { ...ticket, sprintId: targetSprint.id }
                  : ticket
              )
            );

            // Update the target sprint in local sprints to include the moved tickets
            setInternalSprints((prev) =>
              prev.map((sprint) =>
                sprint.id === targetSprint.id
                  ? {
                      ...sprint,
                      tickets: [
                        ...sprint.tickets,
                        ...openTickets.map((ticket) => ({
                          ...ticket,
                          sprintId: targetSprint.id,
                        })),
                      ],
                    }
                  : sprint
              )
            );
          }
        }
      }

      // Remove the moved tickets from the completed sprint in local state
      setInternalSprints((prev) =>
        prev.map((sprint) =>
          sprint.id === sprintToComplete.id ||
          sprint.title === sprintToComplete.title
            ? {
                ...sprint,
                status: SprintStatus.Completed,
                tickets: sprint.tickets.filter(
                  (ticket) => ticket.status === "done"
                ),
              }
            : sprint
        )
      );

      // Toast notification: Sprint completed
      const completionToastId = `toast-${Date.now()}`;
      dispatch({
        type: "ADD_TOAST",
        payload: {
          id: completionToastId,
          title: "Sprint completed",
          description: (
            <span>
              Sprint "{sprintToComplete.title}" has been completed successfully.
            </span>
          ),
          open: true,
          variant: "default",
        },
      });

      // Auto-dismiss after 4 seconds
      setTimeout(() => {
        dispatch({
          type: "REMOVE_TOAST",
          payload: completionToastId,
        });
      }, 4000);
    }

    dispatch({
      type: "SET_MODAL_OPEN",
      payload: { modal: "completeSprint", isOpen: false },
    });
    setSprintToComplete(null);
  };

  // Handle opening edit modal
  const handleEditSprintClick = (sprint: BacklogItem) => {
    setSprintToEdit(sprint);
    dispatch({
      type: "SET_MODAL_OPEN",
      payload: { modal: "editSprint", isOpen: true },
    });
  };

  // Handle sprint update from modal
  const handleUpdateSprint = (updates: {
    id: string;
    name: string;
    startDate?: Date | null;
    endDate?: Date | null;
    goal?: string;
  }) => {
    const globalSprint = state.jiraState.sprints.find(
      (s) => s.id === updates.id || s.name === sprintToEdit?.title
    );
    if (globalSprint) {
      const updated: Sprint = {
        ...globalSprint,
        name: updates.name,
        goal: updates.goal ?? globalSprint.goal,
        startDate: updates.startDate
          ? dateToISOStringLocal(updates.startDate)
          : globalSprint.startDate,
        endDate: updates.endDate
          ? dateToISOStringLocal(updates.endDate)
          : globalSprint.endDate,
        updatedAt: new Date().toISOString(),
      };
      dispatch({ type: "UPDATE_SPRINT", payload: updated });

      // Propagate updated sprint to tickets referencing it (keep timestamps consistent)
      const allLocalTickets = [
        ...internalSprints.flatMap((s) => s.tickets),
        ...internalBacklogItems,
      ];
      const affectedIds = new Set(
        allLocalTickets
          .filter((t) => t.sprintId === updated.id)
          .map((t) => t.id)
      );
      if (affectedIds.size > 0) {
        // Global update
        state.jiraState.tickets.forEach((t) => {
          if (affectedIds.has(t.id)) {
            const updatedTicket = { ...t, sprintId: updated.id } as Ticket;
            dispatch({ type: "UPDATE_TICKET", payload: updatedTicket });
            onUpdateTicket(updatedTicket);
          }
        });
        // Local updates
        setInternalSprints((prev) =>
          prev.map((s) =>
            s.id === (sprintToEdit?.id || updated.id)
              ? {
                  ...s,
                  title: updates.name,
                  tickets: s.tickets.map((t) =>
                    t.sprintId === updated.id
                      ? { ...t, sprintId: updated.id }
                      : t
                  ),
                }
              : {
                  ...s,
                  tickets: s.tickets.map((t) =>
                    t.sprintId === updated.id
                      ? { ...t, sprintId: updated.id }
                      : t
                  ),
                }
          )
        );
        setInternalBacklogItems((prev) =>
          prev.map((t) =>
            t.sprintId === updated.id ? { ...t, sprintId: updated.id } : t
          )
        );
      } else {
        // Still update sprint title locally if no tickets were matched in local cache
        setInternalSprints((prev) =>
          prev.map((s) =>
            s.id === (sprintToEdit?.id || updates.id)
              ? { ...s, title: updates.name }
              : s
          )
        );
      }

      // Update board active sprint entry if present
      const targetBoard = state.jiraState.boards.find((b) =>
        (b.activeSprints || []).some((s) => s.id === updated.id)
      );
      if (targetBoard) {
        const newBoard = {
          ...targetBoard,
          activeSprints: (targetBoard.activeSprints || []).map((s) =>
            s.id === updated.id ? updated : s
          ),
          updatedAt: new Date().toISOString(),
        } as any;
        dispatch({ type: "UPDATE_BOARD", payload: newBoard });
      }

      // Update local reference
      setInternalSprints((prev) =>
        prev.map((s) =>
          s.id === (sprintToEdit?.id || updates.id)
            ? { ...s, title: updates.name }
            : s
        )
      );

      const updateToastId = `toast-${Date.now()}`;
      dispatch({
        type: "ADD_TOAST",
        payload: {
          id: updateToastId,
          title: "Sprint updated",
          description: updates.name,
          open: true,
        },
      });

      // Auto-dismiss after 3 seconds
      setTimeout(() => {
        dispatch({
          type: "REMOVE_TOAST",
          payload: updateToastId,
        });
      }, 3000);
    }
    dispatch({
      type: "SET_MODAL_OPEN",
      payload: { modal: "editSprint", isOpen: false },
    });
    setSprintToEdit(null);
  };

  // Handle delete sprint
  const handleDeleteSprint = () => {
    if (!sprintToDelete) return;
    // Move tickets in the sprint to backlog (unset sprint)
    const tickets = sprintToDelete.tickets || [];
    tickets.forEach((t) => {
      const updated = { ...t, sprintId: undefined } as Ticket;
      dispatch({ type: "UPDATE_TICKET", payload: updated });
      onUpdateTicket(updated);
    });

    // Update local state: remove sprint and keep tickets in internalBacklogItems
    setInternalSprints((prev) =>
      prev.filter((s) => s.id !== sprintToDelete.id)
    );
    setInternalBacklogItems((prev) => {
      const toRestoreIds = new Set(tickets.map((t) => t.id));
      const restored = prev.map((t) =>
        toRestoreIds.has(t.id) ? { ...t, sprintId: undefined } : t
      );
      // Ensure all tickets exist in list
      tickets.forEach((t) => {
        if (!restored.find((r) => r.id === t.id))
          restored.push({ ...t, sprintId: undefined });
      });
      return restored;
    });

    // Delete sprint from global state
    const globalSprint = state.jiraState.sprints.find(
      (s) => s.id === sprintToDelete.id || s.name === sprintToDelete.title
    );
    if (globalSprint) {
      dispatch({ type: "DELETE_SPRINT", payload: globalSprint.id });
    }

    // Remove from any board.activeSprints
    state.jiraState.boards.forEach((b) => {
      if (
        (b.activeSprints || []).some(
          (s) => s.id === (globalSprint?.id || sprintToDelete.id)
        )
      ) {
        const newBoard = {
          ...b,
          activeSprints: (b.activeSprints || []).filter(
            (s) => s.id !== (globalSprint?.id || sprintToDelete.id)
          ),
          updatedAt: new Date().toISOString(),
        } as any;
        dispatch({ type: "UPDATE_BOARD", payload: newBoard });
      }
    });

    dispatch({
      type: "SET_MODAL_OPEN",
      payload: { modal: "deleteSprint", isOpen: false },
    });
    setSprintToDelete(null);

    const deleteToastId = `toast-${Date.now()}`;
    dispatch({
      type: "ADD_TOAST",
      payload: {
        id: deleteToastId,
        title: "Sprint deleted",
        description: sprintToDelete.title,
        open: true,
      },
    });

    // Auto-dismiss after 3 seconds
    setTimeout(() => {
      dispatch({
        type: "REMOVE_TOAST",
        payload: deleteToastId,
      });
    }, 3000);
  };

  // Drag and drop functionality
  const handleDragStart = (
    e: DragEvent,
    ticket: Ticket,
    containerId: string
  ) => {
    // Check if user has drag/drop permissions
    if (!canDragDrop) {
      e.preventDefault();
      return;
    }

    // Find the index of the ticket in its container
    const sourceIndex =
      containerId === "backlog"
        ? backlogTicketsToDisplay.findIndex((t) => t.id === ticket.id)
        : internalSprints
            .find((s) => s.id === containerId)
            ?.tickets.findIndex((t) => t.id === ticket.id) || 0;

    // Set the data to be transferred
    e.dataTransfer.setData("text/plain", ticket.id);
    e.dataTransfer.effectAllowed = "move";

    // Custom drag image supporting multi-select preview
    try {
      const selectedIds = Array.from(selectedTicketIds);
      const isBulk = selectedIds.length > 1 && selectedIds.includes(ticket.id);
      const preview = document.createElement("div");
      preview.style.position = "absolute";
      preview.style.top = "-9999px";
      preview.style.left = "-9999px";
      preview.style.background = "rgba(255,255,255,0.95)";
      preview.style.border = "1px solid #cbd5e1";
      preview.style.borderRadius = "6px";
      preview.style.boxShadow = "0 4px 12px rgba(0,0,0,0.12)";
      preview.style.padding = "8px 10px";
      preview.style.font =
        "12px system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial";
      preview.style.color = "#0f172a";
      preview.style.pointerEvents = "none";
      if (isBulk) {
        preview.innerText = `${selectedIds.length} items`;
      } else {
        preview.innerText = `${ticket.id}: ${ticket.title}`;
      }
      document.body.appendChild(preview);
      e.dataTransfer.setDragImage(preview, 10, 10);
      // Clean up shortly after
      setTimeout(() => {
        try {
          document.body.removeChild(preview);
        } catch {}
      }, 0);
    } catch {}

    // Store the dragged item information
    setDraggedItem({
      ticket,
      sourceContainerId: containerId,
      sourceIndex,
    });

    // Small delay to allow the browser to create the drag image before applying visual effects
    setTimeout(() => {
      // Any additional visual effects for the dragged item can go here
    }, 0);
  };

  const handleDragEnd = () => {
    // Clear drag state
    setDraggedItem(null);
    setDropIndicator(null);

    // Clear any timeout if it exists
    if (dragTimeout.current) {
      clearTimeout(dragTimeout.current);
      dragTimeout.current = null;
    }
  };

  const handleDragOver = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!draggedItem) return;

    e.dataTransfer.dropEffect = "move";

    // Get the container ID from the event target
    const targetContainer = findDropContainer(e.target as HTMLElement);
    if (!targetContainer) return;

    const { containerId, element } = targetContainer;

    // Find the closest ticket element to determine the drop position
    const ticketElements = Array.from(element.querySelectorAll(".ticket-card"));

    // Determine drop index based on mouse position relative to ticket elements
    const dropIndex = findDropIndex(e, ticketElements);

    // Update the drop indicator
    setDropIndicator({
      containerId,
      index: dropIndex,
    });
  };

  const handleDragLeave = (e: DragEvent) => {
    // Only clear the drop indicator if we're leaving the drop zone completely
    if (
      !e.relatedTarget ||
      !(e.currentTarget as Node).contains(e.relatedTarget as Node)
    ) {
      // Add a small delay to prevent flickering when moving between elements
      if (dragTimeout.current) {
        clearTimeout(dragTimeout.current);
      }

      dragTimeout.current = setTimeout(() => {
        setDropIndicator(null);
        dragTimeout.current = null;
      }, 50);
    }
  };

  const handleDrop = (e: DragEvent, targetContainerId: string) => {
    e.preventDefault();
    e.stopPropagation();

    if (!draggedItem) return;

    const { ticket, sourceContainerId, sourceIndex } = draggedItem;

    // Derive target info, falling back to computing on drop if needed
    let targetId = dropIndicator?.containerId as string | undefined;
    let targetIndex = dropIndicator?.index as number | undefined;
    if (!targetId || targetIndex === undefined) {
      const targetContainer = findDropContainer(e.target as HTMLElement);
      if (!targetContainer) {
        setDraggedItem(null);
        setDropIndicator(null);
        return;
      }
      targetId = targetContainer.containerId;
      const ticketElements = Array.from(
        targetContainer.element.querySelectorAll(".ticket-card")
      );
      targetIndex = findDropIndex(e, ticketElements);
    }

    // Only proceed if we have valid source and target information
    if (targetId !== targetContainerId) return;

    // Special case for reordering within the same container (supports bulk)
    if (sourceContainerId === targetContainerId) {
      const selectedIds = new Set(selectedTicketIds);
      const isBulk = selectedIds.size > 1 && selectedIds.has(ticket.id);

      // Reorder within backlog
      if (sourceContainerId === "backlog") {
        const newBacklogItems = [...internalBacklogItems];
        const currentBacklog = newBacklogItems.filter((t) => !t.sprintId);

        const groupIds = isBulk
          ? currentBacklog.filter((t) => selectedIds.has(t.id)).map((t) => t.id)
          : [ticket.id];
        if (groupIds.length === 0) {
          setDraggedItem(null);
          setDropIndicator(null);
          return;
        }

        // Remove group from full array preserving order
        const removedGroup: Ticket[] = [];
        for (const id of groupIds) {
          const idx = newBacklogItems.findIndex((t) => t.id === id);
          if (idx !== -1) {
            removedGroup.push(newBacklogItems[idx]);
            newBacklogItems.splice(idx, 1);
          }
        }

        // Recompute filtered backlog after removal
        const filteredBacklog = newBacklogItems.filter((t) => !t.sprintId);
        const adjustedTargetIndex = Math.min(
          Math.max(targetIndex, 0),
          filteredBacklog.length
        );

        // Determine insert index in the full array
        let insertIndex = newBacklogItems.length;
        if (adjustedTargetIndex < filteredBacklog.length) {
          const targetItemId = filteredBacklog[adjustedTargetIndex]?.id;
          if (targetItemId)
            insertIndex = newBacklogItems.findIndex(
              (t) => t.id === targetItemId
            );
        }

        // Insert group
        newBacklogItems.splice(insertIndex, 0, ...removedGroup);
        setInternalBacklogItems(newBacklogItems);
        setDraggedItem(null);
        setDropIndicator(null);
        return;
      }

      // Reorder within a sprint
      const sprintIndex = internalSprints.findIndex(
        (s) => s.id === sourceContainerId
      );
      if (sprintIndex >= 0) {
        const newSprints = [...internalSprints];
        const sprintTickets = [...newSprints[sprintIndex].tickets];
        const groupIds =
          selectedTicketIds.size > 1 && selectedIds.has(ticket.id)
            ? sprintTickets
                .filter((t) => selectedTicketIds.has(t.id))
                .map((t) => t.id)
            : [ticket.id];

        // Remove group preserving order
        const removedGroup: Ticket[] = [];
        for (const id of groupIds) {
          const idx = sprintTickets.findIndex((t) => t.id === id);
          if (idx !== -1) {
            removedGroup.push(sprintTickets[idx]);
            sprintTickets.splice(idx, 1);
          }
        }

        const adjustedTargetIndex = Math.min(
          Math.max(targetIndex, 0),
          sprintTickets.length
        );
        sprintTickets.splice(adjustedTargetIndex, 0, ...removedGroup);

        newSprints[sprintIndex] = {
          ...newSprints[sprintIndex],
          tickets: sprintTickets,
        };
        setInternalSprints(newSprints);
        setDraggedItem(null);
        setDropIndicator(null);
        return;
      }
    }

    // Handle moving between different containers (supports bulk by moving all selected in same source container)
    const newSprints = [...internalSprints];
    const newBacklogItems = [...internalBacklogItems];

    // Remove the ticket from its source FIRST
    const selectedIds = new Set(selectedTicketIds);
    const isBulk = selectedIds.size > 1 && selectedIds.has(ticket.id);
    const sourceTickets =
      sourceContainerId === "backlog"
        ? newBacklogItems.filter((t) => !t.sprintId)
        : newSprints.find((s) => s.id === sourceContainerId)?.tickets || [];
    const groupIds = isBulk
      ? sourceTickets.filter((t) => selectedIds.has(t.id)).map((t) => t.id)
      : [ticket.id];

    const removedGroup: Ticket[] = [];
    if (sourceContainerId === "backlog") {
      for (const id of groupIds) {
        const idx = newBacklogItems.findIndex((t) => t.id === id);
        if (idx !== -1) {
          removedGroup.push(newBacklogItems[idx]);
          newBacklogItems.splice(idx, 1);
        }
      }
    } else {
      const sprintIndex = newSprints.findIndex(
        (s) => s.id === sourceContainerId
      );
      if (sprintIndex >= 0) {
        for (const id of groupIds) {
          const idx = newSprints[sprintIndex].tickets.findIndex(
            (t) => t.id === id
          );
          if (idx !== -1) {
            removedGroup.push(newSprints[sprintIndex].tickets[idx]);
            newSprints[sprintIndex].tickets.splice(idx, 1);
          }
        }
      }
    }

    // Add the ticket to its target AFTER removal
    if (targetContainerId === "backlog") {
      // Add group to backlog with sprint undefined
      const filteredBacklog = newBacklogItems.filter((t) => !t.sprintId);
      const adjustedTargetIndex = Math.min(
        Math.max(targetIndex, 0),
        filteredBacklog.length
      );
      // Determine insert index in full array
      let insertIndex = newBacklogItems.length;
      if (adjustedTargetIndex < filteredBacklog.length) {
        const targetTicket = filteredBacklog[adjustedTargetIndex];
        if (targetTicket) {
          const actualTargetIndex = newBacklogItems.findIndex(
            (t) => t.id === targetTicket.id
          );
          if (actualTargetIndex >= 0) insertIndex = actualTargetIndex;
        }
      }
      const updatedGroup = removedGroup.map((t) => ({
        ...t,
        sprintId: undefined,
      })) as Ticket[];
      newBacklogItems.splice(insertIndex, 0, ...updatedGroup);
    } else {
      // Add group to sprint
      const sprintIndex = newSprints.findIndex(
        (s) => s.id === targetContainerId
      );
      if (sprintIndex >= 0) {
        const resolvedSprintFromBacklog: Sprint | undefined =
          state.jiraState.sprints.find((s) => s.id === targetContainerId);
        const resolvedSprintFromSprintTickets: Sprint | undefined =
          state.jiraState.sprints.find((s) => s.id === targetContainerId);
        const now = new Date().toISOString();
        const fallbackSprint: Sprint = {
          id: targetContainerId,
          name: newSprints[sprintIndex].title,
          goal: "",
          startDate: now,
          endDate: now,
          boardId: (() => {
            const currentProject = state.uiState.currentProject;
            const projectBoard = currentProject
              ? state.jiraState.boards.find(
                  (b) => b.projectId === currentProject.id
                )
              : null;
            return (
              backlogItems[0]?.boardId ||
              projectBoard?.id ||
              state.jiraState.boards[0]?.id
            );
          })(),
          tickets: [],
          status: SprintStatus.InProgress,
          createdAt: now,
          updatedAt: now,
        } as Sprint;
        const targetSprintObject: Sprint =
          resolvedSprintFromBacklog ||
          resolvedSprintFromSprintTickets ||
          fallbackSprint;

        const updatedGroup = removedGroup.map((t) => ({
          ...t,
          sprintId: targetSprintObject.id,
        })) as Ticket[];
        const insertionIndex = Math.min(
          Math.max(targetIndex, 0),
          newSprints[sprintIndex].tickets.length
        );
        newSprints[sprintIndex].tickets.splice(
          insertionIndex,
          0,
          ...updatedGroup
        );
      }
    }

    // Update state atomically to prevent race conditions
    setInternalSprints(deduplicateSprintTickets(newSprints));
    setInternalBacklogItems(deduplicateBacklogItems(newBacklogItems));

    // Update the parent component with the final state
    // Update parent for each affected ticket and persist via reducer
    const movedIds = removedGroup.map((t) => t.id);
    movedIds.forEach((id) => {
      const updated = state.jiraState.tickets.find((t) => t.id === id);
      if (!updated) return;
      const finalTicket: Ticket = { ...updated } as Ticket;
      if (targetContainerId === "backlog") {
        finalTicket.sprintId = undefined;
        onUpdateTicket(finalTicket);
        removeTicketFromSprint(id, updated?.sprintId || "");
      } else {
        const sprintIndex2 = newSprints.findIndex(
          (s) => s.id === targetContainerId
        );
        const candidate =
          sprintIndex2 >= 0
            ? newSprints[sprintIndex2].tickets.find((t) => t.id === id)
            : undefined;
        if (candidate?.sprintId) finalTicket.sprintId = candidate.sprintId;
        onUpdateTicket(finalTicket);
        moveTicketToSprint(id, targetContainerId);
      }
    });

    // Clear drag state
    setDraggedItem(null);
    setDropIndicator(null);
  };

  // Helper function to find the drop container from an element
  const findDropContainer = (
    element: HTMLElement | null
  ): { containerId: string; element: HTMLElement } | null => {
    if (!element) return null;

    let current: HTMLElement | null = element;
    while (current) {
      const currentId = current.id;

      // Check if element is a drop container
      if (currentId === "backlog-drop-area") {
        return { containerId: "backlog", element: current };
      }

      // Check for sprint containers
      const matchingSprint = internalSprints.find((s) => s.id === currentId);
      if (matchingSprint) {
        return { containerId: matchingSprint.id, element: current };
      }

      current = current.parentElement;
    }

    return null;
  };

  // Helper function to find the drop index
  const findDropIndex = (e: DragEvent, ticketElements: Element[]): number => {
    if (ticketElements.length === 0) return 0;

    const mouseY = e.clientY;

    for (let i = 0; i < ticketElements.length; i++) {
      const rect = ticketElements[i].getBoundingClientRect();
      const middle = rect.top + rect.height / 2;

      if (mouseY < middle) {
        return i;
      }
    }

    // If we get here, the mouse is below all items
    return ticketElements.length;
  };

  const handleDropInSprint = (e: DragEvent, sprintId: string) => {
    handleDrop(e, sprintId);
  };

  const handleDropInBacklog = (e: DragEvent) => {
    handleDrop(e, "backlog");
  };

  return (
    <div className="flex-1 bg-neutral-50 p-4 overflow-y-auto">
      <Sheet open={isEditing} onOpenChange={setIsEditing}>
        <SheetContent>
          <div className="p-4">
            <h2 className="text-lg font-semibold">
              Edit {selectedTicketIds.size} Work Items
            </h2>
            <p className="text-sm text-text-secondary mt-1">
              Make changes to the selected items.
            </p>
            {/* Placeholder for form fields */}
            <div className="mt-4">
              <p>Edit form will be here.</p>
            </div>
            <div className="mt-6 flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setIsEditing(false)}>
                Cancel
              </Button>
              <Button onClick={() => setIsEditing(false)}>Save Changes</Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
      <div className="space-y-4">
        {/* Sprints Section */}
        <Accordion
          type="multiple"
          className="w-full"
          value={openSprintIds}
          onValueChange={setOpenSprintIds}
        >
          {internalSprints.map((sprint) => (
            <AccordionItem
              key={sprint.id}
              value={sprint.id}
              className="bg-white border border-border-primary rounded-sm"
            >
              <div className="flex items-center w-full p-2 bg-neutral-50 rounded-t-sm">
                <Checkbox
                  checked={
                    sprint.tickets.length > 0 &&
                    sprint.tickets.every((t) => selectedTicketIds.has(t.id))
                  }
                  onCheckedChange={(checked) =>
                    handleSelectAllInSprint(sprint.id, !!checked)
                  }
                  onClick={(e) => e.stopPropagation()}
                  className="mr-3"
                />
                <AccordionTrigger className="flex items-center gap-2 flex-1 p-0 text-sm font-medium text-text-secondary hover:no-underline justify-start">
                  <ChevronDown className="h-4 w-4 shrink-0 transition-transform duration-200" />
                  <span>{sprint.title}</span>
                  {getSprintDateRangeText(sprint.id, sprint.title) && (
                    <span className="text-text-tertiary text-xs">
                      ({getSprintDateRangeText(sprint.id, sprint.title)})
                    </span>
                  )}
                  <span className="text-text-tertiary">
                    ({sprint.tickets.length} work item
                    {sprint.tickets.length !== 1 ? "s" : ""})
                  </span>
                </AccordionTrigger>
                <div className="ml-auto flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 rounded-sm text-sm"
                    disabled={
                      !canEdit ||
                      (!isSprintInProgress(sprint) &&
                        sprint.tickets.length === 0)
                    }
                    onClick={() => {
                      if (isSprintInProgress(sprint)) {
                        handleCompleteSprintClick(sprint);
                      } else {
                        handleStartSprintClick(sprint);
                      }
                    }}
                  >
                    {isSprintInProgress(sprint)
                      ? "Complete sprint"
                      : "Start sprint"}
                  </Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-7 w-7">
                        <MoreHorizontal className="w-4 h-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        onClick={() => handleEditSprintClick(sprint)}
                      >
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="text-red-600"
                        onClick={() => {
                          setSprintToDelete(sprint);
                          dispatch({
                            type: "SET_MODAL_OPEN",
                            payload: { modal: "deleteSprint", isOpen: true },
                          });
                        }}
                      >
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
              <AccordionContent className="data-[state=open]:animate-none data-[state=closed]:animate-none">
                <div
                  id={sprint.id}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={(e) => handleDropInSprint(e, sprint.id)}
                  className="p-2 pt-0"
                >
                  {sprint.tickets.length === 0 ? (
                    <div className="border-2 border-dashed border-border-primary rounded-sm min-h-[80px] flex items-center justify-center h-16 text-text-tertiary text-sm">
                      Drag and drop work items here
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {sprint.tickets.map((ticket, index) => (
                        <React.Fragment key={ticket.id}>
                          {dropIndicator?.containerId === sprint.id &&
                            dropIndicator.index === index && (
                              <div className="h-1 bg-blue-500 rounded-full my-1" />
                            )}
                          <TicketCard
                            ticket={ticket}
                            onClick={() => onTicketClick(ticket)}
                            onDragStart={(e) =>
                              handleDragStart(e, ticket, sprint.id)
                            }
                            onDragEnd={handleDragEnd}
                            isChecked={selectedTicketIds.has(ticket.id)}
                            onCheckedChange={(checked) =>
                              handleTicketCheckedChange(ticket.id, checked)
                            }
                            isSelected={ticket.id === selectedTicketId}
                            onStatusChange={(newStatus) => {
                              onStatusChange(ticket.id, newStatus);
                              // Also dispatch to global state directly to ensure update
                              dispatch({
                                type: "UPDATE_TICKET",
                                payload: { ...ticket, status: newStatus },
                              });
                            }}
                            epicOptions={epicOptions}
                            onSetEpic={(epicName) => {
                              if (onSetTicketEpic) {
                                onSetTicketEpic(ticket.id, epicName);
                              } else {
                                const projectId = ticket.projectId;
                                const epic = epicName
                                  ? (state.jiraState.epics || []).find(
                                      (e) =>
                                        e.name === epicName &&
                                        e.projectId === projectId
                                    ) || null
                                  : null;
                                const updatedTicket = {
                                  ...ticket,
                                  epicId: epic?.id || undefined,
                                } as Ticket;
                                onUpdateTicket(updatedTicket);
                                dispatch({
                                  type: "UPDATE_TICKET",
                                  payload: updatedTicket,
                                });
                              }
                            }}
                            onDelete={(ticketId) => {
                              // Remove locally in sprint view
                              setInternalSprints((prev) =>
                                prev.map((s) =>
                                  s.id === sprint.id
                                    ? {
                                        ...s,
                                        tickets: s.tickets.filter(
                                          (t) => t.id !== ticketId
                                        ),
                                      }
                                    : s
                                )
                              );
                              setInternalBacklogItems((prev) =>
                                prev.filter((t) => t.id !== ticketId)
                              );
                              // Dispatch delete to global state
                              dispatch({
                                type: "DELETE_TICKET",
                                payload: ticketId,
                              });
                              // Note: avoid triggering page-level delete modal for single-item deletes
                              // Bulk delete will still use onDeleteTickets from toolbar
                              // Also clear selection for this id so the selection bar can close
                              setSelectedTicketIds((prev) => {
                                const next = new Set(prev);
                                next.delete(ticketId);
                                return next;
                              });
                            }}
                            moveTargets={internalSprints.map((s) => ({
                              id: s.id,
                              name: s.title,
                            }))}
                            onMoveToTarget={(targetId, ticketId) => {
                              setMoveTarget(targetId);
                              const ids =
                                selectedTicketIds.size > 0
                                  ? Array.from(selectedTicketIds)
                                  : [ticketId];
                              setMovingTicketIds(ids);
                              setMoveConfirmOpen(true);
                            }}
                            onBacklogPositionAction={(action) => {
                              const selectedIds = new Set(selectedTicketIds);
                              // Build group within this sprint preserving order
                              const sprintTickets = sprint.tickets;
                              const group =
                                selectedIds.size > 1 &&
                                selectedIds.has(ticket.id)
                                  ? sprintTickets.filter((t) =>
                                      selectedIds.has(t.id)
                                    )
                                  : sprintTickets.filter(
                                      (t) => t.id === ticket.id
                                    );
                              if (group.length === 0) return;
                              const groupIds = new Set(group.map((t) => t.id));

                              if (action === "up" || action === "down") {
                                // Reorder group within this sprint UI-only
                                setInternalSprints((prev) => {
                                  const next = prev.map((s) => ({
                                    ...s,
                                    tickets: [...s.tickets],
                                  }));
                                  const sIdx = next.findIndex(
                                    (s) => s.id === sprint.id
                                  );
                                  if (sIdx === -1) return prev;
                                  const list = next[sIdx].tickets;
                                  const firstIndex = list.findIndex((t) =>
                                    groupIds.has(t.id)
                                  );
                                  let lastIndex = -1;
                                  list.forEach((t, i) => {
                                    if (groupIds.has(t.id)) lastIndex = i;
                                  });
                                  if (action === "up") {
                                    if (firstIndex <= 0) return prev;
                                    const prevItem = list[firstIndex - 1];
                                    const others = list.filter(
                                      (t) => !groupIds.has(t.id)
                                    );
                                    const insertIdx = others.findIndex(
                                      (t) => t.id === prevItem.id
                                    );
                                    const merged = [...others];
                                    merged.splice(insertIdx, 0, ...group);
                                    next[sIdx].tickets = merged;
                                  } else {
                                    if (lastIndex >= list.length - 1)
                                      return prev;
                                    const nextItem = list[lastIndex + 1];
                                    const others = list.filter(
                                      (t) => !groupIds.has(t.id)
                                    );
                                    const insertIdx = others.findIndex(
                                      (t) => t.id === nextItem.id
                                    );
                                    const merged = [...others];
                                    merged.splice(insertIdx + 1, 0, ...group);
                                    next[sIdx].tickets = merged;
                                  }
                                  return next;
                                });
                                return;
                              }
                            }}
                            selectedCount={selectedTicketIds.size}
                            onBulkDeleteSelected={() => handleDeleteSelected()}
                            canEdit={canEdit}
                            canDragDrop={canDragDrop}
                          />
                        </React.Fragment>
                      ))}
                      {dropIndicator?.containerId === sprint.id &&
                        dropIndicator.index === sprint.tickets.length && (
                          <div className="h-1 bg-blue-500 rounded-full my-1" />
                        )}
                    </div>
                  )}
                </div>
                {creatingInContainer === sprint.id ? (
                  <div className="px-2 pb-2">
                    <NewTicketForm
                      onSave={handleSaveNewTicket}
                      onCancel={() => setCreatingInContainer(null)}
                    />
                  </div>
                ) : canCreate ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="pl-4 pb-2 text-text-secondary hover:text-primary-400 hover:bg-neutral-50 rounded-sm h-7"
                    onClick={() => setCreatingInContainer(sprint.id)}
                  >
                    <Plus className="w-3 h-3 mr-1" />
                    Create
                  </Button>
                ) : null}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>

        {/* Backlog Section */}
        <Accordion
          type="single"
          collapsible
          defaultValue="backlog"
          className="w-full"
        >
          <AccordionItem
            value="backlog"
            className="bg-white border border-border-primary rounded-sm"
          >
            <div className="flex items-center w-full p-2 bg-neutral-50 rounded-t-sm">
              <Checkbox
                checked={
                  backlogTicketsToDisplay.length > 0 &&
                  backlogTicketsToDisplay.every((t) =>
                    selectedTicketIds.has(t.id)
                  )
                }
                onCheckedChange={(checked) =>
                  handleSelectAllInBacklog(!!checked)
                }
                onClick={(e) => e.stopPropagation()}
                className="mr-3"
              />
              <AccordionTrigger className="flex items-center gap-2 flex-1 p-0 text-sm font-medium text-text-secondary hover:no-underline justify-start">
                <ChevronDown className="h-4 w-4 shrink-0 transition-transform duration-200" />
                <span>Backlog</span>
                <span className="text-text-tertiary">
                  ({backlogTicketsToDisplay.length} work item
                  {backlogTicketsToDisplay.length !== 1 ? "s" : ""})
                </span>
              </AccordionTrigger>
              {canEdit && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 rounded-sm text-sm ml-auto"
                  onClick={handleCreateSprint}
                >
                  Create sprint
                </Button>
              )}
            </div>
            <AccordionContent>
              <div
                id="backlog-drop-area"
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDropInBacklog}
                className="p-2 pt-0"
              >
                {backlogTicketsToDisplay.length === 0 ? (
                  <div className="border-2 border-dashed border-border-primary rounded-sm min-h-[80px] flex items-center justify-center h-16 text-text-tertiary text-sm">
                    Drag and drop work items here
                  </div>
                ) : (
                  <div className="space-y-2">
                    {backlogTicketsToDisplay.map((ticket, index) => (
                      <React.Fragment key={ticket.id}>
                        {dropIndicator?.containerId === "backlog" &&
                          dropIndicator.index === index && (
                            <div className="h-1 bg-blue-500 rounded-full my-1" />
                          )}
                        <TicketCard
                          ticket={ticket}
                          onClick={() => onTicketClick(ticket)}
                          onDragStart={(e) =>
                            handleDragStart(e, ticket, "backlog")
                          }
                          onDragEnd={handleDragEnd}
                          isChecked={selectedTicketIds.has(ticket.id)}
                          onCheckedChange={(checked) =>
                            handleTicketCheckedChange(ticket.id, checked)
                          }
                          isSelected={ticket.id === selectedTicketId}
                          onStatusChange={(newStatus) => {
                            onStatusChange(ticket.id, newStatus);
                            // Also dispatch to global state directly to ensure update
                            dispatch({
                              type: "UPDATE_TICKET",
                              payload: { ...ticket, status: newStatus },
                            });
                          }}
                          epicOptions={epicOptions}
                          onSetEpic={(epicName) => {
                            if (onSetTicketEpic) {
                              onSetTicketEpic(ticket.id, epicName);
                            } else {
                              const projectId = ticket.projectId;
                              const epic = epicName
                                ? (state.jiraState.epics || []).find(
                                    (e) =>
                                      e.name === epicName &&
                                      e.projectId === projectId
                                  ) || null
                                : null;
                              const updatedTicket = {
                                ...ticket,
                                epicId: epic?.id || undefined,
                              } as Ticket;
                              onUpdateTicket(updatedTicket);
                              dispatch({
                                type: "UPDATE_TICKET",
                                payload: updatedTicket,
                              });
                            }
                          }}
                          onDelete={(ticketId) => {
                            // Remove locally from backlog
                            setInternalBacklogItems((prev) =>
                              prev.filter((t) => t.id !== ticketId)
                            );
                            // Dispatch delete to global state
                            dispatch({
                              type: "DELETE_TICKET",
                              payload: ticketId,
                            });
                            // Note: avoid triggering page-level delete modal for single-item deletes
                            // Bulk delete will still use onDeleteTickets from toolbar
                            // Also clear selection for this id so the selection bar can close
                            setSelectedTicketIds((prev) => {
                              const next = new Set(prev);
                              next.delete(ticketId);
                              return next;
                            });
                          }}
                          moveTargets={internalSprints.map((s) => ({
                            id: s.id,
                            name: s.title,
                          }))}
                          onMoveToTarget={(targetId, ticketId) => {
                            setMoveTarget(targetId);
                            const ids =
                              selectedTicketIds.size > 0
                                ? Array.from(selectedTicketIds)
                                : [ticketId];
                            setMovingTicketIds(ids);
                            setMoveConfirmOpen(true);
                          }}
                          onBacklogPositionAction={(action) => {
                            const selectedIds = new Set(selectedTicketIds);
                            const isGroup =
                              selectedIds.size > 1 &&
                              selectedIds.has(ticket.id);
                            const currentBacklog = internalBacklogItems.filter(
                              (t) => !t.sprintId
                            );
                            const group = isGroup
                              ? currentBacklog.filter((t) =>
                                  selectedIds.has(t.id)
                                )
                              : currentBacklog.filter(
                                  (t) => t.id === ticket.id
                                );
                            if (group.length === 0) return;
                            const groupIds = new Set(group.map((t) => t.id));
                            const others = currentBacklog.filter(
                              (t) => !groupIds.has(t.id)
                            );

                            if (action === "up" || action === "down") {
                              // Find insertion reference in the "others" array
                              const firstIndex = currentBacklog.findIndex((t) =>
                                groupIds.has(t.id)
                              );
                              const lastIndex = (() => {
                                let idx = -1;
                                currentBacklog.forEach((t, i) => {
                                  if (groupIds.has(t.id)) idx = i;
                                });
                                return idx;
                              })();
                              if (action === "up") {
                                if (firstIndex <= 0) return;
                                const prevItem = currentBacklog[firstIndex - 1];
                                const insertIdx = others.findIndex(
                                  (t) => t.id === prevItem.id
                                );
                                const merged = [...others];
                                merged.splice(insertIdx, 0, ...group);
                                // Rewrite internalBacklogItems by mapping the new backlog order back into full list
                                const newOrderIds = merged.map((t) => t.id);
                                setInternalBacklogItems((prev) => {
                                  const inBacklog = prev.filter(
                                    (t) => !t.sprintId
                                  );
                                  const outside = prev.filter(
                                    (t) => t.sprintId
                                  );
                                  const reordered = newOrderIds
                                    .map(
                                      (id) =>
                                        inBacklog.find((t) => t.id === id)!
                                    )
                                    .filter(Boolean);
                                  return [...reordered, ...outside];
                                });
                                return;
                              } else {
                                if (lastIndex >= currentBacklog.length - 1)
                                  return;
                                const nextItem = currentBacklog[lastIndex + 1];
                                const insertIdx = others.findIndex(
                                  (t) => t.id === nextItem.id
                                );
                                const merged = [...others];
                                merged.splice(insertIdx + 1, 0, ...group);
                                const newOrderIds = merged.map((t) => t.id);
                                setInternalBacklogItems((prev) => {
                                  const inBacklog = prev.filter(
                                    (t) => !t.sprintId
                                  );
                                  const outside = prev.filter(
                                    (t) => t.sprintId
                                  );
                                  const reordered = newOrderIds
                                    .map(
                                      (id) =>
                                        inBacklog.find((t) => t.id === id)!
                                    )
                                    .filter(Boolean);
                                  return [...reordered, ...outside];
                                });
                                return;
                              }
                            }
                          }}
                          selectedCount={selectedTicketIds.size}
                          onBulkDeleteSelected={() => handleDeleteSelected()}
                          canEdit={canEdit}
                          canDragDrop={canDragDrop}
                        />
                      </React.Fragment>
                    ))}
                    {dropIndicator?.containerId === "backlog" &&
                      dropIndicator.index ===
                        backlogTicketsToDisplay.length && (
                        <div className="h-1 bg-blue-500 rounded-full my-1" />
                      )}
                  </div>
                )}
              </div>
              {creatingInContainer === "backlog" ? (
                <div className="px-2 pb-2">
                  <NewTicketForm
                    onSave={handleSaveNewTicket}
                    onCancel={() => setCreatingInContainer(null)}
                  />
                </div>
              ) : canCreate ? (
                <Button
                  variant="ghost"
                  size="sm"
                  className="pl-4 pb-2 text-text-secondary hover:text-primary-400 hover:bg-neutral-50 rounded-sm h-7"
                  onClick={() => setCreatingInContainer("backlog")}
                >
                  <Plus className="w-3 h-3 mr-1" />
                  Create
                </Button>
              ) : null}
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>

      {/* Floating action bar */}
      {numSelected > 0 && canEdit && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-[#505258] text-[#dddee1] py-2 px-4 rounded-xl shadow-lg flex items-center space-x-4 z-50">
          <div className="flex items-center space-x-2 text-sm font-medium pl-2 whitespace-nowrap">
            <span className="bg-[#dddee1] text-[#505258] rounded-md px-2 py-0.5">
              {numSelected}
            </span>
            <span>selected</span>
          </div>
          <div className="flex space-x-1">
            <Button
              variant="ghost"
              size="sm"
              className="h-8 px-3 text-[#dddee1] hover:bg-neutral-700 hover:text-[#dddee1]"
              onClick={handleDeleteSelected}
            >
              <Trash2 className="w-4 h-4 mr-2" /> Delete
            </Button>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-[#dddee1] hover:bg-neutral-700 hover:text-[#dddee1] rounded-sm"
            onClick={() => setSelectedTicketIds(new Set())}
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      )}
      {/* Start Sprint Modal */}
      <StartSprintModal
        open={startSprintModalOpen}
        onOpenChange={(isOpen) =>
          dispatch({
            type: "SET_MODAL_OPEN",
            payload: { modal: "startSprint", isOpen },
          })
        }
        sprint={
          sprintToStart
            ? {
                id: sprintToStart.id,
                title: sprintToStart.title,
                tickets: sprintToStart.tickets,
              }
            : null
        }
        onStartSprint={handleStartSprint}
      />

      {/* Complete Sprint Modal */}
      <CompleteSprintModal
        open={completeSprintModalOpen}
        onOpenChange={(isOpen) =>
          dispatch({
            type: "SET_MODAL_OPEN",
            payload: { modal: "completeSprint", isOpen },
          })
        }
        sprint={
          sprintToComplete
            ? {
                id: sprintToComplete.id,
                title: sprintToComplete.title,
                tickets: sprintToComplete.tickets,
              }
            : null
        }
        availableSprints={internalSprints
          .filter((s) => s.id !== sprintToComplete?.id)
          .map((s) => ({ id: s.id, name: s.title }))}
        onCompleteSprint={handleCompleteSprint}
      />

      {/* Edit Sprint Modal */}
      <EditSprintModal
        open={editSprintModalOpen}
        onOpenChange={(isOpen) =>
          dispatch({
            type: "SET_MODAL_OPEN",
            payload: { modal: "editSprint", isOpen },
          })
        }
        sprint={
          sprintToEdit
            ? {
                id: sprintToEdit.id,
                name: sprintToEdit.title,
                goal: state.jiraState.sprints.find(
                  (s) => s.id === sprintToEdit.id
                )?.goal,
                startDate: state.jiraState.sprints.find(
                  (s) => s.id === sprintToEdit.id
                )?.startDate,
                endDate: state.jiraState.sprints.find(
                  (s) => s.id === sprintToEdit.id
                )?.endDate,
              }
            : null
        }
        onUpdate={handleUpdateSprint}
      />

      {/* Delete Sprint Confirmation */}
      <Dialog
        open={deleteSprintModalOpen}
        onOpenChange={(isOpen) =>
          dispatch({
            type: "SET_MODAL_OPEN",
            payload: { modal: "deleteSprint", isOpen },
          })
        }
      >
        <DialogContent className="bg-white">
          <DialogHeader>
            <DialogTitle>Delete sprint?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-gray-600">
            This will delete the sprint "{sprintToDelete?.title}". Work items in
            this sprint will be moved back to the backlog.
          </p>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() =>
                dispatch({
                  type: "SET_MODAL_OPEN",
                  payload: { modal: "deleteSprint", isOpen: false },
                })
              }
            >
              Cancel
            </Button>
            <Button
              className="bg-red-600 hover:bg-red-700"
              onClick={handleDeleteSprint}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Move Work Items Confirmation */}
      <ConfirmDialog open={moveConfirmOpen} onOpenChange={setMoveConfirmOpen}>
        <ConfirmDialogContent className="bg-white">
          <ConfirmDialogHeader>
            <ConfirmDialogTitle className="flex items-center gap-2">
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-100">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
              </span>
              Move work item{selectedTicketIds.size > 1 ? "s" : ""}
            </ConfirmDialogTitle>
          </ConfirmDialogHeader>
          <div className="space-y-3 text-sm text-gray-800">
            {(() => {
              const effectiveIds =
                movingTicketIds.length > 0
                  ? movingTicketIds
                  : selectedTicketIds.size > 0
                  ? Array.from(selectedTicketIds)
                  : selectedTicketId
                  ? [selectedTicketId]
                  : [];
              const names = effectiveIds
                .map((id) => state.jiraState.tickets.find((t) => t.id === id))
                .filter(Boolean)
                .map((t) => t!.id)
                .slice(0, 3);
              const extra = Math.max(0, effectiveIds.length - names.length);
              const fromSprintName = (() => {
                // If all selected share same sprint name, show it; else show 'multiple sprints'
                const sprints = new Set(
                  effectiveIds.map((id) => {
                    const ticket = state.jiraState.tickets.find(
                      (t) => t.id === id
                    );
                    if (!ticket?.sprintId) return "Backlog";
                    const sprint = state.jiraState.sprints.find(
                      (s) => s.id === ticket.sprintId
                    );
                    return sprint?.name || "Backlog";
                  })
                );
                return sprints.size === 1
                  ? Array.from(sprints)[0]
                  : "multiple sources";
              })();
              const destName =
                moveTarget === "backlog"
                  ? "Backlog"
                  : internalSprints.find((s) => s.id === moveTarget)?.title ||
                    "Sprint";
              return (
                <>
                  <div>
                    <span className="font-semibold">
                      {names.join(", ")}
                      {extra > 0 ? ` and ${extra} more` : ""}
                    </span>
                    {` will be moved from `}
                    <span className="font-semibold">{fromSprintName}</span>
                    {` to `}
                    <span className="font-semibold">{destName}</span>.
                  </div>
                </>
              );
            })()}
          </div>
          <ConfirmDialogFooter>
            <Button variant="outline" onClick={() => setMoveConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (!moveTarget) {
                  setMoveConfirmOpen(false);
                  return;
                }
                const effectiveIds =
                  movingTicketIds.length > 0
                    ? movingTicketIds
                    : selectedTicketIds.size > 0
                    ? Array.from(selectedTicketIds)
                    : selectedTicketId
                    ? [selectedTicketId]
                    : [];
                if (moveTarget === "backlog") {
                  effectiveIds.forEach((id) => {
                    const t = state.jiraState.tickets.find(
                      (tt) => tt.id === id
                    );
                    if (!t) return;
                    const updated = { ...t, sprintId: undefined } as Ticket;
                    dispatch({ type: "UPDATE_TICKET", payload: updated });
                    onUpdateTicket(updated);
                    removeTicketFromSprint(id, updated?.sprintId || "");
                  });

                  // Update local state immediately to reflect the changes
                  setInternalSprints((prev) =>
                    prev.map((sprint) => ({
                      ...sprint,
                      tickets: sprint.tickets.filter(
                        (ticket) => !effectiveIds.includes(ticket.id)
                      ),
                    }))
                  );

                  setInternalBacklogItems((prev) => {
                    // Remove any duplicates and add the moved tickets to backlog
                    const existingIds = new Set(prev.map((t) => t.id));
                    const movedTickets = effectiveIds
                      .map((id) =>
                        state.jiraState.tickets.find((t) => t.id === id)
                      )
                      .filter(Boolean)
                      .map((t) => ({ ...t!, sprint: undefined }))
                      .filter((t) => !existingIds.has(t.id));

                    return [
                      ...prev.filter((t) => !effectiveIds.includes(t.id)),
                      ...movedTickets,
                    ];
                  });

                  // Update local state immediately to reflect the changes
                  setInternalSprints((prev) =>
                    prev.map((sprint) => ({
                      ...sprint,
                      tickets: sprint.tickets.filter(
                        (ticket) => !effectiveIds.includes(ticket.id)
                      ),
                    }))
                  );

                  setInternalBacklogItems((prev) => {
                    // Remove any duplicates and add the moved tickets to backlog
                    const existingIds = new Set(prev.map((t) => t.id));
                    const movedTickets = effectiveIds
                      .map((id) =>
                        state.jiraState.tickets.find((t) => t.id === id)
                      )
                      .filter(Boolean)
                      .map((t) => ({ ...t!, sprint: undefined }))
                      .filter((t) => !existingIds.has(t.id));

                    return [
                      ...prev.filter((t) => !effectiveIds.includes(t.id)),
                      ...movedTickets,
                    ];
                  });

                  // Update local state immediately to reflect the changes
                  setInternalSprints((prev) =>
                    prev.map((sprint) => ({
                      ...sprint,
                      tickets: sprint.tickets.filter(
                        (ticket) => !effectiveIds.includes(ticket.id)
                      ),
                    }))
                  );

                  setInternalBacklogItems((prev) => {
                    // Remove any duplicates and add the moved tickets to backlog
                    const existingIds = new Set(prev.map((t) => t.id));
                    const movedTickets = effectiveIds
                      .map((id) =>
                        state.jiraState.tickets.find((t) => t.id === id)
                      )
                      .filter(Boolean)
                      .map((t) => ({ ...t!, sprint: undefined }))
                      .filter((t) => !existingIds.has(t.id));

                    return [
                      ...prev.filter((t) => !effectiveIds.includes(t.id)),
                      ...movedTickets,
                    ];
                  });

                  // Update local state immediately to reflect the changes
                  setInternalSprints((prev) =>
                    prev.map((sprint) => ({
                      ...sprint,
                      tickets: sprint.tickets.filter(
                        (ticket) => !effectiveIds.includes(ticket.id)
                      ),
                    }))
                  );

                  setInternalBacklogItems((prev) => {
                    // Remove any duplicates and add the moved tickets to backlog
                    const existingIds = new Set(prev.map((t) => t.id));
                    const movedTickets = effectiveIds
                      .map((id) =>
                        state.jiraState.tickets.find((t) => t.id === id)
                      )
                      .filter(Boolean)
                      .map((t) => ({ ...t!, sprint: undefined }))
                      .filter((t) => !existingIds.has(t.id));

                    return [
                      ...prev.filter((t) => !effectiveIds.includes(t.id)),
                      ...movedTickets,
                    ];
                  });
                } else {
                  const targetSprint = state.jiraState.sprints.find(
                    (s) => s.id === moveTarget
                  );
                  if (targetSprint) {
                    effectiveIds.forEach((id) => {
                      const t = state.jiraState.tickets.find(
                        (tt) => tt.id === id
                      );
                      if (!t) return;
                      const updated = {
                        ...t,
                        sprintId: targetSprint.id,
                      } as Ticket;
                      dispatch({ type: "UPDATE_TICKET", payload: updated });
                      onUpdateTicket(updated);
                    });
                  }
                }
                setMoveConfirmOpen(false);
                setMoveTarget(null);
                setMovingTicketIds([]);
                // Clear selection after successful move
                setSelectedTicketIds(new Set());
              }}
            >
              Confirm
            </Button>
          </ConfirmDialogFooter>
        </ConfirmDialogContent>
      </ConfirmDialog>
    </div>
  );
}
