"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  ChevronDown,
  Plus,
  Info,
  ChevronRight,
  Zap,
  Square,
  BookOpen,
  Bug,
  PlusSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppState } from "@/hooks/use-app-state";
import { useTimelineFilters } from "../../layout";
import { TicketType, StatusCategory, CreateTicketRequest } from "@/hooks/types";
import EditEpicDatesModal from "@/components/ticket/edit-epic-dates-modal";
import TicketModalRTK from "@/components/ticket/ticket-modal-rtk";
import EpicModal from "@/components/ticket/epic-modal";
import {
  useUpdateEpicMutation,
  useDeleteEpicMutation,
} from "@/hooks/apis/epics/mutations";

interface TimelineFilters {
  types: TicketType[];
  statuses: StatusCategory[];
  labels: string[];
  epics: string[];
  users: string[];
}
import "dhtmlx-gantt/codebase/dhtmlxgantt.css";

interface TimelinePageProps {
  params: Promise<{
    boardId: string;
  }>;
}

type TimelineView = "today" | "weeks" | "months" | "quarters";

export default function TimelinePage({ params }: TimelinePageProps) {
  const { state, dispatch } = useAppState();
  const updateEpicMutation = useUpdateEpicMutation();
  const deleteEpicMutation = useDeleteEpicMutation();

  const timelineFilters = useTimelineFilters() as TimelineFilters;
  const [selectedView, setSelectedView] = useState<TimelineView>("weeks");
  const [expandedEpics, setExpandedEpics] = useState<Set<string>>(new Set());
  const [isCreatingEpic, setIsCreatingEpic] = useState(false);
  const isCreatingEpicRef = useRef(false);
  const [creatingTicketForEpic, setCreatingTicketForEpic] = useState<
    string | null
  >(null);
  const creatingTicketForEpicRef = useRef<string | null>(null);
  const [editDatesModalOpen, setEditDatesModalOpen] = useState(false);
  const [selectedEpicForEdit, setSelectedEpicForEdit] = useState<string | null>(
    null
  );
  const [ticketModalOpen, setTicketModalOpen] = useState(false);
  const [selectedTicketForView, setSelectedTicketForView] = useState<
    string | null
  >(null);
  const [epicModalOpen, setEpicModalOpen] = useState(false);
  const [selectedEpicForView, setSelectedEpicForView] = useState<string | null>(
    null
  );
  const ganttRef = useRef<HTMLDivElement>(null);

  // ✅ FIX: Add a ref to track if Gantt has been initialized
  const isGanttInitialized = useRef(false);

  // Store refs for cleanup
  const eventHandlerRef = useRef<((e: Event) => void) | null>(null);
  const styleElementRef = useRef<HTMLStyleElement | null>(null);

  // Helper function to get icon HTML for ticket types
  const getTicketTypeIcon = (type: TicketType) => {
    const iconMap: Record<TicketType, { icon: string; color: string }> = {
      [TicketType.Epic]: { icon: "zap", color: "#8b5cf6" }, // purple
      [TicketType.Task]: { icon: "square", color: "#3b82f6" }, // blue
      [TicketType.Story]: { icon: "book-open", color: "#10b981" }, // green
      [TicketType.Bug]: { icon: "bug", color: "#ef4444" }, // red
      [TicketType.Subtask]: { icon: "plus-square", color: "#10b981" }, // green
      [TicketType.Request]: { icon: "square", color: "#f59e0b" }, // orange
      [TicketType.Feature]: { icon: "zap", color: "#6366f1" }, // indigo
    };

    const config = iconMap[type] || iconMap[TicketType.Task];
    return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="${
      config.color
    }" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 6px;">
      ${getIconPath(config.icon)}
    </svg>`;
  };

  // Helper function to get SVG paths for icons
  const getIconPath = (iconName: string): string => {
    const paths: Record<string, string> = {
      zap: '<polygon points="13,2 3,14 12,14 11,22 21,10 12,10 13,2"/>',
      square: '<rect width="18" height="18" x="3" y="3" rx="2"/>',
      "book-open":
        '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
      bug: '<path d="m8 2 1.88 1.88"/><path d="M14.12 3.88 16 2"/><path d="M9 7.13v-1a3.003 3.003 0 1 1 6 0v1"/><path d="M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6"/><path d="M12 20v-9"/><path d="M6.53 9C4.6 8.8 3 7.1 3 5"/><path d="M6 13H2"/><path d="M3 21c0-2.1 1.7-3.9 3.8-4"/><path d="M20.97 5c0 2.1-1.6 3.8-3.5 4"/><path d="M22 13h-4"/><path d="M17.2 17c2.1.1 3.8 1.9 3.8 4"/>',
      "plus-square":
        '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M8 12h8"/><path d="M12 8v8"/>',
    };
    return paths[iconName] || paths["square"];
  };

  // Unwrap params using React.use()
  const { boardId } = React.use(params);

  // Find the board by ID
  const board = state.jiraState.boards.find((b) => b.id === boardId);

  if (!board) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-semibold text-gray-900 mb-2">
            Board not found
          </h1>
          <p className="text-gray-600">
            The board you're looking for doesn't exist.
          </p>
        </div>
      </div>
    );
  }

  // Get all epics for this board's project
  const boardEpics = (state.jiraState.epics || []).filter(
    (epic) => epic.projectId === board.projectId
  );

  // Apply search and filters to epics
  let filteredEpics = boardEpics;

  // Apply search filter
  const searchQuery = state.uiState.search.searchQuery;
  if (searchQuery && searchQuery.trim()) {
    const query = searchQuery.toLowerCase();
    filteredEpics = filteredEpics.filter(
      (epic) =>
        epic.name.toLowerCase().includes(query) ||
        epic.id.toLowerCase().includes(query)
    );
  }

  // Apply epic filter (show only selected epics)
  if (
    timelineFilters &&
    "epics" in timelineFilters &&
    timelineFilters.epics &&
    timelineFilters.epics.length > 0
  ) {
    filteredEpics = filteredEpics.filter((epic) =>
      timelineFilters.epics!.includes(epic.id)
    );
  }

  // Apply timeline filters (filter epics based on their tickets)
  if (
    timelineFilters &&
    (timelineFilters.types.length > 0 ||
      timelineFilters.statuses.length > 0 ||
      timelineFilters.labels.length > 0 ||
      timelineFilters.users.length > 0)
  ) {
    filteredEpics = filteredEpics.filter((epic) => {
      const epicTickets = epic.tickets
        .map((ticketId) =>
          state.jiraState.tickets.find((t) => t.id === ticketId)
        )
        .filter((ticket): ticket is NonNullable<typeof ticket> =>
          Boolean(ticket)
        );

      return epicTickets.some((ticket) => {
        let matchesFilters = true;

        if (timelineFilters && timelineFilters.types.length > 0) {
          matchesFilters =
            matchesFilters && timelineFilters.types.includes(ticket.type);
        }

        if (timelineFilters && timelineFilters.statuses.length > 0) {
          matchesFilters =
            matchesFilters && timelineFilters.statuses.includes(ticket.status);
        }

        if (timelineFilters && timelineFilters.labels.length > 0) {
          matchesFilters =
            matchesFilters &&
            Boolean(
              ticket.labels &&
                ticket.labels.some((label) =>
                  timelineFilters.labels.includes(label.name)
                )
            );
        }

        if (timelineFilters && timelineFilters.users.length > 0) {
          matchesFilters =
            matchesFilters &&
            Boolean(
              ticket.assignee &&
                timelineFilters.users.includes(ticket.assignee.id)
            );
        }

        return matchesFilters;
      });
    });
  }

  // Convert epics to Gantt tasks format
  const convertTicketsToGanttData = () => {
    const tasks = { data: [] as any[], links: [] as any[] };
    let taskId = 1000; // Start with high ID to avoid conflicts

    filteredEpics.forEach((epic) => {
      // Get tickets for this epic
      const epicTickets = epic.tickets
        .map((ticketId) =>
          state.jiraState.tickets.find((t) => t.id === ticketId)
        )
        .filter((ticket): ticket is NonNullable<typeof ticket> =>
          Boolean(ticket)
        );

      // Use epic's own dates if available, otherwise calculate from tickets
      let startDate = new Date();
      let endDate = new Date(startDate.getTime() + 30 * 24 * 60 * 60 * 1000); // Default 30 days

      // Use epic's own dates if available
      if (epic.startDate) {
        startDate = new Date(epic.startDate);
      }
      if (epic.dueDate) {
        endDate = new Date(epic.dueDate);
      }

      // If epic doesn't have dates, calculate from its tickets
      if (!epic.startDate || !epic.dueDate) {
        if (epicTickets.length > 0) {
          const ticketDates = epicTickets
            .filter((ticket) => ticket.startDate || ticket.dueDate)
            .map((ticket) => ({
              start: ticket.startDate ? new Date(ticket.startDate) : null,
              end: ticket.dueDate ? new Date(ticket.dueDate) : null,
            }));

          if (ticketDates.length > 0) {
            const startDates = ticketDates
              .map((d) => d.start)
              .filter(Boolean) as Date[];
            const endDates = ticketDates
              .map((d) => d.end)
              .filter(Boolean) as Date[];

            if (!epic.startDate && startDates.length > 0) {
              startDate = new Date(
                Math.min(...startDates.map((d) => d.getTime()))
              );
            }
            if (!epic.dueDate && endDates.length > 0) {
              endDate = new Date(Math.max(...endDates.map((d) => d.getTime())));
            }
          }
        }
      }

      const isExpanded = expandedEpics.has(epic.id);

      // Add epic as parent task
      tasks.data.push({
        id: epic.id,
        text: `${epic.name} (${epicTickets.length} tickets)`,
        start_date: startDate.toISOString().split("T")[0],
        end_date: endDate.toISOString().split("T")[0],
        duration:
          Math.ceil(
            (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)
          ) + 1,
        progress: 0,
        type: "project",
        color: "#8b5cf6",
        $open: isExpanded,
        readonly: false,
        $has_child: true,
      });

      // Add tickets as child tasks if epic is expanded

      epicTickets.forEach((ticket) => {
        const ticketStartDate = ticket.startDate
          ? new Date(ticket.startDate)
          : startDate;
        const ticketEndDate = ticket.dueDate
          ? new Date(ticket.dueDate)
          : new Date(ticketStartDate.getTime() + 7 * 24 * 60 * 60 * 1000);

        tasks.data.push({
          id: taskId++,
          text: `${ticket.id}: ${ticket.title}`,
          start_date: ticketStartDate.toISOString().split("T")[0],
          end_date: ticketEndDate.toISOString().split("T")[0],
          duration:
            Math.ceil(
              (ticketEndDate.getTime() - ticketStartDate.getTime()) /
                (1000 * 60 * 60 * 24)
            ) + 1,
          progress:
            ticket.status === "done"
              ? 1
              : ticket.status === "in-progress"
              ? 0.5
              : 0,
          type: "task",
          parent: epic.id,
          color:
            ticket.type === "story"
              ? "#3b82f6"
              : ticket.type === "task"
              ? "#10b981"
              : ticket.type === "bug"
              ? "#ef4444"
              : "#6b7280",
          readonly: false, // Allow dragging tickets
        });
      });
    });

    // Add a special "Create Epic" row at the bottom
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const createRowDate = new Date("2024-06-01");

    tasks.data.push({
      id: "create-epic-row",
      text: "Create Epic", // plain text; HTML comes from the column template
      start_date: createRowDate.toISOString().split("T")[0],
      end_date: createRowDate.toISOString().split("T")[0],
      duration: 1,
      type: "task", // known type
      readonly: true,
    });

    return tasks;
  };

  // Handle creating a new epic - show input field
  const handleCreateEpic = () => {
    console.log("handleCreateEpic called, setting isCreatingEpic to true");

    // Update both state and ref immediately
    setIsCreatingEpic(true);
    isCreatingEpicRef.current = true;
  };

  // Handle saving the new epic
  const handleSaveEpic = () => {
    const input = document.getElementById(
      "epic-name-input"
    ) as HTMLInputElement;
    const epicName = input?.value?.trim();

    if (!epicName) {
      handleCancelEpic();
      return;
    }

    // Generate a unique ID for the new epic
    const newEpicId = `EPIC-${Date.now()}`;

    // Set default dates (start today, end in 3 months)
    const startDate = new Date();
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + 3);

    const newEpic = {
      id: newEpicId,
      name: epicName,
      projectId: board.projectId,
      tickets: [],
      startDate: startDate.toISOString(),
      dueDate: endDate.toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Dispatch action to create the epic
    dispatch({
      type: "CREATE_EPIC",
      payload: {
        name: epicName,
        projectId: board.projectId,
        reporter: state.jiraState.currentUser,
      },
    });

    // Reset state and ref (useEffect will handle gantt refresh)
    setIsCreatingEpic(false);
    isCreatingEpicRef.current = false;
  };

  // Handle canceling epic creation
  const handleCancelEpic = () => {
    // Reset state and ref (useEffect will handle gantt refresh)
    setIsCreatingEpic(false);
    isCreatingEpicRef.current = false;
  };

  // Handle creating a new ticket for an epic
  const handleCreateTicketForEpic = (epicId: string) => {
    console.log("handleCreateTicketForEpic called for epic:", epicId);
    console.log("Current creatingTicketForEpic state:", creatingTicketForEpic);
    setCreatingTicketForEpic(epicId);
    creatingTicketForEpicRef.current = epicId;
    console.log("Set creatingTicketForEpic to:", epicId);
  };

  // Handle saving the new ticket
  const handleSaveTicket = (epicId: string) => {
    console.log("handleSaveTicket called for epic:", epicId);
    console.log(
      "Current state tickets length:",
      state.jiraState.tickets.length
    );
    const typeSelect = document.getElementById(
      `ticket-type-select-${epicId}`
    ) as HTMLSelectElement;
    const titleInput = document.getElementById(
      `ticket-title-input-${epicId}`
    ) as HTMLInputElement;

    const ticketType = typeSelect?.value;
    const ticketTitle = titleInput?.value?.trim();

    console.log("Form values:", {
      ticketType,
      ticketTitle,
      typeSelect,
      titleInput,
    });

    if (!ticketTitle) {
      console.log("No ticket title provided, canceling");
      handleCancelTicket();
      return;
    }

    // Find the epic to assign the ticket to
    const epic = state.jiraState.epics?.find((e) => e.id === epicId);
    if (!epic) {
      console.error("Epic not found:", epicId);
      handleCancelTicket();
      return;
    }

    // Find the project and board
    const project = state.jiraState.projects.find(
      (p) => p.id === epic.projectId
    );
    const board = state.jiraState.boards.find(
      (b) => b.projectId === epic.projectId
    );

    if (!project || !board) {
      console.error("Project or board not found for epic:", epicId);
      handleCancelTicket();
      return;
    }

    // Set default dates (start today, end in 3 months)
    const startDate = new Date();
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + 3);
    // Create the new ticket
    const newTicket: CreateTicketRequest = {
      title: ticketTitle,
      description: "",
      type: ticketType as any, // Convert string to TicketType enum
      priority: "medium" as any,
      status: "todo" as any,
      assignee: state.jiraState.currentUser,
      reporter: state.jiraState.currentUser || state.jiraState.users[0],
      projectId: project.id,
      boardId: board.id,
      // epic: epic, // Note: CreateTicketRequest doesn't have epic field, will need to handle separately
      startDate: startDate.toISOString(),
      dueDate: endDate.toISOString(),
    };

    // Generate the ticket ID that will be created (project-specific numbering)
    const projectTickets = state.jiraState.tickets.filter(
      (t) => t.projectId === project.id
    );
    const newTicketId = `TICKET-${projectTickets.length + 1}`;

    // Dispatch action to create the ticket
    dispatch({
      type: "CREATE_TICKET",
      payload: {
        title: newTicket.title,
        description: newTicket.description,
        type: newTicket.type,
        status: newTicket.status,
        priority: newTicket.priority,
        assignee: newTicket.assignee,
        reporter: newTicket.reporter || state.jiraState.users[0],
        projectId: newTicket.projectId,
        boardId: newTicket.boardId,
        startDate: newTicket.startDate,
        dueDate: newTicket.dueDate,
      },
    });

    // Immediately update the epic to include this new ticket ID
    const updatedEpic = {
      ...epic,
      tickets: [...(epic.tickets || []), newTicketId],
      updatedAt: new Date().toISOString(),
    };

    dispatch({
      type: "UPDATE_EPIC",
      payload: updatedEpic,
    });

    // Also assign the ticket to the epic (for the ticket's epic property)
    setTimeout(() => {
      dispatch({
        type: "ASSIGN_TICKET_TO_EPIC",
        payload: {
          ticketId: newTicketId,
          epicId: epic.id,
        },
      });
    }, 50); // Small delay to ensure ticket is created first

    // Reset state
    handleCancelTicket();
  };

  // Handle canceling ticket creation
  const handleCancelTicket = () => {
    console.log("handleCancelTicket called");
    setCreatingTicketForEpic(null);
    creatingTicketForEpicRef.current = null;
  };

  // Show context menu for epic
  const showEpicContextMenu = (event: Event, epicId: string) => {
    // Remove any existing context menu
    const existingMenu = document.getElementById("epic-context-menu");
    if (existingMenu) {
      existingMenu.remove();
    }

    // Create context menu
    const menu = document.createElement("div");
    menu.id = "epic-context-menu";
    menu.style.cssText = `
      position: fixed;
      background: white;
      border: 1px solid #d1d5db;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      z-index: 10000;
      min-width: 180px;
      padding: 4px 0;
    `;

    // Create menu items
    const editDatesItem = document.createElement("div");
    editDatesItem.style.cssText = `
      padding: 8px 16px;
      cursor: pointer;
      font-size: 14px;
      color: #374151;
      display: flex;
      align-items: center;
      gap: 8px;
    `;
    editDatesItem.innerHTML = `
      <span style="color: #6b7280;">📅</span>
      Edit dates
    `;
    editDatesItem.addEventListener("click", () => {
      console.log("Edit dates clicked for epic:", epicId);
      handleEditEpicDates(epicId);
      menu.remove();
    });

    editDatesItem.addEventListener("mouseenter", () => {
      editDatesItem.style.backgroundColor = "#f3f4f6";
    });
    editDatesItem.addEventListener("mouseleave", () => {
      editDatesItem.style.backgroundColor = "transparent";
    });

    menu.appendChild(editDatesItem);

    // Position menu near the button
    const mouseEvent = event as MouseEvent;
    menu.style.left = mouseEvent.clientX + "px";
    menu.style.top = mouseEvent.clientY + "px";

    // Add to document
    document.body.appendChild(menu);

    // Close menu when clicking outside
    const closeMenu = (e: MouseEvent) => {
      if (!menu.contains(e.target as Node)) {
        menu.remove();
        document.removeEventListener("click", closeMenu);
      }
    };
    setTimeout(() => {
      document.addEventListener("click", closeMenu);
    }, 0);
  };

  // Handle edit epic dates
  const handleEditEpicDates = (epicId: string) => {
    console.log("handleEditEpicDates called for epic:", epicId);
    setSelectedEpicForEdit(epicId);
    setEditDatesModalOpen(true);
  };

  // Handle saving epic dates
  const handleSaveEpicDates = (
    epicId: string,
    startDate: string | null,
    dueDate: string | null
  ) => {
    const epic = state.jiraState.epics?.find((e) => e.id === epicId);
    if (!epic) return;

    const updatedEpic = {
      ...epic,
      startDate: startDate || undefined,
      dueDate: dueDate || undefined,
      updatedAt: new Date().toISOString(),
    };

    // Persist to backend
    updateEpicMutation.mutate({
      id: epicId,
      updates: {
        startDate: startDate || undefined,
        dueDate: dueDate || undefined,
      },
    });

    dispatch({
      type: "UPDATE_EPIC",
      payload: updatedEpic,
    });

    console.log("Epic dates updated:", { epicId, startDate, dueDate });
  };

  // Handle ticket click to open modal
  const handleTicketClick = (ticketId: string) => {
    console.log("Ticket clicked:", ticketId);
    setSelectedTicketForView(ticketId);
    setTicketModalOpen(true);
  };

  // Handle ticket status change
  const handleTicketStatusChange = (ticketId: string, newStatus: string) => {
    dispatch({
      type: "CHANGE_TICKET_STATUS",
      payload: { ticketId, status: newStatus as any },
    });
  };

  // Handle epic click to open modal
  const handleEpicClick = (epicId: string) => {
    console.log("Epic clicked:", epicId);
    setSelectedEpicForView(epicId);
    setEpicModalOpen(true);
  };

  // Handle epic update
  const handleEpicUpdate = (updatedEpic: any) => {
    // Persist to backend (patch allowed fields)
    updateEpicMutation.mutate({
      id: updatedEpic.id,
      updates: {
        name: updatedEpic.name,
        description: updatedEpic.description,
        startDate: updatedEpic.startDate,
        dueDate: updatedEpic.dueDate,
      },
    });
    dispatch({
      type: "UPDATE_EPIC",
      payload: updatedEpic,
    });
  };

  // Handle epic delete
  const handleEpicDelete = (epic: any) => {
    // Persist deletion to backend
    deleteEpicMutation.mutate(epic.id);
    dispatch({
      type: "DELETE_EPIC",
      payload: epic.id,
    });
    setEpicModalOpen(false);
    setSelectedEpicForView(null);
  };

  // Configure Gantt view based on selected view
  const configureGanttView = async () => {
    try {
      const { gantt } = await import("dhtmlx-gantt");

      switch (selectedView) {
        case "today":
          gantt.config.scales = [{ unit: "hour", step: 1, format: "%H:%i" }];
          gantt.config.scale_height = 50;
          break;
        case "weeks":
          gantt.config.scales = [
            { unit: "week", step: 1, format: "Week %W" },
            { unit: "day", step: 1, format: "%j" },
          ];
          gantt.config.scale_height = 80;
          break;
        case "months":
          gantt.config.scales = [
            { unit: "month", step: 1, format: "%F %Y" },
            { unit: "week", step: 1, format: "W%W" },
          ];
          gantt.config.scale_height = 80;
          break;
        case "quarters":
          gantt.config.scales = [
            {
              unit: "quarter",
              step: 1,
              format: function (date: Date) {
                const quarter = Math.floor(date.getMonth() / 3) + 1;
                return `Quarter ${quarter} ${date.getFullYear()}`;
              },
            },
            { unit: "month", step: 1, format: "%M" },
          ];
          gantt.config.scale_height = 80;
          break;
      }
    } catch (error) {
      console.error("Error configuring Gantt view:", error);
    }
  };

  // Initialize Gantt
  useEffect(() => {
    const initializeGantt = async () => {
      // ✅ FIX: Check if already initialized to prevent re-running in Strict Mode
      if (!ganttRef.current || isGanttInitialized.current) {
        return;
      }

      // ✅ FIX: Set the flag to true
      isGanttInitialized.current = true;

      try {
        const { gantt } = await import("dhtmlx-gantt");

        gantt.plugins({
          tooltip: true,
          marker: true,
        });

        // Configure Gantt before initialization
        gantt.config.date_format = "%Y-%m-%d";
        gantt.config.grid_width = 320;
        gantt.config.row_height = 48;
        gantt.config.task_height = 32;
        gantt.config.autosize = false;
        gantt.config.fit_tasks = false;
        gantt.config.readonly = false;
        gantt.config.start_date = new Date("2023-01-01");
        gantt.config.end_date = new Date("2025-12-31");

        // Enable drag and drop
        gantt.config.drag_move = true;
        gantt.config.drag_resize = true;
        gantt.config.drag_progress = false;
        gantt.config.readonly = false;
        gantt.config.details_on_dblclick = false;

        gantt.config.columns = [
          {
            name: "text",
            label: "Epic Name",
            width: 400,
            tree: true,
            template: function (task: any) {
              if (task.id === "create-epic-row") {
                if (isCreatingEpicRef.current) {
                  return `
                     <div style="display: flex; align-items: center; gap: 8px; padding: 4px 0; width: 100%;">
                       <div style="
                         display: flex; 
                         align-items: center; 
                         flex: 1; 
                         background: white; 
                         border: 2px solid #3b82f6; 
                         border-radius: 8px; 
                         padding: 2px 4px;
                         box-shadow: 0 2px 4px rgba(0,0,0,0.1);
                       ">
                         <div style="
                           width: 20px; 
                           height: 20px; 
                           background: #3b82f6; 
                           border-radius: 4px; 
                           display: flex; 
                           align-items: center; 
                           justify-content: center; 
                           margin-right: 8px;
                           flex-shrink: 0;
                         ">
                           <span style="color: white; font-size: 12px; font-weight: bold;">✓</span>
                         </div>
                         <input 
                           id="epic-name-input"
                           type="text" 
                           placeholder="What needs to be done?"
                           style="
                             flex: 1;
                             border: none;
                             outline: none;
                             font-size: 14px;
                             padding: 8px 4px;
                             background: transparent;
                           "
                           autofocus
                         />
                         <div style="
                           width: 24px; 
                           height: 24px; 
                           background: #f3f4f6; 
                           border-radius: 50%; 
                           display: flex; 
                           align-items: center; 
                           justify-content: center; 
                           margin-left: 8px;
                           flex-shrink: 0;
                         ">
                           <span style="color: #6b7280; font-size: 12px;">👤</span>
                         </div>
                       </div>
                     </div>
                   `;
                } else {
                  return `
                     <button 
                       class="gantt-btn-create-epic" 
                       data-create-epic
                       style="cursor: pointer;"
                     >
                       Create Epic <span class="plus">＋</span> 
                     </button>
                   `;
                }
              }

              // Add icons for epics and tickets
              if (task.type === "project") {
                // This is an epic
                const epicIcon = getTicketTypeIcon(TicketType.Epic);

                // Check if we're creating a ticket for this epic
                if (creatingTicketForEpicRef.current === task.id) {
                  console.log(
                    "Rendering ticket creation form for epic:",
                    task.id,
                    "creatingTicketForEpicRef.current:",
                    creatingTicketForEpicRef.current
                  );
                  return `
                    <div class="epic-row-container" style="display: flex; align-items: center; padding-left: 4px; position: relative; width: 100%;">
                      <div style="display: flex; align-items: center; gap: 8px; padding: 4px 0; width: 100%;">
                        <div style="
                          display: flex; 
                          align-items: center; 
                          flex: 1; 
                          background: white; 
                          border: 2px solid #3b82f6; 
                          border-radius: 8px; 
                          padding: 2px 4px;
                          box-shadow: 0 2px 4px rgba(0,0,0,0.1);
                        ">
                          <select 
                            id="ticket-type-select-${task.id}"
                            style="
                              border: none;
                              outline: none;
                              background: transparent;
                              font-size: 14px;
                              padding: 8px 4px;
                              margin-right: 8px;
                              color: #374151;
                              cursor: pointer;
                            "
                          >
                            <option value="task">📋 Task</option>
                            <option value="story">📖 Story</option>
                            <option value="bug">🐛 Bug</option>
                            <option value="feature">⚡ Feature</option>
                            <option value="subtask">📝 Subtask</option>
                          </select>
                          <input 
                            id="ticket-title-input-${task.id}"
                            type="text" 
                            placeholder="What needs to be done?"
                            style="
                              flex: 1;
                              border: none;
                              outline: none;
                              font-size: 14px;
                              padding: 8px 4px;
                              background: transparent;
                            "
                            autofocus
                          />
                          <button
                            class="save-ticket-btn"
                            data-epic-id="${task.id}"
                            onclick="console.log('Button clicked!'); window.handleSaveTicketClick && window.handleSaveTicketClick('${task.id}')"
                            style="
                              background: #10b981;
                              color: white;
                              border: none;
                              border-radius: 4px;
                              padding: 6px 12px;
                              font-size: 12px;
                              cursor: pointer;
                              margin-left: 8px;
                            "
                          >Create</button>
                          <button
                            class="cancel-ticket-btn"
                            data-epic-id="${task.id}"
                            onclick="console.log('Cancel button clicked!'); window.handleCancelTicketClick && window.handleCancelTicketClick()"
                            style="
                              background: #6b7280;
                              color: white;
                              border: none;
                              border-radius: 4px;
                              padding: 6px 12px;
                              font-size: 12px;
                              cursor: pointer;
                              margin-left: 4px;
                            "
                          >Cancel</button>
                        </div>
                      </div>
                    </div>
                  `;
                }

                return `
                  <div class="epic-row-container" style="display: flex; align-items: center; padding-left: 4px; position: relative; width: 100%;">
                    <div style="display: flex; align-items: center; flex: 1;">
                      ${epicIcon}
                      <span>${task.text}</span>
                    </div>
                    <div class="epic-hover-buttons" style="display: none; position: absolute; right: 8px; gap: 4px;">
                      <button 
                        class="epic-add-btn" 
                        data-epic-id="${task.id}"
                        style="
                          background: #ffffff; 
                          border: 1px solid #d1d5db; 
                          border-radius: 6px; 
                          width: 28px; 
                          height: 28px; 
                          display: flex; 
                          align-items: center; 
                          justify-content: center; 
                          cursor: pointer;
                          font-size: 16px;
                          font-weight: 500;
                          color: #374151;
                          box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
                          transition: all 0.15s ease;
                        "
                        title="Add item"
                      >+</button>
                      <button 
                        class="epic-menu-btn" 
                        data-epic-id="${task.id}"
                        style="
                          background: #ffffff; 
                          border: 1px solid #d1d5db; 
                          border-radius: 6px; 
                          width: 28px; 
                          height: 28px; 
                          display: flex; 
                          align-items: center; 
                          justify-content: center; 
                          cursor: pointer;
                          font-size: 16px;
                          font-weight: 500;
                          color: #374151;
                          box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
                          transition: all 0.15s ease;
                        "
                        title="More options"
                      >⋯</button>
                    </div>
                  </div>
                `;
              } else if (task.type === "task") {
                // This is a ticket - extract ticket type from task text or use default
                let ticketType = TicketType.Task;

                // Try to find the actual ticket to get its type
                const ticketMatch = task.text.match(/^([^:]+):/);
                if (ticketMatch) {
                  const ticketId = ticketMatch[1];
                  const ticket = state.jiraState.tickets.find(
                    (t) => t.id === ticketId
                  );
                  if (ticket) {
                    ticketType = ticket.type;
                  }
                }

                const ticketIcon = getTicketTypeIcon(ticketType);
                return `<div style="display: flex; align-items: center; padding-left: 20px;">${ticketIcon}<span>${task.text}</span></div>`;
              }

              // Fallback for any other task types
              return `<div style="display: flex; align-items: center; padding-left: 4px;"><span>${task.text}</span></div>`;
            },
          },
        ];

        const formatDateForTooltip = (date: Date) => {
          return new Intl.DateTimeFormat("en-US", {
            month: "short",
            day: "2-digit",
            year: "numeric",
          }).format(date);
        };

        gantt.templates.tooltip_text = function (
          start: Date,
          end: Date,
          task: any
        ) {
          const formattedStart = formatDateForTooltip(start);

          // The `end` date from Gantt is exclusive, so subtract one day for display
          const inclusiveEnd = new Date(end.getTime() - 1000 * 60 * 60 * 24);
          const formattedEnd = formatDateForTooltip(inclusiveEnd);

          // Clean up the task name for display
          const taskName = task.text.includes(":")
            ? task.text.split(":")[1].trim()
            : task.text.split("(")[0].trim();

          return `
            <div style="font-weight: bold; margin-bottom: 4px;">${taskName}</div>
            <div>${formattedStart} – ${formattedEnd}</div>
            <div style="margin-top: 4px; color: #a1a1aa;">Duration: ${
              task.duration
            } day${task.duration > 1 ? "s" : ""}</div>
          `;
        };

        // Custom template for grid cells to show create button for special row
        gantt.templates.grid_cell_class = function (item: any, column: any) {
          if (item.id === "create-epic-row" && column === "text") {
            return "create_epic_cell";
          }
          return "";
        };

        gantt.templates.grid_open = function (task: any) {
          console.log("grid_open", task);
          const chevronIcon = task.$open
            ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>'
            : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>';
          return `<div class="gantt_tree_icon custom_toggle" style="height: 100% !important; display: flex; align-items: center; justify-content: center; width: 16px; height: 16px;">${chevronIcon}</div>`;
        };

        gantt.config.scales = [
          { unit: "month", step: 1, format: "%F %Y" },
          { unit: "day", step: 1, format: "%j" },
        ];
        gantt.config.scale_height = 50;

        // Add custom CSS for better alignment
        const style = document.createElement("style");
        style.textContent = `
          .gantt_tree_icon.custom_toggle {
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            width: 16px !important;
            height: 16px !important;
            margin-right: 4px !important;
          }
          .gantt_tree_content{
            width: 100% !important;
          }
          .gantt_cell .gantt_tree_content {
            display: flex !important;
            align-items: center !important;
          }
          .create_epic_cell {
            padding: 8px !important;
          }
          .gantt_tooltip {
            background-color: #27272a; /* dark gray */
            color: #f4f4f5;
            border: none;
            border-radius: 6px;
            padding: 8px 12px;
            font-size: 13px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
            line-height: 1.5;
          }
          .gantt_marker.gantt_static_marker {
            background-color: #0052cc; /* Jira's blue color */
            width: 2px; /* Thicker line */
            opacity: 0.8;
            /* To make it dashed, we'll use a pseudo-element */
            position: relative;
          }
          .gantt_marker.gantt_static_marker::before {
            content: '';
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            height: 100%;
            background: 
              repeating-linear-gradient(
                to bottom,
                #0052cc, /* Blue color */
                #0052cc 2px, /* Length of the dash */
                transparent 2px, /* Space between dashes */
                transparent 6px /* Total length of dash + space */
              );
          }
          
        `;
        document.head.appendChild(style);

        // Add event handlers for drag and drop
        gantt.attachEvent(
          "onTaskDrag",
          function (id: any, mode: any, task: any) {
            console.log("onTaskDrag", id, mode, task);
            return true;
          }
        );

        gantt.attachEvent(
          "onAfterTaskDrag",
          function (id: any, mode: any, task: any) {
            console.log("onAfterTaskDrag", id, mode, task);
            if (mode === "move" || mode === "resize") {
              if (task.type === "project") {
                // Find the epic that was moved
                const epic = (state.jiraState.epics || []).find(
                  (e) => e.id === task.id
                );
                if (epic) {
                  // Update epic dates
                  const newStartDate = new Date(task.start_date).toISOString();
                  const newEndDate = new Date(task.end_date).toISOString();

                  dispatch({
                    type: "UPDATE_EPIC",
                    payload: {
                      ...epic,
                      startDate: newStartDate,
                      dueDate: newEndDate,
                      updatedAt: new Date().toISOString(),
                    },
                  });
                }
              } else if (task.type === "task") {
                // Find the ticket that was moved (extract ticket ID from task text)
                const ticketIdMatch = task.text.match(/^([^:]+):/);
                if (ticketIdMatch) {
                  const ticketId = ticketIdMatch[1];
                  const ticket = state.jiraState.tickets.find(
                    (t) => t.id === ticketId
                  );
                  if (ticket) {
                    // Update ticket dates
                    const newStartDate = new Date(
                      task.start_date
                    ).toISOString();
                    const newEndDate = new Date(task.end_date).toISOString();

                    dispatch({
                      type: "UPDATE_TICKET",
                      payload: {
                        ...ticket,
                        startDate: newStartDate,
                        dueDate: newEndDate,
                        updatedAt: new Date().toISOString(),
                      },
                    });
                  }
                }
              }
            }
            return true;
          }
        );

        gantt.attachEvent(
          "onBeforeTaskDrag",
          function (id: any, mode: any, e: any) {
            console.log("onBeforeTaskDrag", id, mode);
            const task = gantt.getTask(id);
            console.log("Task type:", task.type);
            // Allow dragging both epics (project) and tickets (task), but not the create epic row
            return (
              (task.type === "project" || task.type === "task") &&
              task.id !== "create-epic-row"
            );
          }
        );

        // Alternative event for when task is updated
        gantt.attachEvent("onAfterTaskUpdate", function (id: any, task: any) {
          console.log("onAfterTaskUpdate", id, task);

          if (task.type === "project") {
            // Find the epic that was updated
            const epic = (state.jiraState.epics || []).find(
              (e) => e.id === task.id
            );
            if (epic) {
              // Update epic dates
              const newStartDate = new Date(task.start_date).toISOString();
              const newEndDate = new Date(task.end_date).toISOString();

              dispatch({
                type: "UPDATE_EPIC",
                payload: {
                  ...epic,
                  startDate: newStartDate,
                  dueDate: newEndDate,
                  updatedAt: new Date().toISOString(),
                },
              });
            }
          } else if (task.type === "task") {
            // Find the ticket that was updated (extract ticket ID from task text)
            const ticketIdMatch = task.text.match(/^([^:]+):/);
            if (ticketIdMatch) {
              const ticketId = ticketIdMatch[1];
              const ticket = state.jiraState.tickets.find(
                (t) => t.id === ticketId
              );
              if (ticket) {
                // Update ticket dates
                const newStartDate = new Date(task.start_date).toISOString();
                const newEndDate = new Date(task.end_date).toISOString();

                dispatch({
                  type: "UPDATE_TICKET",
                  payload: {
                    ...ticket,
                    startDate: newStartDate,
                    dueDate: newEndDate,
                    updatedAt: new Date().toISOString(),
                  },
                });
              }
            }
          }
          return true;
        });

        gantt.attachEvent("onTaskClick", function (id: any, e: any) {
          console.log("Task clicked:", id, "Event:", e);

          // Handle the special create row
          if (id === "create-epic-row") {
            console.log("Create epic row clicked, calling handleCreateEpic");
            // Prevent double execution by checking if already creating
            if (!isCreatingEpic) {
              handleCreateEpic();
            }
            return false; // stop expand/collapse
          }

          const task = gantt.getTask(id);

          // Check if click is in the data area (timeline) vs grid area (name column)
          const isDataAreaClick =
            e.target &&
            (e.target.closest(".gantt_task_line") ||
              e.target.closest(".gantt_task_content") ||
              e.target.closest(".gantt_bar_task"));

          if (task.type === "project") {
            if (isDataAreaClick) {
              // Click on epic data area - open epic modal
              console.log("Opening epic modal for:", id);
              handleEpicClick(id);
              return false; // Prevent expand/collapse
            } else {
              // Click on epic name area - expand/collapse
              setExpandedEpics((prev) => {
                const next = new Set(prev);
                next.has(id) ? next.delete(id) : next.add(id);
                return next;
              });
            }
          } else if (task.type === "task") {
            // Handle ticket click - extract ticket ID from task text
            const ticketIdMatch = task.text.match(/^([^:]+):/);
            if (ticketIdMatch) {
              const ticketId = ticketIdMatch[1];
              console.log("Opening ticket modal for:", ticketId);
              handleTicketClick(ticketId);
              return false; // Prevent expand/collapse for tickets
            }
          }
          return true;
        });

        // Handle tree expand/collapse events
        gantt.attachEvent("onTaskOpened", function (id: any) {
          console.log("Task opened:", id);
          setExpandedEpics((prev) => new Set([...prev, id]));
          return true;
        });

        gantt.attachEvent("onTaskClosed", function (id: any) {
          console.log("Task closed:", id);
          setExpandedEpics((prev) => {
            const newSet = new Set(prev);
            newSet.delete(id);
            return newSet;
          });
          return true;
        });

        gantt.init(ganttRef.current);

        // Load the actual epic data instead of test data
        const ganttData = convertTicketsToGanttData();
        gantt.parse(ganttData);

        // Make handleCreateEpic available globally for the inline onclick
        (window as any).handleCreateEpicClick = handleCreateEpic;

        // Make ticket creation functions available globally for the inline onclick
        (window as any).handleSaveTicketClick = (epicId: string) => {
          console.log("Global handleSaveTicketClick called for epic:", epicId);
          handleSaveTicket(epicId);
        };
        (window as any).handleCancelTicketClick = () => {
          console.log("Global handleCancelTicketClick called");
          handleCancelTicket();
        };

        // Debug: Check if functions are properly registered
        console.log("Global functions registered:", {
          handleSaveTicketClick: typeof (window as any).handleSaveTicketClick,
          handleCancelTicketClick: typeof (window as any)
            .handleCancelTicketClick,
        });

        // Add CSS for hover functionality
        const hoverStyle = document.createElement("style");
        hoverStyle.textContent = `
           .epic-row-container:hover .epic-hover-buttons {
             display: flex !important;
           }
           
           .epic-add-btn:hover,
           .epic-menu-btn:hover {
             background: #f9fafb !important;
             border-color: #9ca3af !important;
             box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1) !important;
             transform: translateY(-1px);
           }
           
           .epic-hover-buttons {
             align-items: center;
           }
           
           .epic-row-container {
             transition: background-color 0.15s ease;
           }
           
           .epic-row-container:hover {
             background-color: rgba(249, 250, 251, 0.5);
           }
         `;
        document.head.appendChild(hoverStyle);
        styleElementRef.current = hoverStyle;

        // Add event handlers for the hover buttons
        const handleEpicButtons = (e: Event) => {
          const target = e.target as HTMLElement;
          console.log("Save ticket button clicked");
          if (target.classList.contains("epic-add-btn")) {
            e.stopPropagation();
            const epicId = target.getAttribute("data-epic-id");
            console.log("Add button clicked for epic:", epicId);
            if (epicId) {
              console.log(
                "Calling handleCreateTicketForEpic with epicId:",
                epicId
              );
              handleCreateTicketForEpic(epicId);
            }
          } else if (target.classList.contains("epic-menu-btn")) {
            e.stopPropagation();
            const epicId = target.getAttribute("data-epic-id");
            console.log("Menu button clicked for epic:", epicId);
            if (epicId) {
              showEpicContextMenu(e, epicId);
            }
          } else if (target.classList.contains("save-ticket-btn")) {
            e.stopPropagation();
            const epicId = target.getAttribute("data-epic-id");
            console.log("Save ticket button clicked for epic:", epicId);
            if (epicId) {
              handleSaveTicket(epicId);
            }
          } else if (target.classList.contains("cancel-ticket-btn")) {
            e.stopPropagation();
            console.log("Cancel ticket button clicked");
            handleCancelTicket();
          }
        };

        // Store handler reference and add event listener
        eventHandlerRef.current = handleEpicButtons;
        if (ganttRef.current) {
          ganttRef.current.addEventListener("click", handleEpicButtons);
        }

        // Make the event handler globally available so it can be called from dynamically generated HTML
        (window as any).handleEpicButtonsClick = handleEpicButtons;
      } catch (error) {
        console.error("Gantt initialization error:", error);
      }
    };

    initializeGantt();

    // ✅ FIX: Remove the destructor call from the cleanup function
    return () => {
      // Clean up the global functions
      if ((window as any).handleCreateEpicClick) {
        delete (window as any).handleCreateEpicClick;
      }
      if ((window as any).handleSaveTicketClick) {
        delete (window as any).handleSaveTicketClick;
      }
      if ((window as any).handleCancelTicketClick) {
        delete (window as any).handleCancelTicketClick;
      }

      // Clean up event listeners and styles
      if (ganttRef.current && eventHandlerRef.current) {
        ganttRef.current.removeEventListener("click", eventHandlerRef.current);
      }

      // Remove the injected styles
      if (styleElementRef.current) {
        styleElementRef.current.remove();
      }

      // The destructor is removed because it causes issues with React's Strict Mode
      // re-mounting the component in development. The singleton nature of dhtmlx-gantt
      // means we don't want to destroy the instance on a simple unmount/re-mount.
    };
  }, []);

  // Update Gantt when view changes
  useEffect(() => {
    const updateView = async () => {
      try {
        const { gantt } = await import('dhtmlx-gantt')
        if (gantt.$container) { // Check if Gantt is initialized
          await configureGanttView()
          gantt.render()
        }
      } catch (error) {
        console.error('Error updating Gantt view:', error)
      }
    }
    updateView()
  }, [selectedView])

  // Update Gantt when data changes
  useEffect(() => {
    const updateData = async () => {
      try {
        const { gantt } = await import('dhtmlx-gantt')
        if (gantt.$container) { // Check if Gantt is initialized
          const ganttData = convertTicketsToGanttData()
          gantt.clearAll()

          const staticMarkerDate = new Date(2024, 2, 5); // Month is 0-indexed (April is 3)
        gantt.addMarker({
          start_date: staticMarkerDate,
          css: "gantt_static_marker", // Custom CSS class for styling
          text: "Today" // Text label (optional, will be hidden by default with our CSS)
        });
          gantt.parse(ganttData)

          // Re-register global functions after gantt refresh
          ;(window as any).handleSaveTicketClick = (epicId: string) => {
            console.log('Global handleSaveTicketClick called for epic:', epicId)
            handleSaveTicket(epicId)
          }

          ;(window as any).handleCancelTicketClick = () => {
            console.log('Global handleCancelTicketClick called')
            handleCancelTicket()
          }
        }
      } catch (error) {
        console.error('Error updating Gantt data:', error)
      }
    }
         updateData()
   }, [filteredEpics, expandedEpics, timelineFilters, searchQuery, state.jiraState.epics, state.jiraState.tickets, creatingTicketForEpic])

  // Handle gantt refresh when isCreatingEpic changes
  useEffect(() => {
    console.log('useEffect triggered - isCreatingEpic:', isCreatingEpic, 'isGanttInitialized:', isGanttInitialized.current);

    // Update the ref so the template function can access the current value
    isCreatingEpicRef.current = isCreatingEpic

    if (isGanttInitialized.current) {
      console.log('isCreatingEpic changed to:', isCreatingEpic, 'refreshing gantt');
      const ganttData = convertTicketsToGanttData()
      import('dhtmlx-gantt').then(({ gantt }) => {
        gantt.clearAll()

        const staticMarkerDate = new Date(2024, 2, 5); // Month is 0-indexed (April is 3)
        gantt.addMarker({
          start_date: staticMarkerDate,
          css: "gantt_static_marker", // Custom CSS class for styling
          text: "Today" // Text label (optional, will be hidden by default with our CSS)
        });
        gantt.parse(ganttData)

        // If we're now in creating mode, focus the input field
        if (isCreatingEpic) {
          setTimeout(() => {
            const input = document.getElementById('epic-name-input') as HTMLInputElement

            console.log('Looking for input element:', { input });

            if (input) {
              input.focus()
              // Handle Enter and Escape keys
              input.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  handleSaveEpic()
                } else if (e.key === 'Escape') {
                  e.preventDefault()
                  handleCancelEpic()
                }
              })

              // Handle blur event to save when clicking outside
              input.addEventListener('blur', (e) => {
                // Small delay to allow other click events to process first
                setTimeout(() => {
                  if (input.value.trim()) {
                    handleSaveEpic()
                  } else {
                    handleCancelEpic()
                  }
                }, 100)
              })
            }
          }, 100)
        }
      })
    }
  }, [isCreatingEpic, handleSaveEpic, handleCancelEpic])

  // Handle gantt refresh when creatingTicketForEpic changes
  useEffect(() => {
    console.log('useEffect triggered - creatingTicketForEpic:', creatingTicketForEpic, 'isGanttInitialized:', isGanttInitialized.current);

    // Update the ref so the template function can access the current value
    creatingTicketForEpicRef.current = creatingTicketForEpic

    if (isGanttInitialized.current) {
      console.log('creatingTicketForEpic changed to:', creatingTicketForEpic, 'refreshing gantt');
      const ganttData = convertTicketsToGanttData()
      import('dhtmlx-gantt').then(({ gantt }) => {
        gantt.clearAll()
        const staticMarkerDate = new Date(2024, 2, 5); // Month is 0-indexed (April is 3)
        gantt.addMarker({
          start_date: staticMarkerDate,
          css: "gantt_static_marker", // Custom CSS class for styling
          text: "Today" // Text label (optional, will be hidden by default with our CSS)
        });
        gantt.parse(ganttData)

        // Re-register global functions after gantt refresh
        ;(window as any).handleSaveTicketClick = (epicId: string) => {
          console.log('Global handleSaveTicketClick called for epic:', epicId)
          handleSaveTicket(epicId)
        }

        ;(window as any).handleCancelTicketClick = () => {
          console.log('Global handleCancelTicketClick called')
          handleCancelTicket()
        }

        // If we're now in creating mode, focus the input field
        if (creatingTicketForEpic) {
          setTimeout(() => {
            const input = document.getElementById(`ticket-title-input-${creatingTicketForEpic}`) as HTMLInputElement

            console.log('Looking for ticket input element:', { input });

            if (input) {
              input.focus()
              console.log('Focused ticket input element');

              // Add event listeners for Enter and Escape keys
              const handleKeyDown = (e: KeyboardEvent) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  handleSaveTicket(creatingTicketForEpic)
                } else if (e.key === 'Escape') {
                  e.preventDefault()
                  handleCancelTicket()
                }
              }

              input.addEventListener('keydown', handleKeyDown)

              // Clean up event listener when input loses focus or component unmounts
              const cleanup = () => {
                input.removeEventListener('keydown', handleKeyDown)
              }

              input.addEventListener('blur', cleanup, { once: true })
            } else {
              console.log('Ticket input element not found');
            }
          }, 100)
        }
      })
    }
  }, [creatingTicketForEpic, handleSaveTicket, handleCancelTicket])

  return (
    <div className="h-full bg-white">
      {/* Main Content */}
      <div className="flex h-full">
        {/* DHTMLX Gantt Container */}
        <div className="flex-1 overflow-auto min-w-0 h-full">
          <div
            ref={ganttRef}
            style={{ width: "100%", height: "100%" }}
            className="dhtmlx-gantt-container"
          ></div>
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="fixed bottom-4 right-4 flex items-center gap-2 bg-white border rounded-lg shadow-lg p-2">
        <Button
          variant={selectedView === "today" ? "default" : "ghost"}
          size="sm"
          className={
            selectedView === "today"
              ? "bg-blue-600 text-white"
              : "text-gray-600"
          }
          onClick={() => setSelectedView("today")}
        >
          Today
        </Button>
        <Button
          variant={selectedView === "weeks" ? "default" : "ghost"}
          size="sm"
          className={
            selectedView === "weeks"
              ? "bg-blue-600 text-white"
              : "text-gray-600"
          }
          onClick={() => setSelectedView("weeks")}
        >
          Weeks
        </Button>
        <Button
          variant={selectedView === "months" ? "default" : "ghost"}
          size="sm"
          className={
            selectedView === "months"
              ? "bg-blue-600 text-white"
              : "text-gray-600"
          }
          onClick={() => setSelectedView("months")}
        >
          Months
        </Button>
        <Button
          variant={selectedView === "quarters" ? "default" : "ghost"}
          size="sm"
          className={
            selectedView === "quarters"
              ? "bg-blue-600 text-white"
              : "text-gray-600"
          }
          onClick={() => setSelectedView("quarters")}
        >
          Quarters
        </Button>
      </div>

      {/* Edit Epic Dates Modal */}
      <EditEpicDatesModal
        isOpen={editDatesModalOpen}
        onClose={() => {
          setEditDatesModalOpen(false);
          setSelectedEpicForEdit(null);
        }}
        epic={
          selectedEpicForEdit
            ? state.jiraState.epics?.find(
                (e) => e.id === selectedEpicForEdit
              ) || null
            : null
        }
        onSave={handleSaveEpicDates}
      />

      {/* Ticket Modal */}
      {/* <TicketModalRTK
        ticket={selectedTicketForView ? state.jiraState.tickets.find(t => t.id === selectedTicketForView) || null : null}
        isOpen={ticketModalOpen}
        onClose={() => {
          setTicketModalOpen(false)
          setSelectedTicketForView(null)
        }}
        onStatusChange={handleTicketStatusChange}
      />

      {/* Epic Modal */}
      {epicModalOpen && (
        <EpicModal
          epic={
            selectedEpicForView
              ? state.jiraState.epics?.find(
                  (e) => e.id === selectedEpicForView
                ) || null
              : null
          }
          isOpen={epicModalOpen}
          onClose={() => {
            setEpicModalOpen(false);
            setSelectedEpicForView(null);
          }}
          onUpdate={handleEpicUpdate}
          onDelete={handleEpicDelete}
          tickets={state.jiraState.tickets}
          users={state.jiraState.users}
        />
      )}
    </div>
  );
}
