"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  ChevronUp,
  ChevronsUp,
  Equal,
  ChevronsDown,
  Zap,
  Square,
  BookOpen,
  PlusSquare,
  PlusCircle,
  Bug,
  X,
  Play,
  Minus,
  Maximize2,
  MoreHorizontal,
  ChevronDown,
  Folder,
  CheckSquare,
  ExternalLink,
  User as UserIcon,
  AlertTriangle,
  Calendar as CalendarIcon,
  Users,
  Upload,
  Link,
  Shield,
  Loader2,
  Tag,
  Plus,
  Target,
  Tags,
} from "lucide-react";
import {} from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { useAppState } from "@/hooks/use-app-state";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// Use the existing Jira API types
import type {
  CreateTicketRequest,
  Ticket,
  User,
  IssueLink,
  Sprint,
} from "@/hooks/types";
import {
  TicketType,
  TicketPriority,
  IssueLinkType,
  SprintStatus,
} from "@/hooks/types";
import { initialJiraState } from "@/hooks/ini-jira-state";
import {
  api,
  mapProjectId,
  mapUserId,
  mapBoardId,
  mapSprintId,
} from "@/lib/api-client";

const workTypeOptions: Array<{
  value: TicketType;
  label: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  color: string;
}> = [
  {
    value: TicketType.Epic,
    label: "Epic",
    icon: Zap,
    color: "text-purple-600",
  },
  {
    value: TicketType.Task,
    label: "Task",
    icon: CheckSquare,
    color: "text-blue-600",
  },
  {
    value: TicketType.Story,
    label: "Story",
    icon: BookOpen,
    color: "text-green-600",
  },
  { value: TicketType.Bug, label: "Bug", icon: Bug, color: "text-red-600" },
  {
    value: TicketType.Request,
    label: "Request",
    icon: Target,
    color: "text-orange-600",
  },
  {
    value: TicketType.Feature,
    label: "Feature",
    icon: Tags,
    color: "text-indigo-600",
  },
  {
    value: TicketType.Subtask,
    label: "Subtask",
    icon: PlusSquare,
    color: "text-green-600",
  },
];

// Define Assignee type locally since it's not exported from types.ts
interface Assignee {
  name: string;
  initials: string;
  avatar: string;
}

interface PrefilledValues {
  status?: string;
  priority?: TicketPriority;
  workType?: TicketType;
  assignee?: string;
  project?: string;
}

interface CreateTicketModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialDueDate?: Date | null;
  prefilledValues?: PrefilledValues;
}

export default function CreateTicketModal({
  isOpen,
  onClose,
  initialDueDate,
  prefilledValues,
}: CreateTicketModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Use the new appReducer directly
  const { state, dispatch } = useAppState();

  const sprintStartTime = (sprint: Sprint) =>
    sprint.startDate
      ? new Date(sprint.startDate).getTime()
      : Number.NEGATIVE_INFINITY;
  const sprintCreatedTime = (sprint: Sprint) =>
    sprint.createdAt
      ? new Date(sprint.createdAt).getTime()
      : Number.NEGATIVE_INFINITY;

  // Create a toast function that dispatches to app state
  const toast = (props: {
    title?: string;
    description?: string;
    variant?: string;
  }) => {
    const toastId = Date.now().toString();
    dispatch({
      type: "ADD_TOAST",
      payload: {
        id: toastId,
        title: props.title,
        description: props.description,
        open: true,
        variant: props.variant === "destructive" ? "destructive" : "default",
      },
    });

    // Auto-dismiss after 4 seconds
    setTimeout(() => {
      dispatch({
        type: "REMOVE_TOAST",
        payload: toastId,
      });
    }, 1500);

    return toastId;
  };

  // Form state
  const [summaryValue, setSummaryValue] = useState("");
  const [summaryTouched, setSummaryTouched] = useState(false);
  const [descriptionValue, setDescriptionValue] = useState("");
  const [assigneeValue, setAssigneeValue] = useState("Automatic");
  const [showAssigneeSuggestions, setShowAssigneeSuggestions] = useState(false);
  const [reporterValue, setReporterValue] = useState("");
  const [showReporterSuggestions, setShowReporterSuggestions] = useState(false);
  const [priorityValue, setPriorityValue] = useState(TicketPriority.Medium);
  const [statusValue, setStatusValue] = useState("todo");
  const [workTypeValue, setWorkTypeValue] = useState(TicketType.Task);
  const [dueDate, setDueDate] = useState<Date | undefined>(undefined);
  const [startDate, setStartDate] = useState<Date>();
  const [showDueDateCalendar, setShowDueDateCalendar] = useState(false);
  const [showStartDateCalendar, setShowStartDateCalendar] = useState(false);
  const [selectedLabels, setSelectedLabels] = useState<string[]>([]);
  const [newLabel, setNewLabel] = useState("");
  const [showLabelInput, setShowLabelInput] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [storyPointsValue, setStoryPointsValue] = useState<string>("");
  const [sprintValue, setSprintValue] = useState<string>("");
  const [parentValue, setParentValue] = useState<string>("");
  const [teamValue, setTeamValue] = useState<string>("");
  // Enhanced linked work items state (similar to edit modal)
  const [linkedWorkItems, setLinkedWorkItems] = useState<IssueLink[]>([]);
  const [linkedItemsType, setLinkedItemsType] = useState<IssueLinkType>(
    IssueLinkType.RelatesTo
  );
  const [linkedWorkItemsSearchValue, setLinkedWorkItemsSearchValue] =
    useState("");
  const [showLinkedWorkItemsDropdown, setShowLinkedWorkItemsDropdown] =
    useState(false);
  const [editingLinkedItems, setEditingLinkedItems] = useState(false);
  const [showLinkedItemsInterface, setShowLinkedItemsInterface] =
    useState(true);
  const [restrictToValue, setRestrictToValue] = useState<string>("");
  const [isFlagged, setIsFlagged] = useState<boolean>(false);
  const [projectValue, setProjectValue] = useState<string>("");
  const [isCreating, setIsCreating] = useState<boolean>(false);

  // Use actual users from app state instead of hardcoded sample users
  const availableUsers = state.jiraState.users.map((user) => ({
    name: user.name,
    initials: user.initials,
    avatar: user.avatar,
  }));

  // Available tickets for linking (exclude current ticket - though we don't have one yet in create mode)
  const availableTicketsForLinking = state.jiraState.tickets;

  // Filter tickets based on search value
  const filteredTicketsForLinking = availableTicketsForLinking.filter(
    (t) =>
      t.title
        ?.toLowerCase()
        .includes(linkedWorkItemsSearchValue.toLowerCase()) ||
      t.id == linkedWorkItemsSearchValue.toLowerCase()
  );

  // Helper function to generate user color
  function generateUserColor(name: string): string {
    const colors = [
      "bg-blue-500",
      "bg-green-500",
      "bg-purple-500",
      "bg-red-500",
      "bg-indigo-500",
      "bg-yellow-500",
    ];
    const index = name.charCodeAt(0) % colors.length;
    return colors[index];
  }

  const assigneeOptions = [
    ...availableUsers.map((user) => ({
      ...user,
      type: "user" as const,
      color: generateUserColor(user.name),
    })),
    { name: "Unassigned", type: "unassigned" as const },
    { name: "Automatic", type: "automatic" as const },
  ];

  // Filter users based on search term
  const filteredUsers = availableUsers.filter((user) =>
    user.name.toLowerCase().includes(reporterValue?.toLowerCase() || "")
  );

  const filteredAssigneeOptions = assigneeOptions.filter((option) =>
    option.name.toLowerCase().includes(assigneeValue.toLowerCase())
  );

  // Get current user for avatar display
  const currentUser = availableUsers.find(
    (user) => user?.name === reporterValue
  );

  // Get current assignee for avatar display
  const currentAssignee = assigneeOptions.find(
    (option) => option.name === assigneeValue
  );

  const resolvedProject =
    (projectValue
      ? state.jiraState.projects.find((p) => p.id === projectValue)
      : undefined) ||
    state.uiState.currentProject ||
    state.jiraState.projects[0] ||
    null;

  const uiCurrentBoard = state.uiState.currentBoard;

  const resolvedBoard = (() => {
    if (resolvedProject) {
      const boardByProject = state.jiraState.boards.find(
        (b) => b.projectId === resolvedProject.id
      );
      if (boardByProject) {
        return boardByProject;
      }
    }

    if (
      uiCurrentBoard &&
      (!resolvedProject || uiCurrentBoard.projectId === resolvedProject.id)
    ) {
      const boardFromState = state.jiraState.boards.find(
        (b) => b.id === uiCurrentBoard.id
      );
      return boardFromState || uiCurrentBoard;
    }

    return state.jiraState.boards[0] || null;
  })();

  // Get board columns for dynamic status options
  const boardColumns = resolvedBoard?.boardColumns || [];

  // Status options with proper API mapping - use dynamic board columns
  const getStatusColor = (status: string) => {
    // Check if it's a custom board column first
    const customColumn = boardColumns.find((col) => col.type === status);
    if (customColumn) {
      // You can add custom colors for new columns or use a default
      return "bg-blue-100 text-blue-800";
    }
    // Fallback to hardcoded colors
    switch (status) {
      case "in-progress":
        return "bg-blue-100 text-blue-800";
      case "done":
        return "bg-green-100 text-green-800";
      case "testing":
        return "bg-blue-100 text-blue-800";
      case "bugs":
        return "bg-red-100 text-red-800";
      case "todo":
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusText = (status: string) => {
    // Check if it's a custom board column first
    const customColumn = boardColumns.find((col) => col.type === status);
    if (customColumn) {
      return customColumn.name;
    }
    // Fallback to hardcoded text
    switch (status) {
      case "in-progress":
        return "In Progress";
      case "todo":
        return "To Do";
      case "testing":
        return "Testing";
      case "bugs":
        return "Bug";
      case "done":
        return "Done";
      default:
        return status;
    }
  };

  // Create status options from board columns with fallback
  const statusOptions =
    boardColumns.length > 0
      ? boardColumns.map((column) => ({
          value: column.type,
          label: column.name.toUpperCase(),
          color: getStatusColor(column.type),
        }))
      : [
          { value: "todo", label: "TO DO", color: "bg-gray-100 text-gray-700" },
          {
            value: "in-progress",
            label: "IN PROGRESS",
            color: "bg-blue-100 text-blue-700",
          },
          {
            value: "testing",
            label: "TESTING",
            color: "bg-yellow-100 text-yellow-700",
          },
          {
            value: "done",
            label: "DONE",
            color: "bg-green-100 text-green-700",
          },
          { value: "bugs", label: "BUGS", color: "bg-red-100 text-red-700" },
        ];

  const currentStatus =
    statusOptions.find((status) => status.value === statusValue) ||
    statusOptions[0];

  // Effect to set initial due date when provided
  useEffect(() => {
    if (initialDueDate) {
      setDueDate(initialDueDate);
    }
  }, [initialDueDate]);

  // Reset form when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setSummaryValue("");
      setSummaryTouched(false);
      setDescriptionValue("");
      setAssigneeValue(prefilledValues?.assignee || "Automatic");
      setReporterValue("");
      setPriorityValue(prefilledValues?.priority || TicketPriority.Medium);
      setStatusValue(prefilledValues?.status || "todo");
      setWorkTypeValue(prefilledValues?.workType || TicketType.Task);
      setDueDate(initialDueDate || undefined);
      setStartDate(undefined);
      setSelectedLabels([]);
      setNewLabel("");
      setShowLabelInput(false);
      setUploadedFiles([]);
      setStoryPointsValue("");
      setSprintValue("");
      setParentValue("");
      setTeamValue("");
      setLinkedWorkItems([]);
      setLinkedItemsType(IssueLinkType.RelatesTo);
      setLinkedWorkItemsSearchValue("");
      setShowLinkedWorkItemsDropdown(false);
      setEditingLinkedItems(false);
      setRestrictToValue("");
      setIsFlagged(false);
      setProjectValue(prefilledValues?.project || "");
    }
  }, [isOpen, prefilledValues, initialDueDate]);

  // Label management functions
  const handleAddLabel = (label: string) => {
    if (label.trim() && !selectedLabels.includes(label.trim())) {
      setSelectedLabels([...selectedLabels, label.trim()]);
      setNewLabel("");
      setShowLabelInput(false);
    }
  };

  const handleRemoveLabel = (labelToRemove: string) => {
    setSelectedLabels(
      selectedLabels.filter((label) => label !== labelToRemove)
    );
  };

  // File upload functions
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files) {
      setUploadedFiles(Array.from(files));
    }
  };

  const handleFileDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const files = event.dataTransfer.files;
    if (files) {
      setUploadedFiles(Array.from(files));
    }
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
  };

  const removeFile = (index: number) => {
    setUploadedFiles(uploadedFiles.filter((_, i) => i !== index));
  };

  // Linked work items handlers
  const handleLinkedWorkItemsSearchChange = (value: string) => {
    setLinkedWorkItemsSearchValue(value);
    // Show dropdown when user types and there are results to show
    setShowLinkedWorkItemsDropdown(value.length > 0);
  };

  const handleSelectLinkedWorkItem = (ticketToLink: Ticket) => {
    if (ticketToLink) {
      // Check if this ticket is already in pending links
      const isAlreadyPending = linkedWorkItems.some(
        (link) => link.targetTicketId === ticketToLink.id
      );

      if (isAlreadyPending) {
        // If pending, remove it from pending links
        setLinkedWorkItems((prev) =>
          prev.filter((link) => link.targetTicketId !== ticketToLink.id)
        );
        return;
      }

      // Add new link to pending
      const linkedWorkItem: IssueLink = {
        id: `LINK-${Date.now()}`,
        sourceTicketId: "temp-id", // Will be updated when ticket is created
        targetTicketId: ticketToLink.id,
        type: linkedItemsType,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      // Add to local state
      setLinkedWorkItems((prev) => [...prev, linkedWorkItem]);
    }
  };

  // Handle link type change - update all pending linked work items to use the new type
  const handleLinkedItemsTypeChange = (newType: IssueLinkType) => {
    setLinkedItemsType(newType);

    // Update all pending linked work items to use the new type
    setLinkedWorkItems((prev) =>
      prev.map((link) => ({
        ...link,
        type: newType,
        updatedAt: new Date().toISOString(),
      }))
    );
  };

  const handleRemoveLinkedWorkItem = (index: number) => {
    setLinkedWorkItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleCancelLinkedItemsEdit = () => {
    setLinkedWorkItemsSearchValue("");
    setEditingLinkedItems(false);
    setShowLinkedWorkItemsDropdown(false);
  };

  // Helper function to get display text for link type
  const getLinkTypeDisplayText = (type: IssueLinkType): string => {
    switch (type) {
      case IssueLinkType.IsBlockedBy:
        return "is blocked by";
      case IssueLinkType.Blocks:
        return "blocks";
      case IssueLinkType.Duplicates:
        return "duplicates";
      case IssueLinkType.Clones:
        return "clones";
      case IssueLinkType.IsClonedBy:
        return "is cloned by";
      case IssueLinkType.RelatesTo:
      default:
        return "relates to";
    }
  };

  const handleCreateTicket = async () => {
    if (!summaryValue.trim()) {
      setSummaryTouched(true);
      return;
    }

    setIsCreating(true);

    try {
      // Convert selected assignee to actual User object from state
      const selectedAssigneeUser: User | undefined =
        assigneeValue !== "Unassigned" && assigneeValue !== "Automatic"
          ? state.jiraState.users.find((user) => user.name === assigneeValue) ??
            undefined
          : undefined;

      // Convert selected reporter to actual User object from state
      const selectedReporterUser: User | undefined = reporterValue
        ? state.jiraState.users.find((user) => user.name === reporterValue) ??
          undefined
        : undefined;

      // Use first user as fallback if no reporter is selected
      const finalReporter = selectedReporterUser || state.jiraState.users[0];

      if (!finalReporter) {
        toast({
          title: "Error",
          description: "No users available. Please add users to the system.",
          variant: "destructive",
        });
        setIsCreating(false);
        return;
      }

      // Use resolved project/board contexts
      const selectedProject = resolvedProject;
      const boardForTicket = resolvedBoard ?? state.jiraState.boards[0] ?? null;

      if (!selectedProject) {
        toast({
          title: "Error",
          description: "Please select a project",
          variant: "destructive",
        });
        setIsCreating(false);
        return;
      }

      if (!boardForTicket) {
        toast({
          title: "Error",
          description: "No boards available for the selected project.",
          variant: "destructive",
        });
        setIsCreating(false);
        return;
      }

      // Find selected sprint if any, or auto-assign to active sprint
      let selectedSprint = sprintValue
        ? state.jiraState.sprints.find((s) => s.id === sprintValue)
        : undefined;

      // If no sprint is explicitly selected, try to assign to an active sprint
      // so the ticket shows on the board instead of only in backlog
      if (!selectedSprint) {
        const targetBoardId = boardForTicket.id;
        const activeSprints = state.jiraState.sprints
          .filter(
            (sprint) =>
              sprint.status === SprintStatus.InProgress &&
              sprint.boardId === targetBoardId
          )
          .sort((a, b) => {
            const bStart = sprintStartTime(b);
            const aStart = sprintStartTime(a);
            if (bStart !== aStart) {
              return bStart - aStart;
            }
            return sprintCreatedTime(b) - sprintCreatedTime(a);
          });
        selectedSprint = activeSprints[0];
      }

      // Map frontend IDs to backend integer IDs
      const backendProjectId = await mapProjectId(selectedProject.id);
      const backendBoardId = await mapBoardId(boardForTicket.id);
      const backendReporterId = await mapUserId(finalReporter.id);
      const backendAssigneeId = selectedAssigneeUser
        ? await mapUserId(selectedAssigneeUser.id)
        : null;
      const backendSprintId = selectedSprint
        ? await mapSprintId(selectedSprint.id)
        : null;

      if (!backendReporterId) {
        toast({
          title: "Error",
          description:
            "Unable to map reporter ID to backend. Please ensure users are synced.",
          variant: "destructive",
        });
        setIsCreating(false);
        return;
      }

      // Map frontend enum values to backend enum values
      const mapPriority = (priority: TicketPriority): string => {
        const mapping: Record<TicketPriority, string> = {
          [TicketPriority.Lowest]: "low",
          [TicketPriority.Low]: "low",
          [TicketPriority.Medium]: "medium",
          [TicketPriority.High]: "high",
          [TicketPriority.Highest]: "critical",
        };
        return mapping[priority] || "medium";
      };

      const mapTicketType = (type: TicketType): string => {
        const mapping: Record<TicketType, string> = {
          [TicketType.Task]: "task",
          [TicketType.Bug]: "bug",
          [TicketType.Story]: "story",
          [TicketType.Epic]: "epic",
          [TicketType.Subtask]: "subtask",
          [TicketType.Request]: "task", // Map request to task
          [TicketType.Feature]: "task", // Map feature to task
        };
        return mapping[type] || "task";
      };

      const mapStatus = (status: string): string => {
        const mapping: Record<string, string> = {
          todo: "backlog",
          "in-progress": "in-progress",
          done: "done",
          testing: "in-review",
          bugs: "blocked",
        };
        return mapping[status] || "backlog";
      };

      // Prepare backend API request
      const backendRequest = {
        summary: summaryValue,
        description: descriptionValue || undefined,
        type: mapTicketType(workTypeValue),
        priority: mapPriority(priorityValue),
        project_id: backendProjectId,
        board_id: backendBoardId || undefined,
        sprint_id: backendSprintId || undefined,
        reporter_id: backendReporterId,
        assignee_id: backendAssigneeId || undefined,
        status: mapStatus(statusValue),
        story_points: storyPointsValue
          ? parseFloat(storyPointsValue)
          : undefined,
      };

      console.log("🚀 Calling backend API to create ticket:", backendRequest);

      // Call backend API
      const backendResponse = await api.post<{
        id: number;
        sequence_num: number;
        summary: string;
        description?: string;
        type: string;
        priority: string;
        status: string;
        project_id: number;
        board_id?: number;
        sprint_id?: number;
        reporter_id: number;
        assignee_id?: number;
        story_points?: number;
        created_at: string;
        updated_at: string;
      }>(`/api/v1/projects/${backendProjectId}/tickets`, backendRequest);

      console.log("✅ Backend API response:", backendResponse);

      // Prepare ticket request data for local state (to maintain compatibility)
      const ticketRequest = {
        title: summaryValue,
        description: descriptionValue,
        priority: priorityValue,
        type: workTypeValue,
        status: statusValue as any, // Include the selected status
        assignee: selectedAssigneeUser,
        reporter: selectedReporterUser as User,
        projectId: selectedProject.id,
        boardId: boardForTicket.id,
        sprintId: selectedSprint?.id,
        storyPoints: storyPointsValue ? parseInt(storyPointsValue) : undefined,
        dueDate: dueDate
          ? new Date(
              Date.UTC(
                dueDate.getFullYear(),
                dueDate.getMonth(),
                dueDate.getDate()
              )
            ).toISOString()
          : undefined,
        startDate: startDate ? startDate.toISOString() : undefined,
        labels:
          selectedLabels.length > 0
            ? state.jiraState.labels.filter((label) =>
                selectedLabels.includes(label.name)
              )
            : undefined,
      };

      // Also update local state to keep UI in sync
      console.log("🚀 Updating local state with CREATE_TICKET");
      dispatch({
        type: "CREATE_TICKET",
        payload: ticketRequest,
      });
      console.log("🚀 CREATE_TICKET dispatched successfully");

      // Handle linked work items after ticket creation
      if (linkedWorkItems.length > 0) {
        // Get the newly created ticket ID (project-specific numbering)
        const projectTickets = state.jiraState.tickets.filter(
          (t) => t.projectId === selectedProject.id
        );
        const newTicketId = `TICKET-${projectTickets.length + 1}`;

        console.log(
          "🔗 Processing linked work items for new ticket:",
          newTicketId
        );

        // Create reciprocal links and update both tickets
        const counterpartType = (type: IssueLinkType): IssueLinkType => {
          switch (type) {
            case IssueLinkType.Blocks:
              return IssueLinkType.IsBlockedBy;
            case IssueLinkType.IsBlockedBy:
              return IssueLinkType.Blocks;
            case IssueLinkType.RelatesTo:
              return IssueLinkType.RelatesTo;
            case IssueLinkType.Duplicates:
              return IssueLinkType.Duplicates;
            case IssueLinkType.Clones:
              return IssueLinkType.IsClonedBy;
            case IssueLinkType.IsClonedBy:
              return IssueLinkType.Clones;
            default:
              return IssueLinkType.RelatesTo;
          }
        };

        const now = new Date().toISOString();

        // Process all linked work items
        linkedWorkItems.forEach((link, index) => {
          // Create the link from new ticket to target ticket
          const newLink: IssueLink = {
            ...link,
            id: `LINK-${Date.now()}-${index}`,
            sourceTicketId: newTicketId,
            createdAt: now,
            updatedAt: now,
          };

          // Create the reciprocal link from target ticket to new ticket
          const reciprocalLink: IssueLink = {
            id: `LINK-${Date.now()}-r-${index}`,
            sourceTicketId: link.targetTicketId,
            targetTicketId: newTicketId,
            type: counterpartType(link.type),
            createdAt: now,
            updatedAt: now,
          };

          console.log("🔗 Creating link:", newLink);
          console.log("🔗 Creating reciprocal link:", reciprocalLink);

          // Add links after a short delay to ensure the ticket exists in state
          setTimeout(() => {
            // Add link to the new ticket using existing ADD_MULTIPLE_LINKED_WORK_ITEMS action
            dispatch({
              type: "ADD_MULTIPLE_LINKED_WORK_ITEMS",
              payload: {
                ticketId: newTicketId,
                linkedWorkItems: [newLink],
              },
            });

            // Add reciprocal link to the target ticket using existing ADD_MULTIPLE_LINKED_WORK_ITEMS action
            dispatch({
              type: "ADD_MULTIPLE_LINKED_WORK_ITEMS",
              payload: {
                ticketId: link.targetTicketId,
                linkedWorkItems: [reciprocalLink],
              },
            });
          }, 200 + index * 50); // Stagger the updates slightly
        });
      }

      // Show success message
      toast({
        title: "Ticket created successfully",
        description: `Ticket "${summaryValue}" has been created.`,
      });

      // Call the onCreateTicket callback if provided
      /*if (onCreateTicket) {
        // Since we don't have the result directly, we'll need to get it from the state
        // For now, we'll create a mock result based on the request
        const mockResult: Ticket = {
          id: `TICKET-${Date.now()}`,
          title: summaryValue,
          description: descriptionValue,
          type: workTypeValue as any,
          status: statusValue as any,
          priority: priorityValue as any,
          assignee: assignee,
          reporter: reporter as any,
          labels: selectedLabels.length > 0 ? selectedLabels.map(label => ({
            id: label,
            name: label,
            color: "#000000",
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          })) : [],
          storyPoints: storyPointsValue ? parseInt(storyPointsValue) : undefined,
          dueDate: dueDate ? dueDate.toISOString() : undefined,
          startDate: startDate ? startDate.toISOString() : undefined,
          project: ticketRequest.project,
          board: ticketRequest.board,
          isArchived: false,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        onCreateTicket(mockResult);
      }*/

      // Reset form values
      setSummaryValue("");
      setSummaryTouched(false);
      setDescriptionValue("");
      setAssigneeValue("Automatic");
      setReporterValue("");
      setPriorityValue(TicketPriority.Medium);
      setStatusValue("todo");
      setWorkTypeValue(TicketType.Task);
      setDueDate(undefined);
      setStartDate(undefined);
      setSelectedLabels([]);
      setNewLabel("");
      setUploadedFiles([]);
      setStoryPointsValue("");
      setSprintValue("");
      setParentValue("");
      setTeamValue("");
      setLinkedWorkItems([]);
      setLinkedItemsType(IssueLinkType.RelatesTo);
      setLinkedWorkItemsSearchValue("");
      setShowLinkedWorkItemsDropdown(false);
      setEditingLinkedItems(false);
      setRestrictToValue("");
      setIsFlagged(false);

      // Close modal
      onClose();
    } catch (error) {
      console.error("Failed to create ticket:", error);
      toast({
        title: "Error creating ticket",
        description:
          error instanceof Error
            ? error.message
            : "An unexpected error occurred",
        variant: "destructive",
      });
    } finally {
      setIsCreating(false);
    }
  };

  const selectedWorkType = workTypeOptions.find(
    (w) => w.value === workTypeValue
  );
  const SelectedWorkIcon = selectedWorkType?.icon ?? Square;
  const selectedIconClass =
    "w-4 h-4 " + (selectedWorkType?.color ?? "text-gray-600");

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden p-0 bg-white border border-gray-200 rounded-lg shadow-xl flex flex-col">
        {/* Header */}
        <DialogHeader className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-2xl font-semibold text-gray-900">
              Create
            </DialogTitle>
            <div className="flex items-center space-x-1">
              {/* <Button
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0 rounded hover:bg-gray-100"
              >
                <Minus className="w-4 h-4 text-gray-500" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0 rounded hover:bg-gray-100"
              >
                <Maximize2 className="w-4 h-4 text-gray-500" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0 rounded hover:bg-gray-100"
              >
                <MoreHorizontal className="w-4 h-4 text-gray-500" />
              </Button> */}
              <Button
                variant="ghost"
                size="sm"
                onClick={onClose}
                className="h-8 w-8 p-0 rounded hover:bg-gray-100"
              >
                <X className="w-4 h-4 text-gray-500" />
              </Button>
            </div>
          </div>
        </DialogHeader>

        {/* Informational Banner */}
        {/* <div className="px-6 py-4 bg-purple-50 border-b border-purple-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-6 h-6 bg-blue-500 rounded flex items-center justify-center">
                <Play className="w-3 h-3 text-white" />
              </div>
              <span className="text-blue-600 font-medium text-sm">
                Introduction to work items
              </span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0 rounded hover:bg-purple-100"
            >
              <X className="w-3 h-3 text-gray-500" />
            </Button>
          </div>
        </div> */}

        {/* Content */}
        <div className="p-6 flex-1 overflow-y-auto max-h-[60vh]">
          {/* Required Fields Notice */}
          <div className="mb-6">
            <p className="text-sm text-gray-600">
              Required fields are marked with an asterisk{" "}
              <span className="text-red-500">*</span>
            </p>
          </div>

          {/* Form Fields */}
          <div className="space-y-6">
            {/* Project Field */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-900">
                Project <span className="text-red-500">*</span>
              </label>
              <Select value={projectValue} onValueChange={setProjectValue}>
                <SelectTrigger className="w-80 h-10 bg-white border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                  <SelectValue placeholder="Select project" />
                </SelectTrigger>
                <SelectContent>
                  {state.jiraState.projects.map((project) => (
                    <SelectItem key={project.id} value={project.id}>
                      <div className="flex items-center space-x-2">
                        <Folder className="w-4 h-4 text-purple-500" />
                        <span>
                          {project.name} ({project.key})
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Work Type Field */}
            {/* <div className="space-y-2">
              <label className="text-sm font-medium text-gray-900">
                Work type <span className="text-red-500">*</span>
              </label>
              <Select value={workTypeValue} onValueChange={setWorkTypeValue}>
                <SelectTrigger className="w-80 h-10 bg-white border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                  <SelectValue placeholder="Select work type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Task">
                    <div className="flex items-center space-x-2">
                      <CheckSquare className="w-4 h-4 text-blue-500" />
                      <span>Task</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="Story">
                    <div className="flex items-center space-x-2">
                      <CheckSquare className="w-4 h-4 text-blue-500" />
                      <span>Story</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="Bug">
                    <div className="flex items-center space-x-2">
                      <CheckSquare className="w-4 h-4 text-blue-500" />
                      <span>Bug</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
              <div className="flex items-center space-x-1">
                <a href="#" className="text-sm text-blue-600 hover:text-blue-800 flex items-center space-x-1">
                  <span>Learn about work types</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div> */}
            {/* Work type */}
            <div className="space-y-2 mb-6">
              <label className="text-sm font-medium text-gray-900">
                Work type <span className="text-red-500">*</span>
              </label>
              <Select
                value={workTypeValue}
                onValueChange={(v) => setWorkTypeValue(v as TicketType)}
              >
                <SelectTrigger className="w-80 h-10 bg-white border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                  <SelectValue>
                    <div className="flex items-center gap-2">
                      <SelectedWorkIcon className={selectedIconClass} />
                      <span>
                        {workTypeOptions.find(
                          (opt) => opt.value === workTypeValue
                        )?.label || "Select work type"}
                      </span>
                    </div>
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="w-56">
                  {workTypeOptions.map((opt) => {
                    const Icon = opt.icon;
                    const isSelected = workTypeValue === opt.value;
                    const itemIconClass = "w-4 h-4 " + opt.color;
                    return (
                      <SelectItem
                        key={opt.value}
                        value={opt.value}
                        className="cursor-pointer data-[state=checked]:bg-blue-50 data-[state=checked]:text-blue-700"
                      >
                        <div className="flex items-center gap-3">
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4 text-blue-600" />
                          ) : (
                            <Icon className={itemIconClass} />
                          )}
                          <span className="text-sm">{opt.label}</span>
                        </div>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
              <div className="flex items-center space-x-1">
                <a
                  href="#"
                  className="text-sm text-blue-600 hover:text-blue-800 flex items-center space-x-1"
                >
                  <span>Learn about work types</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            {/* Status Field */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-900">
                Status
              </label>
              <Select value={statusValue} onValueChange={setStatusValue}>
                <SelectTrigger className="w-80 h-10 bg-white border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                  <SelectValue>
                    <div
                      className={`px-2 py-1 rounded-full text-sm font-medium ${currentStatus.color} mr-3`}
                    >
                      {currentStatus.label}
                    </div>
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="w-80">
                  {statusOptions
                    .filter((status) => status.value !== statusValue)
                    .map((status) => (
                      <SelectItem
                        key={status.value}
                        value={status.value}
                        className="relative group w-full"
                      >
                        <div
                          className={`w-full px-2 py-1 text-sm font-medium ${status.color} group-hover:bg-blue-50 group-hover:text-blue-800 group-hover:border-l-2 group-hover:border-l-blue-500`}
                        >
                          {status.label}
                        </div>
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-gray-500">
                This is the initial status upon creation.
              </p>
            </div>

            {/* Summary Field */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-900">
                Summary <span className="text-red-500">*</span>
              </label>
              <Input
                className={`w-full h-10 bg-white rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                  summaryTouched && !summaryValue
                    ? "border-red-300 focus:ring-red-500 focus:border-red-500"
                    : "border-gray-300"
                }`}
                placeholder="Enter summary"
                value={summaryValue}
                onChange={(e) => setSummaryValue(e.target.value)}
                onFocus={() => setSummaryTouched(true)}
                onBlur={() => setSummaryTouched(true)}
              />
              {summaryTouched && !summaryValue && (
                <div className="flex items-center space-x-1 text-red-600">
                  <AlertTriangle className="w-4 h-4" />
                  <span className="text-sm">Summary is required</span>
                </div>
              )}
            </div>

            {/* Description Field */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-900">
                Description
              </label>
              <Textarea
                className="w-full min-h-32 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Paste a Confluence link here, and we can help generate the description from the page's contents."
                value={descriptionValue}
                onChange={(e) => setDescriptionValue(e.target.value)}
              />
            </div>

            {/* Assignee Field */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-900">
                Assignee
              </label>
              <div className="space-y-2">
                <div className="flex justify-end">
                  <Button
                    variant="link"
                    className="text-blue-600 hover:text-blue-800 p-0 h-auto text-sm"
                    onClick={() => setAssigneeValue("John Doe")}
                  >
                    Assign to me
                  </Button>
                </div>
                <div className="relative">
                  <div className="flex items-center space-x-2 h-10 px-3 bg-white border border-gray-300 rounded-md w-full">
                    {currentAssignee?.type === "user" ? (
                      <div
                        className={`w-6 h-6 ${currentAssignee.color} rounded-full flex items-center justify-center`}
                      >
                        <span className="text-white text-xs font-medium">
                          {currentAssignee.initials}
                        </span>
                      </div>
                    ) : (
                      <UserIcon className="w-4 h-4 text-gray-400" />
                    )}
                    <input
                      type="text"
                      className="flex-1 bg-transparent border-none outline-none text-gray-600"
                      placeholder="Start typing to search..."
                      value={assigneeValue}
                      onChange={(e) => setAssigneeValue(e.target.value)}
                      onFocus={() => {
                        setShowAssigneeSuggestions(true);
                        // Clear the field if it contains the default "Automatic" value
                        if (assigneeValue === "Automatic") {
                          setAssigneeValue("");
                        }
                      }}
                      onBlur={() => {
                        setTimeout(() => {
                          setShowAssigneeSuggestions(false);
                          // If field is empty or doesn't exactly match any valid option, revert to "Automatic"
                          if (
                            assigneeValue === "" ||
                            !assigneeOptions.some(
                              (option) => option.name === assigneeValue
                            )
                          ) {
                            setAssigneeValue("Automatic");
                          }
                        }, 200);
                      }}
                    />
                  </div>
                  {/* Autocomplete suggestion box - show when input is focused */}
                  {showAssigneeSuggestions && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-md shadow-lg p-3 z-10 max-h-64 overflow-y-auto">
                      <p className="text-sm text-gray-500 mb-2">
                        Start typing to get a list of possible matches.
                      </p>
                      <div className="space-y-1">
                        {filteredAssigneeOptions.length > 0 ? (
                          filteredAssigneeOptions.map((option, index) => (
                            <div
                              key={index}
                              className="flex items-center space-x-2 p-2 hover:bg-gray-50 rounded cursor-pointer"
                              onMouseDown={(e) => {
                                e.preventDefault(); // Prevent input blur
                                setAssigneeValue(option.name);
                                setShowAssigneeSuggestions(false);
                              }}
                            >
                              {option.type === "unassigned" ? (
                                <UserIcon className="w-4 h-4 text-gray-400" />
                              ) : option.type === "automatic" ? (
                                <UserIcon className="w-4 h-4 text-gray-400" />
                              ) : (
                                <div
                                  className={`w-6 h-6 ${option.color} rounded-full flex items-center justify-center`}
                                >
                                  <span className="text-white text-xs font-medium">
                                    {option.initials}
                                  </span>
                                </div>
                              )}
                              <div className="flex flex-col">
                                <span className="text-sm text-gray-900">
                                  {option.name}
                                </span>
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="p-2 text-sm text-gray-500">
                            No matches found
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Priority Field */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-900">
                Priority
              </label>
              <Select
                value={priorityValue}
                onValueChange={(v) => setPriorityValue(v as TicketPriority)}
              >
                <SelectTrigger className="w-80 h-10 bg-white border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                  <SelectValue>
                    <div className="flex items-center space-x-2">
                      {/* <div className={`w-3 h-3 rounded ${priorityValue === "Low" ? "bg-gray-300" :
                        priorityValue === "Medium" ? "bg-orange-400" :
                          priorityValue === "High" ? "bg-red-500" :
                            "bg-orange-400"
                        }`}></div> */}
                      {priorityValue === TicketPriority.Highest ? (
                        <ChevronsUp className="w-3 h-3 text-red-600" />
                      ) : priorityValue === TicketPriority.High ? (
                        <ChevronUp className="w-3 h-3 text-red-600" />
                      ) : priorityValue === TicketPriority.Medium ? (
                        <Equal className="w-3 h-3 text-orange-500" />
                      ) : priorityValue === TicketPriority.Low ? (
                        <ChevronDown className="w-3 h-3 text-red-600" />
                      ) : priorityValue === TicketPriority.Lowest ? (
                        <ChevronsDown className="w-3 h-3 text-red-600" />
                      ) : (
                        ""
                      )}
                      <span>{priorityValue}</span>
                    </div>
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={TicketPriority.Highest}>
                    <div className="flex items-center space-x-2">
                      <ChevronsUp className="w-3 h-3 text-red-600" />
                      <span>Highest</span>
                    </div>
                  </SelectItem>
                  <SelectItem value={TicketPriority.High}>
                    <div className="flex items-center space-x-2">
                      <ChevronUp className="w-3 h-3 text-red-600" />
                      <span>High</span>
                    </div>
                  </SelectItem>
                  <SelectItem value={TicketPriority.Medium}>
                    <div className="flex items-center space-x-2">
                      <Equal className="w-3 h-3 text-red-600" />
                      <span>Medium</span>
                    </div>
                  </SelectItem>
                  <SelectItem value={TicketPriority.Low}>
                    <div className="flex items-center space-x-2">
                      <ChevronDown className="w-3 h-3 text-red-600" />
                      <span>Low</span>
                    </div>
                  </SelectItem>
                  <SelectItem value={TicketPriority.Lowest}>
                    <div className="flex items-center space-x-2">
                      <ChevronsDown className="w-3 h-3 text-red-600" />
                      <span>Lowest</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
              <div className="flex items-center space-x-1">
                <a
                  href="#"
                  className="text-sm text-blue-600 hover:text-blue-800 flex items-center space-x-1"
                >
                  <span>Learn about priority levels</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            {/* Parent Field */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-900">
                Parent
              </label>
              <Select value={parentValue} onValueChange={setParentValue}>
                <SelectTrigger className="w-80 h-10 bg-white border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                  <SelectValue placeholder="Select parent" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="parent-1">Parent Story 1</SelectItem>
                  <SelectItem value="parent-2">Parent Story 2</SelectItem>
                  <SelectItem value="parent-3">Parent Story 3</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-gray-500">
                Your work type hierarchy determines the work items you can
                select here.
              </p>
            </div>

            {/* Due Date Field */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-900">
                Due date
              </label>
              <div className="relative">
                <Popover
                  open={showDueDateCalendar}
                  onOpenChange={setShowDueDateCalendar}
                >
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-80 h-10 justify-start text-left font-normal bg-white border border-gray-300 rounded-md hover:bg-gray-50",
                        !dueDate && "text-gray-500"
                      )}
                    >
                      <span className="flex-1 text-left">
                        {dueDate ? format(dueDate, "PPP") : "Select date"}
                      </span>
                      <CalendarIcon className="w-4 h-4 text-gray-400" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={dueDate}
                      onSelect={(date) => {
                        setDueDate(date);
                        setShowDueDateCalendar(false);
                      }}
                      initialFocus
                    />
                    {dueDate && (
                      <div className="p-2 border-t border-gray-200">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setDueDate(undefined);
                            setShowDueDateCalendar(false);
                          }}
                          className="w-full text-gray-600 hover:text-gray-700 hover:bg-gray-50 rounded-md text-xs h-7"
                        >
                          <X className="w-3 h-3 mr-1" />
                          Clear date
                        </Button>
                      </div>
                    )}
                  </PopoverContent>
                </Popover>
              </div>
            </div>

            {/* Labels Field */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-900">
                Labels
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {selectedLabels.map((label, index) => (
                  <Badge
                    key={index}
                    variant="secondary"
                    className="flex items-center gap-1"
                  >
                    {label}
                    <button
                      onClick={() => handleRemoveLabel(label)}
                      className="text-gray-500 hover:text-gray-700"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
                {showLabelInput && (
                  <div className="flex items-center gap-1">
                    <Input
                      type="text"
                      value={newLabel}
                      onChange={(e) => setNewLabel(e.target.value)}
                      onKeyPress={(e) => {
                        if (e.key === "Enter") {
                          handleAddLabel(newLabel);
                        }
                      }}
                      onBlur={() => {
                        if (newLabel.trim()) {
                          handleAddLabel(newLabel);
                        }
                      }}
                      className="flex-1"
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleAddLabel(newLabel)}
                    >
                      <Plus className="h-3 w-3" />
                    </Button>
                  </div>
                )}
                {!showLabelInput && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-gray-600 hover:text-gray-900"
                      >
                        <Tag className="w-4 h-4 mr-1" />
                        Add label
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-48">
                      {state.jiraState.labels
                        .filter((label) => !selectedLabels.includes(label.name))
                        .map((label) => (
                          <DropdownMenuItem
                            key={label.id}
                            className="cursor-pointer"
                            onClick={() => handleAddLabel(label.name)}
                          >
                            <div className="flex items-center space-x-2">
                              <div
                                className="w-3 h-3 rounded-full"
                                style={{ backgroundColor: label.color }}
                              />
                              <span>{label.name}</span>
                            </div>
                          </DropdownMenuItem>
                        ))}
                      <DropdownMenuItem
                        className="text-blue-600 cursor-pointer border-t"
                        onClick={() => setShowLabelInput(true)}
                      >
                        <Plus className="w-4 h-4 mr-2" />
                        Create new label
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
            </div>

            {/* Team Field */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-900">Team</label>
              <Select value={teamValue} onValueChange={setTeamValue}>
                <SelectTrigger className="w-80 h-10 bg-white border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                  <SelectValue placeholder="Choose a team">
                    <div className="flex items-center space-x-2">
                      <Users className="w-4 h-4 text-gray-400" />
                      <span>
                        {teamValue
                          ? state.jiraState.teams.find(
                              (t) => t.id === teamValue
                            )?.name || teamValue
                          : "Choose a team"}
                      </span>
                    </div>
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {state.jiraState.teams.map((team) => (
                    <SelectItem key={team.id} value={team.id}>
                      <div className="flex items-center space-x-2">
                        <Users className="w-4 h-4 text-blue-500" />
                        <span>{team.name}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-gray-500">
                Associates a team to an issue. You can use this field to search
                and filter issues by team.
              </p>
            </div>

            {/* Start Date Field */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-900">
                Start date
              </label>
              <div className="relative">
                <Popover
                  open={showStartDateCalendar}
                  onOpenChange={setShowStartDateCalendar}
                >
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-80 h-10 justify-start text-left font-normal bg-white border border-gray-300 rounded-md hover:bg-gray-50",
                        !startDate && "text-gray-500"
                      )}
                    >
                      <span className="flex-1 text-left">
                        {startDate ? format(startDate, "PPP") : "Select date"}
                      </span>
                      <CalendarIcon className="w-4 h-4 text-gray-400" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={startDate}
                      onSelect={(date) => {
                        setStartDate(date);
                        setShowStartDateCalendar(false);
                      }}
                      initialFocus
                    />
                    {startDate && (
                      <div className="p-2 border-t border-gray-200">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setStartDate(undefined);
                            setShowStartDateCalendar(false);
                          }}
                          className="w-full text-gray-600 hover:text-gray-700 hover:bg-gray-50 rounded-md text-xs h-7"
                        >
                          <X className="w-3 h-3 mr-1" />
                          Clear date
                        </Button>
                      </div>
                    )}
                  </PopoverContent>
                </Popover>
              </div>
              <p className="text-xs text-gray-500">
                Sets the creation date for this ticket. If not set, current date
                will be used.
              </p>
            </div>

            {/* Sprint Field */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-900">
                Sprint
              </label>
              <Select value={sprintValue} onValueChange={setSprintValue}>
                <SelectTrigger className="w-80 h-10 bg-white border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                  <SelectValue placeholder="Select sprint" />
                </SelectTrigger>
                <SelectContent>
                  {state.jiraState.sprints.map((sprint) => (
                    <SelectItem key={sprint.id} value={sprint.id}>
                      {sprint.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-gray-500">
                Jira Software sprint field
              </p>
            </div>

            {/* Story Point Estimate Field */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-900">
                Story point estimate
              </label>
              <Input
                className="w-80 h-10 bg-white border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Enter story points"
                type="number"
                value={storyPointsValue}
                onChange={(e) => setStoryPointsValue(e.target.value)}
              />
              <p className="text-xs text-gray-500">
                Measurement of complexity and/or size of a requirement.
              </p>
            </div>

            {/* Reporter Field */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-900">
                Reporter <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="flex items-center space-x-2 h-10 px-3 bg-white border border-gray-300 rounded-md w-80">
                  <div
                    className={`w-6 h-6 ${generateUserColor(
                      currentUser?.name || ""
                    )} rounded-full flex items-center justify-center`}
                  >
                    <span className="text-white text-xs font-medium">
                      {currentUser?.initials || (
                        <UserIcon className="w-4 h-4 text-gray-400" />
                      )}
                    </span>
                  </div>
                  <Input
                    type="text"
                    className="flex-1 bg-transparent border-none outline-none text-gray-900"
                    placeholder="Start typing to search..."
                    value={reporterValue}
                    onChange={(e) => setReporterValue(e.target.value)}
                    onFocus={() => setShowReporterSuggestions(true)}
                    onBlur={() =>
                      setTimeout(() => setShowReporterSuggestions(false), 200)
                    }
                  />
                </div>
                {/* Autocomplete suggestion box - show when input is focused */}
                {showReporterSuggestions && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-md shadow-lg p-3 z-10 w-80">
                    <p className="text-sm text-gray-500 mb-2">
                      Start typing to get a list of possible matches.
                    </p>
                    <div className="space-y-1">
                      {filteredUsers.length > 0 ? (
                        filteredUsers.map((user, index) => (
                          <div
                            key={index}
                            className="flex items-center space-x-2 p-2 hover:bg-gray-50 rounded cursor-pointer"
                            onClick={() => {
                              setReporterValue(user.name);
                              setShowReporterSuggestions(false);
                            }}
                          >
                            <div
                              className={`w-6 h-6 ${generateUserColor(
                                user.name
                              )} rounded-full flex items-center justify-center`}
                            >
                              <span className="text-white text-xs font-medium">
                                {user.initials}
                              </span>
                            </div>
                            <span className="text-sm text-gray-900">
                              {user.name}
                            </span>
                          </div>
                        ))
                      ) : (
                        <div className="p-2 text-sm text-gray-500">
                          No matches found
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Attachment Field */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-900">
                Attachment
              </label>
              <div
                className="border-2 border-dashed border-gray-300 rounded-md p-6 bg-gray-50 hover:bg-gray-100 transition-colors"
                onDragOver={handleDragOver}
                onDrop={handleFileDrop}
              >
                <div className="flex items-center justify-center space-x-2">
                  <Upload className="w-5 h-5 text-gray-400" />
                  <span className="text-gray-600">Drop files to attach or</span>
                  <Button
                    variant="link"
                    className="text-blue-600 hover:text-blue-800 p-0 h-auto"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Browse
                  </Button>
                </div>
                <input
                  type="file"
                  multiple
                  ref={fileInputRef}
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </div>

              {/* File Preview Section */}
              {uploadedFiles.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-3">
                  {uploadedFiles.map((file, index) => (
                    <div
                      key={index}
                      className="bg-white border border-gray-200 rounded-lg p-3 flex flex-col items-center hover:shadow-sm transition-shadow relative min-w-[120px] max-w-[140px]"
                    >
                      {/* Remove Button */}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeFile(index)}
                        className="absolute -top-1 -right-1 text-gray-400 hover:text-red-500 h-6 w-6 p-0 rounded-full hover:bg-red-50 bg-white border border-gray-200"
                      >
                        <X className="h-3 w-3" />
                      </Button>

                      {/* File Preview/Icon */}
                      <div className="relative mb-2">
                        {file.type.startsWith("image/") ? (
                          <div className="w-16 h-16 rounded border border-gray-200 overflow-hidden bg-gray-50">
                            <img
                              src={URL.createObjectURL(file)}
                              alt={file.name}
                              className="w-full h-full object-cover"
                              onLoad={() =>
                                URL.revokeObjectURL(URL.createObjectURL(file))
                              }
                            />
                          </div>
                        ) : (
                          <div className="w-16 h-16 rounded border border-gray-200 bg-blue-50 flex items-center justify-center">
                            <div className="w-10 h-12 bg-blue-100 rounded-sm flex items-center justify-center">
                              <span className="text-xs font-medium text-blue-600 uppercase">
                                {file.name.split(".").pop()?.slice(0, 3) ||
                                  "FILE"}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* File Details */}
                      <div className="text-center w-full">
                        <p
                          className="text-xs font-medium text-gray-900 truncate mb-1"
                          title={file.name}
                        >
                          {file.name}
                        </p>
                        <p className="text-xs text-gray-500">
                          {(file.size / 1024).toFixed(1)} KB
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Linked Work Items Field */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-900">
                Linked Work items
              </label>

              {showLinkedItemsInterface ? (
                <div className="space-y-3">
                  <div className="space-y-3">
                    <div className="space-y-3">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Link Type
                        </label>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="outline"
                              size="sm"
                              className="bg-white border border-gray-300 text-gray-900 rounded-md w-80 h-10 justify-between"
                            >
                              {getLinkTypeDisplayText(linkedItemsType)}
                              <ChevronDown className="w-3 h-3 ml-1" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent className="bg-white border border-gray-200 w-full">
                            <DropdownMenuItem
                              onClick={() =>
                                handleLinkedItemsTypeChange(
                                  IssueLinkType.IsBlockedBy
                                )
                              }
                              className="text-gray-900 hover:bg-gray-50"
                            >
                              is blocked by
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() =>
                                handleLinkedItemsTypeChange(
                                  IssueLinkType.Blocks
                                )
                              }
                              className="text-gray-900 hover:bg-gray-50"
                            >
                              blocks
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() =>
                                handleLinkedItemsTypeChange(
                                  IssueLinkType.RelatesTo
                                )
                              }
                              className="text-gray-900 hover:bg-gray-50"
                            >
                              relates to
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() =>
                                handleLinkedItemsTypeChange(
                                  IssueLinkType.Duplicates
                                )
                              }
                              className="text-gray-900 hover:bg-gray-50"
                            >
                              duplicates
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() =>
                                handleLinkedItemsTypeChange(
                                  IssueLinkType.Clones
                                )
                              }
                              className="text-gray-900 hover:bg-gray-50"
                            >
                              clones
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() =>
                                handleLinkedItemsTypeChange(
                                  IssueLinkType.IsClonedBy
                                )
                              }
                              className="text-gray-900 hover:bg-gray-50"
                            >
                              is cloned by
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>

                      <div className="relative">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Search Tickets
                        </label>
                        <div className="flex space-x-2">
                          <div className="relative w-80">
                            <div
                              className={`flex flex-wrap items-center gap-1 px-3 py-0 bg-white border border-gray-300 rounded-md focus-within:outline-none focus-within:ring-2 focus-within:ring-blue-500 focus-within:ring-offset-2 focus-within:border-blue-500 ${
                                linkedWorkItems.length > 0
                                  ? "min-h-[40px]"
                                  : "h-10"
                              }`}
                            >
                              {linkedWorkItems.map((link, index) => (
                                <div
                                  key={link.id}
                                  className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-800 rounded-sm text-sm"
                                >
                                  <span>{link.targetTicketId}</span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleRemoveLinkedWorkItem(index)
                                    }
                                    className="flex items-center justify-center w-4 h-4 text-blue-600 hover:text-blue-800 hover:bg-blue-200 rounded-full"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>
                              ))}
                              <Input
                                value={linkedWorkItemsSearchValue}
                                onChange={(e) =>
                                  handleLinkedWorkItemsSearchChange(
                                    e.target.value
                                  )
                                }
                                onFocus={() => {
                                  if (
                                    linkedWorkItemsSearchValue.length > 0 &&
                                    filteredTicketsForLinking.length > 0
                                  ) {
                                    setShowLinkedWorkItemsDropdown(true);
                                  }
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === "Escape") {
                                    setShowLinkedWorkItemsDropdown(false);
                                  }
                                }}
                                placeholder={
                                  linkedWorkItems.length === 0
                                    ? "Type, search or paste URL"
                                    : ""
                                }
                                className="flex-1 border-none shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:outline-none py-0 px-0 min-w-[120px] bg-transparent"
                              />
                            </div>
                          </div>
                          <Button
                            size="sm"
                            className="bg-blue-600 hover:bg-blue-700 text-white rounded-md"
                            onClick={() => {
                              // Close the dropdown and clear search
                              setShowLinkedWorkItemsDropdown(false);
                              setLinkedWorkItemsSearchValue("");
                              // Hide the selection interface and show read-only list
                              setShowLinkedItemsInterface(false);
                            }}
                            disabled={linkedWorkItems.length === 0}
                          >
                            {linkedWorkItems.length > 0
                              ? `Link (${linkedWorkItems.length})`
                              : "Link"}
                          </Button>
                        </div>

                        {showLinkedWorkItemsDropdown &&
                          filteredTicketsForLinking.length > 0 && (
                            <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-md shadow-lg z-50 max-h-48 overflow-hidden">
                              <div className="p-2 border-b border-gray-200 flex items-center justify-between">
                                <span className="text-xs font-medium text-gray-500">
                                  Available tickets
                                </span>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() =>
                                    setShowLinkedWorkItemsDropdown(false)
                                  }
                                  className="h-6 w-6 p-0 text-gray-400 hover:text-gray-600"
                                >
                                  <X className="h-3 w-3" />
                                </Button>
                              </div>
                              <div className="max-h-40 overflow-y-auto">
                                {filteredTicketsForLinking
                                  .slice(0, 10)
                                  .map((ticketOption) => {
                                    const isAlreadyPending =
                                      linkedWorkItems.some(
                                        (link) =>
                                          link.targetTicketId ===
                                          ticketOption.id
                                      );

                                    return (
                                      <div
                                        key={ticketOption.id}
                                        className="flex items-center p-2 hover:bg-gray-50 cursor-pointer"
                                        onClick={() =>
                                          handleSelectLinkedWorkItem(
                                            ticketOption
                                          )
                                        }
                                      >
                                        <input
                                          type="checkbox"
                                          checked={isAlreadyPending}
                                          className="mr-3 h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                          readOnly
                                        />
                                        <div className="flex-1">
                                          <div className="text-sm font-medium text-gray-900">
                                            {ticketOption.id}{" "}
                                            {ticketOption.title}
                                            {isAlreadyPending && (
                                              <span className="ml-2 text-xs text-green-600">
                                                (Selected)
                                              </span>
                                            )}
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })}
                              </div>
                              {linkedWorkItems.length > 0 && (
                                <div className="p-2 border-t border-gray-200 bg-gray-50">
                                  <div className="flex items-center justify-between">
                                    <span className="text-xs text-gray-600">
                                      {linkedWorkItems.length} item
                                      {linkedWorkItems.length !== 1
                                        ? "s"
                                        : ""}{" "}
                                      selected
                                    </span>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  {linkedWorkItems.length > 0 ? (
                    <div className="space-y-1">
                      {linkedWorkItems.map((link, index) => (
                        <div
                          key={link.id}
                          className="flex items-center justify-between p-2 bg-gray-50 rounded-md"
                        >
                          <span className="text-gray-900 text-sm">
                            {getLinkTypeDisplayText(link.type)}{" "}
                            {link.targetTicketId}
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveLinkedWorkItem(index)}
                            className="text-red-500 hover:text-red-600 rounded-md p-1 h-6 w-6"
                          >
                            <X className="w-3 h-3" />
                          </Button>
                        </div>
                      ))}
                      <Button
                        variant="link"
                        size="sm"
                        onClick={() => setShowLinkedItemsInterface(true)}
                        className="text-blue-600 hover:text-blue-800 p-0 h-auto text-sm"
                      >
                        + Add more linked work items
                      </Button>
                    </div>
                  ) : (
                    <Button
                      variant="link"
                      size="sm"
                      onClick={() => setShowLinkedItemsInterface(true)}
                      className="text-blue-600 hover:text-blue-800 p-0 h-auto text-sm justify-start"
                    >
                      + Add linked work items
                    </Button>
                  )}
                </div>
              )}
            </div>

            {/* Restrict to Field */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-900">
                Restrict to
              </label>
              <Select
                value={restrictToValue}
                onValueChange={setRestrictToValue}
              >
                <SelectTrigger className="w-80 h-10 bg-white border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                  <SelectValue placeholder="Select Roles" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="developers">Developers</SelectItem>
                  <SelectItem value="testers">Testers</SelectItem>
                  <SelectItem value="designers">Designers</SelectItem>
                  <SelectItem value="product-managers">
                    Product Managers
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Flagged Field */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-900">
                Flagged
              </label>
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="impediment"
                    className="w-4 h-4 text-blue-600 bg-white border-gray-300 rounded focus:ring-blue-500 focus:ring-2"
                    checked={isFlagged}
                    onChange={(e) => setIsFlagged(e.target.checked)}
                  />
                  <label htmlFor="impediment" className="text-sm text-gray-700">
                    Impediment
                  </label>
                </div>
                <p className="text-xs text-gray-500">
                  Allows to flag issues with impediments.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <DialogFooter className="p-6 border-t border-gray-200 bg-gray-50">
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center space-x-2">
              {/* <input
                type="checkbox"
                id="create-another"
                className="w-4 h-4 text-blue-600 bg-white border-gray-300 rounded focus:ring-blue-500 focus:ring-2"
              />
              <label htmlFor="create-another" className="text-gray-700 text-sm">
                Create another
              </label> */}
            </div>
            <div className="flex items-center space-x-2">
              <Button
                variant="ghost"
                onClick={onClose}
                className="text-gray-600 hover:text-gray-900 hover:bg-gray-100"
              >
                Cancel
              </Button>
              <Button
                className="bg-blue-600 hover:bg-blue-700 text-white"
                onClick={handleCreateTicket}
                disabled={false}
              >
                {false ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  "Create"
                )}
              </Button>
            </div>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
