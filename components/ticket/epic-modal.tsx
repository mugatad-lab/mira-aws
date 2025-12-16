"use client";

import React, { useState, useRef, useEffect } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import MentionTextarea from "@/components/comment-section/mention-textarea";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import WebLinks from "./web-links";
import WatcherButton from "@/components/ticket/watcher-button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  X,
  MoreHorizontal,
  ChevronDown,
  Plus,
  Eye,
  Users,
  GitBranch,
  GitCommit,
  Zap,
  Edit,
  Trash2,
  CalendarIcon,
  Settings,
  Lock,
  Search,
  ReceiptText,
  Info,
  Ellipsis,
  SunMedium,
  Pin,
  Share2,
  Bolt,
  Paperclip,
  Globe,
  FileText,
  Lightbulb,
  Video,
  UserIcon,
  ChevronsUp,
  ChevronUp,
  ChevronsDown,
  Equal,
  Copy,
  Move,
  Archive,
  MessageSquare,
  Printer,
  FileSpreadsheet,
  Code,
  AlertTriangle,
  Clock,
  ChevronRight,
} from "lucide-react";

import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { format, formatDistanceToNow } from "date-fns";
import {
  type Epic,
  type Ticket,
  type Comment,
  type Attachment,
  type HistoryItem,
  type WorkLogItem,
  type Label,
  type IssueLink,
  type FormField,
  HistoryAction,
  StatusCategory,
  IssueLinkType,
  type User,
  UserRole,
  TicketType,
  TicketPriority,
} from "@/hooks/types";
import { useAppState } from "@/hooks/use-app-state";
import ArchiveConfirmationDialog from "@/components/ticket/archive-confirmation-dialog";
import TicketHistory from "@/components/ticket/ticket-history";
import { cn } from "@/lib/utils";

import RichTextEditor from "@/components/ui/rich-text-editor";
import TimeTrackingModal from "./time-tracking-modal";

interface EpicModalProps {
  epic: Epic | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: (epic: Epic) => void;
  onClone?: (epic: Epic) => void;
  onDelete?: (epic: Epic) => void;
  tickets: Ticket[];
  users: User[];
}

export default function EpicModal({
  epic,
  isOpen,
  onClose,
  onUpdate,
  onClone,
  onDelete,
  tickets,
  users,
}: EpicModalProps) {
  const [activeTab, setActiveTab] = useState("Comments");
  const [comment, setComment] = useState("");
  const [localStatus, setLocalStatus] = useState<StatusCategory>(
    StatusCategory.Todo
  );

  // Use the new appReducer directly
  const { state, dispatch } = useAppState();
  const { boards } = state.jiraState;

  const showTimeTrackingModal = state.uiState.modals.timeTracking;

  // Get current board columns
  const currentBoard = boards[0]; // or get the current project's board
  const boardColumns = currentBoard?.boardColumns || [];

  // Get the current epic from the store to ensure we have the latest data

  // Get fresh epic data from global state
  const currentEpic = epic
    ? state.jiraState.epics?.find((e) => e.id === epic.id) || epic
    : null;

  // Get comments for this epic from global state
  const comments = currentEpic
    ? state.jiraState.comments.filter(
        (comment) => comment.ticketId === currentEpic.id
      )
    : [];

  const [isAddingComment, setIsAddingComment] = useState(false);
  const [isUpdatingComment, setIsUpdatingComment] = useState(false);
  const [isDeletingComment, setIsDeletingComment] = useState(false);

  // State for more options dropdown
  const [showMoreOptions, setShowMoreOptions] = useState(false);

  // Get history for this epic from global state (only show actions from the past week)
  const history: HistoryItem[] = currentEpic
    ? state.jiraState.history
        .filter((historyItem) => {
          if (historyItem.ticket?.id !== currentEpic.id) return false;

          // Only show history from the past 7 days
          const oneWeekAgo = new Date();
          oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
          const historyDate = new Date(historyItem.createdAt);

          return historyDate >= oneWeekAgo;
        })
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
    : [];

  // Get work logs for this epic from global state
  const workLogs = currentEpic
    ? state.jiraState.workLogs.filter(
        (workLog) => workLog.ticket.id === currentEpic.id
      )
    : [];

  // Use actual users from app state instead of mock data
  const availableUsers = state.jiraState.users;

  // Color mapping for users
  const getUserColor = (name: string) => {
    const colorMap: { [key: string]: string } = {
      "Praveen Seneviratne": "bg-purple-500",
      "Ezedin Fedlu": "bg-orange-500",
      "Humayoun Baig": "bg-blue-500",
      "Sindhu Uppuluri": "bg-green-500",
      "John Doe": "bg-red-500",
      "Sarah Wilson": "bg-indigo-500",
    };
    return colorMap[name] || "bg-gray-500";
  };

  const [editingComment, setEditingComment] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [editingTitle, setEditingTitle] = useState(false);
  const [editingDescription, setEditingDescription] = useState(false);
  const [titleValue, setTitleValue] = useState(epic?.name || "");
  const [descriptionValue, setDescriptionValue] = useState(
    epic?.description || ""
  );

  const [selectedAssignee, setSelectedAssignee] = useState<User | null>(
    epic?.assignee || null
  );

  const [selectedPriority, setSelectedPriority] = useState<string>(
    epic?.priority || "None"
  );
  const [startDate, setStartDate] = useState<Date | undefined>(undefined);
  const [showStartDateCalendar, setShowStartDateCalendar] = useState(false);
  const [labels, setLabels] = useState<string[]>(
    epic?.labels?.map((label) => label.name) || []
  );
  const [labelsValue, setLabelsValue] = useState("");
  const [showLabelsDropdown, setShowLabelsDropdown] = useState(false);
  const [newLabel, setNewLabel] = useState("");
  const [selectedTeam, setSelectedTeam] = useState<string>(
    epic?.team?.name || ""
  );
  const [teamValue, setTeamValue] = useState("");
  const [showTeamDropdown, setShowTeamDropdown] = useState(false);

  const [selectedReporter, setSelectedReporter] = useState<any>(
    epic?.reporter || null
  );
  const [reporterValue, setReporterValue] = useState("");
  const [showReporterDropdown, setShowReporterDropdown] = useState(false);
  const [dueDate, setDueDate] = useState<Date | undefined>(
    currentEpic?.dueDate ? new Date(currentEpic.dueDate) : undefined
  );
  const [showAssigneeDropdown, setShowAssigneeDropdown] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const [assigneeSearchValue, setAssigneeSearchValue] = useState("");

  // State for custom fields
  const [customFieldValues, setCustomFieldValues] = useState<
    Record<string, any>
  >({});
  const [editingCustomField, setEditingCustomField] = useState<string | null>(
    null
  );

  const [showWebLinks, setShowWebLinks] = useState(false);
  const [showWebLinksForm, setShowWebLinksForm] = useState(false);

  // Local state for storing blob URLs for image preview (separate from attachment state)
  const [attachmentPreviews, setAttachmentPreviews] = useState<
    Map<string, string>
  >(new Map());

  const [lastLoggedWork, setLastLoggedWork] = useState<
    | {
        timeSpent: string;
        timeRemaining: string;
        dateStarted?: Date;
        workDescription?: string;
      }
    | undefined
  >(undefined);
  const [editingWorkLog, setEditingWorkLog] = useState<WorkLogItem | null>(
    null
  );

  // Reset web links form state after it's been shown initially
  useEffect(() => {
    if (showWebLinksForm) {
      // Reset the form state after a brief delay to allow the component to render
      const timer = setTimeout(() => {
        setShowWebLinksForm(false);
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [showWebLinksForm]);

  // Cleanup blob URLs when component unmounts to prevent memory leaks
  useEffect(() => {
    return () => {
      // Cleanup all blob URLs when component unmounts
      attachmentPreviews.forEach((blobUrl) => {
        URL.revokeObjectURL(blobUrl);
      });
    };
  }, [attachmentPreviews]);

  // Update local state when currentEpic changes
  useEffect(() => {
    if (currentEpic) {
      setTitleValue(currentEpic.name || "");
      setDueDate(
        currentEpic.dueDate ? new Date(currentEpic.dueDate) : undefined
      );
      setStartDate(
        currentEpic.startDate ? new Date(currentEpic.startDate) : undefined
      );

      // Reset editing states
      setEditingTitle(false);
      setEditingDescription(false);
    }
  }, [currentEpic]);

  // Handle close action
  const handleClose = () => {
    onClose();
  };

  const predefinedLabels = [
    "frontend",
    "backend",
    "bug",
    "enhancement",
    "urgent",
    "low-priority",
    "documentation",
    "testing",
    "mobile",
    "api",
    "ui/ux",
    "performance",
  ];

  // Merge predefined with global labels (unique)
  const globalLabelNames = (state.jiraState.labels || []).map((l) => l.name);
  const allLabelOptions = Array.from(
    new Set([...predefinedLabels, ...globalLabelNames])
  );

  // Use actual teams from global state instead of dummy data
  const availableTeams = state.jiraState.teams.map((team) => ({
    id: team.id,
    name: team.name,
    members: team.members?.length || 0,
  }));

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

  // Handler functions
  const handleAddComment = async () => {
    if (comment.trim() && currentEpic?.id) {
      const currentUser = state.jiraState.users[0];
      try {
        setIsAddingComment(true);

        dispatch({
          type: "CREATE_COMMENT",
          payload: {
            comment: {
              content: comment.trim(),
              author_id: currentUser.id,
            },
            ticket_id: currentEpic.id,
          },
        });

        // Log comment history
        dispatch({
          type: "ADD_HISTORY_ITEM",
          payload: {
            author: currentUser,
            action: HistoryAction.COMMENT,
            field: "comment",
            oldValue: "",
            newValue: "added a comment",
            ticket: currentEpic,
          },
        });

        setComment("");
      } catch (error) {
        console.error("Failed to add comment:", error);
      } finally {
        setIsAddingComment(false);
      }
    }
  };

  const handleEditComment = (commentId: string, content: string) => {
    setEditingComment(commentId);
    setEditContent(content);
  };

  const handleSaveEdit = async (commentId: string) => {
    try {
      setIsUpdatingComment(true);
      const currentUser = state.jiraState.users[0]; // Get current user
      if (currentUser) {
        dispatch({
          type: "EDIT_COMMENT",
          payload: {
            commentId: commentId,
            content: editContent.trim(),
            editedBy: currentUser,
          },
        });

        // Log comment edit history
        if (currentEpic) {
          dispatch({
            type: "ADD_HISTORY_ITEM",
            payload: {
              author: currentUser,
              action: HistoryAction.EDIT_COMMENT,
              field: "comment",
              oldValue: "",
              newValue: "edited a comment",
              ticket: currentEpic,
            },
          });
        }
      }
      setEditingComment(null);
      setEditContent("");
    } catch (error) {
      console.error("Failed to update comment:", error);
    } finally {
      setIsUpdatingComment(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      setIsDeletingComment(true);

      // Get current user for history logging
      const currentUser = state.jiraState.users[0];

      dispatch({
        type: "DELETE_COMMENT",
        payload: commentId,
      });

      // Log comment deletion history
      if (currentEpic) {
        dispatch({
          type: "ADD_HISTORY_ITEM",
          payload: {
            author: currentUser,
            action: HistoryAction.DELETE_COMMENT,
            field: "comment",
            oldValue: "comment",
            newValue: "deleted a comment",
            ticket: currentEpic,
          },
        });
      }
    } catch (error) {
      console.error("Failed to delete comment:", error);
    } finally {
      setIsDeletingComment(false);
    }
  };

  const handleStatusChange = async (
    statusOrEvent: string | React.ChangeEvent<HTMLInputElement>,
    statusParam?: string
  ) => {
    if (!currentEpic) return;

    let status: string;
    let event: React.ChangeEvent<HTMLInputElement> | undefined;

    // Determine if first parameter is event or status
    if (typeof statusOrEvent === "string") {
      status = statusOrEvent;
    } else {
      event = statusOrEvent;
      status = statusParam || "";
    }

    try {
      // Use updateTicket to properly log history changes
      await updateTicket({
        id: currentEpic.id,
        status: status as any,
      });

      // Update local state
      setLocalStatus(status as any);

      // Call the callback - epics don't have status changes like tickets
      // onStatusChange(currentEpic.id, status)

      // Reset the input if event was provided
      if (event?.target && event.target instanceof HTMLInputElement) {
        event.target.value = "";
      }
    } catch (error) {
      console.error("Failed to change status", error);
    }
  };

  const handleDeleteAttachment = async (attachmentId: string) => {
    if (!currentEpic) return;

    // Find the attachment to get its details for history
    const attachmentToDelete = currentEpic.attachments?.find(
      (att) => att.id === attachmentId
    );

    // Use reducer action instead of local state
    dispatch({
      type: "DELETE_ATTACHMENT",
      payload: attachmentId,
    });

    // Add history item for the attachment deletion
    if (attachmentToDelete && state.jiraState.users.length > 0) {
      const currentUser = state.jiraState.users[0];
      dispatch({
        type: "ADD_HISTORY_ITEM",
        payload: {
          author: currentUser,
          action: HistoryAction.REMOVE_FILE,
          field: "attachment",
          oldValue: attachmentToDelete.name,
          newValue: "",
          ticket: currentEpic,
        },
      });
    }
  };

  const handleDownloadAttachment = (attachment: any) => {
    // Create a temporary link element to trigger download
    const link = document.createElement("a");
    link.href = attachment.url;
    link.download = attachment.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePriorityChange = async (priority: string) => {
    if (currentEpic) {
      try {
        await updateTicket({
          id: currentEpic.id,
          priority: priority as any,
        });
        setSelectedPriority(priority);
      } catch (error) {
        console.error("Failed to update priority:", error);
      }
    }
  };

  const handleStartDateChange = async (date: Date | undefined) => {
    setStartDate(date);
    setShowStartDateCalendar(false);

    // Update the ticket with the new start date
    if (currentEpic) {
      const formattedDate = date
        ? new Date(
            Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
          ).toISOString()
        : undefined;

      await updateTicket({
        startDate: formattedDate,
      });
    }
  };

  const handleLabelSelect = async (selectedLabel: string) => {
    if (selectedLabel && !labels.includes(selectedLabel) && currentEpic) {
      try {
        const updatedLabelNames = [...labels, selectedLabel];
        await updateTicket({
          id: currentEpic.id,
          labels: updatedLabelNames.map((name) => ({
            id: `${name}`,
            name,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          })) as unknown as Label[],
        });
        setLabels(updatedLabelNames);
      } catch (error) {
        console.error("Failed to add label:", error);
      }
    }
    setLabelsValue("");
    setShowLabelsDropdown(false);
  };

  const handleRemoveLabel = async (labelToRemove: string) => {
    if (currentEpic) {
      try {
        const updatedLabelNames = labels.filter(
          (label) => label !== labelToRemove
        );
        await updateTicket({
          id: currentEpic.id,
          labels: updatedLabelNames.map((name) => ({
            id: `${name}`,
            name,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          })) as unknown as Label[],
        });
        setLabels(updatedLabelNames);
      } catch (error) {
        console.error("Failed to remove label:", error);
      }
    }
  };

  const labelInputRef = useRef<HTMLInputElement>(null);

  const handleLabelsInputChange = (value: string) => {
    setLabelsValue(value);
    setShowLabelsDropdown(value.length > 0);
  };

  const handleTeamSelect = async (selectedTeamName: string) => {
    setSelectedTeam(selectedTeamName);
    setTeamValue("");
    setShowTeamDropdown(false);

    // Update the ticket with the selected team
    if (currentEpic && selectedTeamName) {
      // Find the team object from available teams
      const selectedTeam = state.jiraState.teams.find(
        (team) => team.name === selectedTeamName
      );
      if (selectedTeam) {
        await updateTicket({
          teams: [selectedTeam],
        });
      }
    }
  };

  const handleTeamInputChange = (value: string) => {
    setTeamValue(value);
    setShowTeamDropdown(value.length > 0);
  };

  const handleRemoveTeam = async () => {
    if (currentEpic) {
      await updateTicket({
        teams: [],
      });
      setSelectedTeam("");
    }
  };

  const handleReporterSelect = async (reporter: any) => {
    // Ensure the reporter object has all required properties
    const selectedReporterData: User = {
      id:
        reporter.id || reporter.name.toLowerCase().replace(/\s+/g, "-") + "-id",
      name: reporter.name,
      email:
        reporter.email ||
        `${reporter.name.toLowerCase().replace(/\s+/g, ".")}@example.com`,
      avatar: reporter.avatar || "",
      initials:
        reporter.initials ||
        reporter.name
          .split(" ")
          .map((n: string) => n[0])
          .join("")
          .toUpperCase(),
      role: UserRole.Member,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Update local state
    setSelectedReporter(selectedReporterData);

    // Update the ticket with the new reporter
    if (currentEpic) {
      updateTicket({
        reporter: selectedReporterData,
      });
    }
  };

  const handleSaveTitle = async () => {
    if (titleValue.trim() && currentEpic?.id) {
      try {
        await updateTicket({
          id: currentEpic.id,
          title: titleValue.trim(),
        });
        setEditingTitle(false);
      } catch (error) {
        console.error("Failed to save title:", error);
      }
    }
  };

  const handleSaveDescription = async () => {
    if (currentEpic?.id && descriptionValue.trim()) {
      try {
        await updateTicket({
          id: currentEpic.id,
          description: descriptionValue.trim(),
        });
        setEditingDescription(false);
      } catch (error) {
        console.error("Failed to save description:", error);
      }
    } else {
      setEditingDescription(false);
    }
  };

  const handleCancelTitleEdit = () => {
    setTitleValue(currentEpic?.name || "");
    setEditingTitle(false);
  };

  const handleCancelDescriptionEdit = () => {
    setDescriptionValue(currentEpic?.description || "");
    setEditingDescription(false);
  };

  const handleDueDateChange = (date: Date | undefined) => {
    setDueDate(date);
    setShowCalendar(false);

    // Update the ticket with the new due date
    if (currentEpic) {
      const formattedDate = date
        ? new Date(
            Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
          ).toISOString()
        : undefined;

      updateTicket({
        dueDate: formattedDate,
      });
    }
  };

  const handleAssigneeSearchChange = (value: string) => {
    setAssigneeSearchValue(value);
  };

  const handleAssigneeChange = (assignee: any) => {
    setSelectedAssignee(assignee);
    setShowAssigneeDropdown(false);
    setAssigneeSearchValue("");

    // Update the ticket with the new assignee
    if (currentEpic) {
      updateTicket({
        assignee: assignee,
      });
    }
  };

  const handleReporterInputChange = (value: string) => {
    setReporterValue(value);
    setShowReporterDropdown(value.length > 0);
  };

  const updateTicket = async (updates: Partial<Ticket>) => {
    if (!currentEpic) return;

    try {
      const updatedTicket = {
        ...currentEpic,
        ...updates,
        updatedAt: new Date().toISOString(),
      };

      // Get current user for history logging
      // Always use John Doe (first user) as the author of history items
      const currentUser = state.jiraState.users[0]; // John Doe

      // Log history for each changed field
      Object.keys(updates).forEach((field) => {
        const oldValue = (currentEpic as any)[field];
        const newValue = (updates as any)[field];

        // Skip logging for fields that shouldn't be tracked or didn't actually change
        if (field === "updatedAt" || field === "id") {
          return;
        }

        // For complex objects, do a more thorough comparison
        const valuesEqual = (oldVal: any, newVal: any): boolean => {
          if (oldVal === newVal) return true;
          if (oldVal == null && newVal == null) return true;

          // Special handling for numeric values (like storyPoints)
          if (field === "storyPoints") {
            const oldNum = oldVal == null ? null : Number(oldVal);
            const newNum = newVal == null ? null : Number(newVal);
            return oldNum === newNum;
          }

          if (typeof oldVal === "object" && typeof newVal === "object") {
            return JSON.stringify(oldVal) === JSON.stringify(newVal);
          }
          return false;
        };

        if (valuesEqual(oldValue, newValue)) {
          return;
        }

        // Format values for history display
        const formatValueForHistory = (
          value: any,
          fieldName: string
        ): string => {
          switch (fieldName) {
            case "assignee":
            case "reporter":
              if (value === null || value === undefined) return "Unassigned";
              return typeof value === "object" && value !== null
                ? value.name || "Unknown"
                : String(value);
            case "labels":
              if (value === null || value === undefined) return "";
              if (Array.isArray(value)) {
                return value
                  .map((label) =>
                    typeof label === "object" ? label.name : label
                  )
                  .join(", ");
              }
              return String(value);
            case "teams":
              if (value === null || value === undefined) return "";
              if (Array.isArray(value)) {
                return value
                  .map((team) => (typeof team === "object" ? team.name : team))
                  .join(", ");
              }
              return String(value);
            case "status":
            case "priority":
            case "type":
              if (value === null || value === undefined) return "";
              return String(value);
            case "storyPoints":
              if (value === null || value === undefined) return "None";
              return String(value);
            case "dueDate":
            case "startDate":
              if (value === null || value === undefined) return "None";
              try {
                // Format the date to a readable format like "Aug 28, 2025"
                return format(new Date(value), "MMM d, yyyy");
              } catch {
                return String(value);
              }
            default:
              if (value === null || value === undefined) return "";
              return String(value);
          }
        };

        const oldValueFormatted = formatValueForHistory(oldValue, field);
        const newValueFormatted = formatValueForHistory(newValue, field);

        // Determine the history action based on the field
        let action = HistoryAction.UPDATE;

        if (field === "status") {
          action = HistoryAction.CHANGE_STATUS;
        } else if (field === "assignee") {
          action = newValue ? HistoryAction.ASSIGN : HistoryAction.UNASSIGN;
        } else if (field === "priority") {
          action = HistoryAction.CHANGE_PRIORITY;
        } else if (field === "type") {
          action = HistoryAction.CHANGE_TYPE;
        } else if (field === "reporter") {
          action = HistoryAction.UPDATE; // Keep as UPDATE for reporter changes
        } else if (field === "storyPoints") {
          action = HistoryAction.UPDATE; // Keep as UPDATE for story points changes
        } else if (field === "teams") {
          // Determine if teams were added or removed
          const oldTeams = Array.isArray(oldValue) ? oldValue : [];
          const newTeams = Array.isArray(newValue) ? newValue : [];

          if (newTeams.length > oldTeams.length) {
            action = HistoryAction.ADD_MEMBER; // Repurpose for team addition
          } else if (newTeams.length < oldTeams.length) {
            action = HistoryAction.REMOVE_MEMBER; // Repurpose for team removal
          } else {
            action = HistoryAction.UPDATE; // Teams changed but count is same
          }
        } else if (field === "dueDate") {
          action = newValue
            ? HistoryAction.SET_DUE_DATE
            : HistoryAction.REMOVE_DUE_DATE;
        } else if (field === "startDate") {
          action = newValue
            ? HistoryAction.SET_START_DATE
            : HistoryAction.REMOVE_START_DATE;
        } else if (field === "isArchived") {
          action = newValue ? HistoryAction.ARCHIVE : HistoryAction.RESTORE;
        }

        // Log the history item
        dispatch({
          type: "ADD_HISTORY_ITEM",
          payload: {
            author: currentUser,
            action: action,
            field: field,
            oldValue: oldValueFormatted,
            newValue: newValueFormatted,
            ticket: currentEpic,
          },
        });
      });

      // Update the ticket
      dispatch({
        type: "UPDATE_EPIC",
        payload: updatedTicket,
      });
    } catch (error) {
      console.error("Failed to update ticket:", error);
    }
  };

  // Custom field helper functions
  const getFormFieldDefinitions = (): FormField[] => {
    const customFieldIds = Object.keys(customFieldValues);
    const allFormFields: FormField[] = [];

    // Search through all forms to find field definitions
    state.jiraState.forms.forEach((form) => {
      form.fields?.forEach((field) => {
        if (customFieldIds.includes(field.id)) {
          allFormFields.push(field);
        }
      });
    });

    return allFormFields;
  };

  const handleCustomFieldUpdate = async (fieldId: string, value: any) => {
    if (!currentEpic) return;

    const updatedCustomFieldValues = {
      ...customFieldValues,
      [fieldId]: value,
    };

    setCustomFieldValues(updatedCustomFieldValues);

    // Update the ticket in global state
    const updatedTicket = {
      ...currentEpic,
      customFieldValues: updatedCustomFieldValues,
      updatedAt: new Date().toISOString(),
    };

    dispatch({
      type: "UPDATE_EPIC",
      payload: updatedTicket,
    });

    // Add history item for custom field update
    const currentUser = state.jiraState.users[0];
    const fieldDefinition = getFormFieldDefinitions().find(
      (f) => f.id === fieldId
    );

    if (currentUser && fieldDefinition) {
      dispatch({
        type: "ADD_HISTORY_ITEM",
        payload: {
          author: currentUser,
          action: HistoryAction.UPDATE,
          field: fieldDefinition.label,
          ticket: currentEpic,
        },
      });
    }
  };

  const renderCustomField = (field: FormField, value: any) => {
    const isEditing = editingCustomField === field.id;

    const handleStartEdit = () => {
      setEditingCustomField(field.id);
    };

    const handleSaveEdit = (newValue: any) => {
      handleCustomFieldUpdate(field.id, newValue);
      setEditingCustomField(null);
    };

    const handleCancelEdit = () => {
      setEditingCustomField(null);
    };

    switch (field.type.toLowerCase()) {
      case "select":
      case "dropdown":
        return (
          <div key={field.id} className="flex items-start py-3 group">
            <div className="flex items-center space-x-2 min-w-[140px]">
              <label className="text-sm font-medium text-text-primary">
                {field.label}
              </label>
              <span className="text-gray-500 opacity-0 group-hover:opacity-100 transition-opacity">
                <Pin className="w-3 h-3 mx-2 rotate-45" />
              </span>
            </div>
            <div className="flex-1 ml-6">
              {isEditing ? (
                <div className="space-y-2">
                  <Select
                    value={value}
                    onValueChange={handleSaveEdit}
                    onOpenChange={(open) => !open && handleCancelEdit()}
                  >
                    <SelectTrigger className="w-48 h-8 text-sm border-gray-300">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {field.options?.map((option: string) => (
                        <SelectItem key={option} value={option}>
                          {option}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : (
                <div
                  className="group cursor-pointer hover:bg-neutral-50 p-2 rounded-sm -m-2"
                  onClick={handleStartEdit}
                >
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-text-primary">
                      {value || "None"}
                    </span>
                    <Edit className="w-3 h-3 opacity-0 group-hover:opacity-50" />
                  </div>
                </div>
              )}
            </div>
          </div>
        );

      case "textarea":
        return (
          <div key={field.id} className="flex items-start py-3 group">
            <div className="flex items-center space-x-2 min-w-[140px]">
              <label className="text-sm font-medium text-text-primary">
                {field.label}
              </label>
              <span className="text-gray-500 opacity-0 group-hover:opacity-100 transition-opacity">
                <Pin className="w-3 h-3 mx-2 rotate-45" />
              </span>
            </div>
            <div className="flex-1 ml-6">
              {isEditing ? (
                <div className="space-y-2">
                  <Textarea
                    value={value}
                    onChange={(e) =>
                      setCustomFieldValues((prev) => ({
                        ...prev,
                        [field.id]: e.target.value,
                      }))
                    }
                    className="w-full min-h-20 border border-gray-300 rounded-md text-sm"
                    autoFocus
                  />
                  <div className="flex space-x-2">
                    <Button
                      size="sm"
                      onClick={() =>
                        handleSaveEdit(customFieldValues[field.id])
                      }
                      className="bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      Save
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={handleCancelEdit}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div
                  className="group cursor-pointer hover:bg-neutral-50 p-2 rounded-sm -m-2"
                  onClick={handleStartEdit}
                >
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-text-primary whitespace-pre-wrap">
                      {value || "None"}
                    </span>
                    <Edit className="w-3 h-3 opacity-0 group-hover:opacity-50" />
                  </div>
                </div>
              )}
            </div>
          </div>
        );

      case "date":
        return (
          <div key={field.id} className="flex items-start py-3 group">
            <div className="flex items-center space-x-2 min-w-[140px]">
              <label className="text-sm font-medium text-text-primary">
                {field.label}
              </label>
              <span className="text-gray-500 opacity-0 group-hover:opacity-100 transition-opacity">
                <Pin className="w-3 h-3 mx-2 rotate-45" />
              </span>
            </div>
            <div className="flex-1 ml-6">
              {isEditing ? (
                <Popover
                  open={true}
                  onOpenChange={(open) => !open && handleCancelEdit()}
                >
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className="w-48 h-8 justify-start text-left font-normal bg-white text-sm"
                    >
                      {value ? format(new Date(value), "PPP") : "Select date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={value ? new Date(value) : undefined}
                      onSelect={(date) => {
                        handleSaveEdit(date?.toISOString());
                      }}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              ) : (
                <div
                  className="group cursor-pointer hover:bg-neutral-50 p-2 rounded-sm -m-2"
                  onClick={handleStartEdit}
                >
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-text-primary">
                      {value ? format(new Date(value), "PPP") : "None"}
                    </span>
                    <Edit className="w-3 h-3 opacity-0 group-hover:opacity-50" />
                  </div>
                </div>
              )}
            </div>
          </div>
        );

      case "checkbox":
        return (
          <div key={field.id} className="flex items-start py-3 group">
            <div className="flex items-center space-x-2 min-w-[140px]">
              <label className="text-sm font-medium text-text-primary">
                {field.label}
              </label>
              <span className="text-gray-500 opacity-0 group-hover:opacity-100 transition-opacity">
                <Pin className="w-3 h-3 mx-2 rotate-45" />
              </span>
            </div>
            <div className="flex-1 ml-6">
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={Boolean(value)}
                  onChange={(e) =>
                    handleCustomFieldUpdate(field.id, e.target.checked)
                  }
                  className="w-4 h-4 text-blue-600 bg-white border-gray-300 rounded focus:ring-blue-500 focus:ring-2"
                />
                <span className="text-sm text-text-primary">
                  {Boolean(value) ? "Yes" : "No"}
                </span>
              </div>
            </div>
          </div>
        );

      case "number":
      case "email":
      case "text":
      default:
        return (
          <div key={field.id} className="flex items-start py-3 group">
            <div className="flex items-center space-x-2 min-w-[140px]">
              <label className="text-sm font-medium text-text-primary">
                {field.label}
              </label>
              <span className="text-gray-500 opacity-0 group-hover:opacity-100 transition-opacity">
                <Pin className="w-3 h-3 mx-2 rotate-45" />
              </span>
            </div>
            <div className="flex-1 ml-6">
              {isEditing ? (
                <div className="space-y-2">
                  <Input
                    type={
                      field.type === "number"
                        ? "number"
                        : field.type === "email"
                        ? "email"
                        : "text"
                    }
                    value={value}
                    onChange={(e) =>
                      setCustomFieldValues((prev) => ({
                        ...prev,
                        [field.id]: e.target.value,
                      }))
                    }
                    className="w-64 h-8 text-sm border border-gray-300 rounded-md"
                    onKeyPress={(e) => {
                      if (e.key === "Enter") {
                        handleSaveEdit(customFieldValues[field.id]);
                      }
                    }}
                    autoFocus
                  />
                  <div className="flex space-x-2">
                    <Button
                      size="sm"
                      onClick={() =>
                        handleSaveEdit(customFieldValues[field.id])
                      }
                      className="bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      Save
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={handleCancelEdit}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div
                  className="group cursor-pointer hover:bg-neutral-50 p-2 rounded-sm -m-2"
                  onClick={handleStartEdit}
                >
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-text-primary">
                      {value || "None"}
                    </span>
                    <Edit className="w-3 h-3 opacity-0 group-hover:opacity-50" />
                  </div>
                </div>
              )}
            </div>
          </div>
        );
    }
  };

  // Handle more options menu item clicks
  const handleMoreOptionClick = (action: string) => {
    switch (action) {
      case "logWork":
        dispatch({
          type: "SET_MODAL_OPEN",
          payload: { modal: "timeTracking", isOpen: true },
        });
        break;
      case "delete":
        if (onDelete && currentEpic) {
          onDelete(currentEpic);
        }
        break;
      case "archive":
        dispatch({
          type: "SET_MODAL_OPEN",
          payload: { modal: "archiveTicket", isOpen: true },
        });
        break;
      case "clone":
        if (currentEpic && onClone) {
          onClone(currentEpic);
        }
        break;
      case "move":
        console.log("Move ticket:", currentEpic?.id);
        // TODO: Implement move functionality
        break;
      default:
        console.log("Action:", action);
      // TODO: Implement other actions
    }
    setShowMoreOptions(false);
  };

  // Handle time tracking save
  const handleTimeTrackingSave = (
    timeSpent: string,
    timeRemaining: string,
    dateStarted?: Date,
    workDescription?: string
  ) => {
    if (!currentEpic) return;

    // Parse time strings to minutes
    const parseTimeToMinutes = (timeStr: string): number => {
      if (!timeStr.trim()) return 0;

      let totalMinutes = 0;
      const regex = /(\d+)([wdhm])/g;
      let match;

      while ((match = regex.exec(timeStr)) !== null) {
        const value = parseInt(match[1]);
        const unit = match[2];

        switch (unit) {
          case "w":
            totalMinutes += value * 7 * 24 * 60; // weeks to minutes
            break;
          case "d":
            totalMinutes += value * 24 * 60; // days to minutes
            break;
          case "h":
            totalMinutes += value * 60; // hours to minutes
            break;
          case "m":
            totalMinutes += value; // minutes
            break;
        }
      }

      return totalMinutes;
    };

    const timeSpentMinutes = parseTimeToMinutes(timeSpent);
    const timeRemainingMinutes = parseTimeToMinutes(timeRemaining);

    const currentUser = state.jiraState.users[0];
    if (!currentUser) return;

    if (editingWorkLog) {
      // Update existing work log
      const updatedWorkLog = {
        ...editingWorkLog,
        timeSpent,
        timeRemaining,
        dateStarted,
        workDescription,
        updatedAt: new Date().toISOString(),
      };

      dispatch({
        type: "UPDATE_WORK_LOG",
        payload: updatedWorkLog,
      });

      // Add a history item for the work log update
      dispatch({
        type: "ADD_HISTORY_ITEM",
        payload: {
          author: currentUser,
          action: HistoryAction.UPDATE,
          field: "work log",
          oldValue: `${editingWorkLog.timeSpent} logged`,
          newValue: `${timeSpent} logged`,
          ticket: currentEpic,
        },
      });

      console.log("Work log updated:", updatedWorkLog);
    } else {
      // Create new work log
      // Update the ticket with new time values
      const updatedEpic = {
        ...currentEpic,
        timeSpent: (currentEpic.timeSpent || 0) + timeSpentMinutes,
        timeEstimate:
          timeRemainingMinutes > 0
            ? timeRemainingMinutes
            : currentEpic.timeEstimate,
        updatedAt: new Date().toISOString(),
      };

      // Dispatch the update
      dispatch({
        type: "UPDATE_EPIC",
        payload: updatedEpic,
      });

      // Add a history item for the time logging
      dispatch({
        type: "ADD_HISTORY_ITEM",
        payload: {
          author: currentUser,
          action: HistoryAction.UPDATE,
          field: "time tracking",
          oldValue: `${currentEpic.timeSpent || 0}m`,
          newValue: `${updatedEpic.timeSpent}m spent, ${timeRemainingMinutes}m remaining`,
          ticket: updatedEpic,
        },
      });

      // Add a work log entry
      dispatch({
        type: "ADD_WORK_LOG",
        payload: {
          author: currentUser,
          timeSpent,
          timeRemaining,
          dateStarted,
          workDescription,
          ticket: updatedEpic,
        },
      });

      console.log("Time tracking saved:", {
        timeSpent: timeSpentMinutes,
        timeRemaining: timeRemainingMinutes,
        totalTimeSpent: updatedEpic.timeSpent,
        dateStarted,
        workDescription,
      });
    }

    // Reset editing state
    setEditingWorkLog(null);
    setLastLoggedWork(undefined);
  };

  // Handle work log edit
  const handleEditWorkLog = (workLog: WorkLogItem) => {
    setEditingWorkLog(workLog);
    setLastLoggedWork({
      timeSpent: workLog.timeSpent,
      timeRemaining: workLog.timeRemaining || "",
      dateStarted: workLog.dateStarted,
      workDescription: workLog.workDescription || "",
    });
    dispatch({
      type: "SET_MODAL_OPEN",
      payload: { modal: "timeTracking", isOpen: true },
    });
  };

  // Handle work log delete
  const handleDeleteWorkLog = (workLogId: string) => {
    if (confirm("Are you sure you want to delete this work log entry?")) {
      dispatch({
        type: "DELETE_WORK_LOG",
        payload: workLogId,
      });
    }
  };

  // Add null check for currentEpic
  if (!currentEpic) {
    return null;
  }

  return (
    <>
      <Dialog open={isOpen} onOpenChange={handleClose}>
        <DialogContent className="max-w-7xl max-h-[80vh] overflow-hidden p-0 border-border-primary rounded-md bg-white flex flex-col">
          <DialogTitle className="sr-only">
            {currentEpic.name} - Epic Details
          </DialogTitle>

          {/* Header with project badges and control icons */}
          <div className="flex items-center justify-between p-4">
            <div className="flex items-center space-x-2">
              <Badge className="bg-purple-100 text-purple-800 px-2 py-1 rounded-sm text-xs">
                {currentEpic.projectId || "Project"}
              </Badge>
              <span className="text-text-secondary">/</span>
              <Badge className="bg-green-100 text-green-800 px-2 py-1 rounded-sm text-xs">
                Epic
              </Badge>
            </div>
          </div>

          <div className="flex flex-1 overflow-hidden min-h-0 h-[calc(90vh-80px)]">
            {/* Main Content */}
            <div className="flex-1 p-6 overflow-y-auto pr-2">
              {/* Title */}
              <div className="mb-6">
                {/* Title */}
                {editingTitle ? (
                  <div className="space-y-2">
                    <Input
                      value={titleValue}
                      onChange={(e) => setTitleValue(e.target.value)}
                      onKeyPress={(e) => e.key === "Enter" && handleSaveTitle()}
                      className="text-2xl font-semibold bg-white border-border-primary text-text-primary rounded-sm"
                      autoFocus
                    />
                    <div className="flex space-x-2">
                      <Button
                        size="sm"
                        onClick={handleSaveTitle}
                        className="bg-primary-400 hover:bg-primary-500 text-white rounded-sm"
                      >
                        Save
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={handleCancelTitleEdit}
                        className="text-text-secondary rounded-sm hover:text-primary-400"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="group">
                      <h1
                        className="text-2xl font-semibold text-text-primary cursor-pointer hover:bg-neutral-50 p-2 rounded-sm -m-2"
                        onClick={() => {
                          setEditingTitle(true);
                          setTitleValue(currentEpic.name);
                        }}
                      >
                        {titleValue}
                        <Edit className="w-4 h-4 ml-2 inline opacity-0 group-hover:opacity-50" />
                      </h1>
                    </div>
                  </div>
                )}
              </div>

              {/* Description */}
              <div className="mb-6">
                <h3 className="text-xl font-bold text-text-primary mb-2">
                  Description
                </h3>
                {editingDescription ? (
                  <div className="space-y-2">
                    <Textarea
                      value={descriptionValue}
                      onChange={(e) => setDescriptionValue(e.target.value)}
                      className="bg-white border-border-primary text-text-primary rounded-sm min-h-[100px]"
                      placeholder="Add a description..."
                      autoFocus
                    />
                    <div className="flex space-x-2">
                      <Button
                        size="sm"
                        onClick={handleSaveDescription}
                        className="bg-primary-400 hover:bg-primary-500 text-white rounded-sm"
                      >
                        Save
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={handleCancelDescriptionEdit}
                        className="text-text-secondary rounded-sm hover:text-primary-400"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div
                    className="group cursor-pointer hover:bg-neutral-50 p-2 rounded-sm -m-2"
                    onClick={() => {
                      setEditingDescription(true);
                      setDescriptionValue(currentEpic.description || "");
                    }}
                  >
                    <p className="text-text-secondary">
                      {descriptionValue || "Add description..."}
                      <Edit className="w-3 h-3 ml-2 inline opacity-0 group-hover:opacity-50" />
                    </p>
                  </div>
                )}
              </div>

              {/* Attachments - Only show when there are attachments */}
              {(() => {
                const ticketAttachments = currentEpic.attachments || [];
                return (
                  ticketAttachments.length > 0 && (
                    <div className="mb-6">
                      <h3 className="text-xl font-bold text-text-primary mb-2">
                        Attachments ({ticketAttachments.length})
                      </h3>
                      <div className="flex flex-wrap gap-3">
                        {ticketAttachments.map((attachment) => (
                          <div key={attachment.id} className="group relative">
                            {/* Attachment Preview Box */}
                            <div className="w-32 h-20 bg-gray-100 border border-gray-200 rounded-md relative overflow-hidden">
                              {attachment.type.startsWith("image/") ? (
                                <img
                                  src={
                                    attachmentPreviews.get(attachment.url) ||
                                    attachment.url
                                  }
                                  alt={attachment.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center">
                                  <FileText className="w-8 h-8 text-gray-400" />
                                </div>
                              )}

                              {/* Hover Icons - Download and Delete - Top Right */}
                              <div className="absolute top-1 right-1 flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-6 w-6 p-0 bg-white hover:bg-gray-50 rounded-sm shadow-sm"
                                  title="Download"
                                  onClick={() =>
                                    handleDownloadAttachment(attachment)
                                  }
                                >
                                  <svg
                                    className="w-3 h-3 text-gray-600"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                                    />
                                  </svg>
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-6 w-6 p-0 bg-white hover:bg-red-50 rounded-sm shadow-sm"
                                  title="Delete attachment"
                                  onClick={() =>
                                    handleDeleteAttachment(attachment.id)
                                  }
                                >
                                  <Trash2 className="w-3 h-3 text-gray-600 hover:text-red-600" />
                                </Button>
                              </div>
                            </div>

                            {/* File Info */}
                            <div className="mt-2">
                              <p
                                className="text-text-primary text-sm font-medium truncate max-w-32"
                                title={attachment.name}
                              >
                                {attachment.name}
                              </p>
                              <p className="text-text-secondary text-xs">
                                {new Date(
                                  attachment.createdAt
                                ).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                );
              })()}

              {/* Web Links */}
              {(showWebLinks ||
                (currentEpic.webLinks && currentEpic.webLinks.length > 0)) && (
                <div className="mb-6">
                  <WebLinks
                    ticketId={currentEpic.id}
                    showFormInitially={showWebLinksForm}
                  />
                </div>
              )}

              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-bold text-text-primary">
                  Activity
                </h3>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-text-secondary hover:text-primary-400 rounded-sm p-1"
                >
                  <ChevronDown className="w-4 h-4" />
                </Button>
              </div>

              {/* Tabs */}
              <div className="border border-border-primary rounded-md mb-4 w-fit">
                <nav className="flex space-x-1 px-1 py-1">
                  {["Comments", "Log Work", "History"].map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setActiveTab(tab)}
                      className={`w-18 px-3 py-1 text-sm font-medium text-center transition-colors
          ${
            activeTab === tab
              ? "text-blue-600 border border-blue-600 bg-blue-50"
              : "text-gray-700 hover:text-gray-900 border border-transparent"
          }
          rounded-md`}
                    >
                      {tab}
                    </button>
                  ))}
                </nav>
              </div>

              {/* Tab Content */}

              {activeTab === "Comments" && (
                <div className="space-y-4">
                  {/* Add Comment */}
                  <div className="space-y-4">
                    <div className="flex items-start space-x-3">
                      <div className="flex-1 space-y-2">
                        <MentionTextarea
                          value={comment}
                          onChange={setComment}
                          placeholder="Add a comment..."
                          className="min-h-[80px] resize-none"
                        />
                        <div className="flex justify-end space-x-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setComment("")}
                          >
                            Cancel
                          </Button>
                          <Button
                            size="sm"
                            onClick={handleAddComment}
                            disabled={!comment.trim() || isAddingComment}
                          >
                            {isAddingComment ? "Adding..." : "Comment"}
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Comments List */}
                  {isAddingComment || isUpdatingComment || isDeletingComment ? (
                    <div className="text-text-secondary text-sm">
                      <p>Loading comments...</p>
                    </div>
                  ) : comments.length > 0 ? (
                    <div className="space-y-4">
                      {comments.map((commentItem: any) => (
                        <div
                          key={commentItem.id}
                          className="flex items-start space-x-3"
                        >
                          <Avatar className="w-8 h-8">
                            <AvatarImage
                              src={commentItem.author.avatar || undefined}
                            />
                            <AvatarFallback className="bg-neutral-200 text-neutral-700 text-xs">
                              {commentItem.author.initials}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 space-y-2">
                            {editingComment === commentItem.id ? (
                              <div className="space-y-2">
                                <MentionTextarea
                                  value={editContent}
                                  onChange={setEditContent}
                                  placeholder="Edit your comment..."
                                  className="min-h-[80px] resize-none"
                                />
                                <div className="flex justify-end space-x-2">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => {
                                      setEditingComment(null);
                                      setEditContent("");
                                    }}
                                  >
                                    Cancel
                                  </Button>
                                  <Button
                                    size="sm"
                                    onClick={() =>
                                      handleSaveEdit(commentItem.id)
                                    }
                                    disabled={
                                      !editContent.trim() || isUpdatingComment
                                    }
                                  >
                                    {isUpdatingComment ? "Saving..." : "Save"}
                                  </Button>
                                </div>
                              </div>
                            ) : (
                              <div className="group">
                                <div className="bg-neutral-50 rounded-lg p-3">
                                  <p className="text-text-primary text-sm">
                                    {commentItem.content}
                                  </p>
                                </div>
                                <div className="flex items-center justify-between mt-2">
                                  <div className="flex items-center space-x-2">
                                    <span className="text-text-secondary text-xs font-medium">
                                      {commentItem.author.name}
                                    </span>
                                    <span className="text-text-secondary text-xs">
                                      {format(
                                        new Date(commentItem.createdAt),
                                        "MMM d, yyyy h:mm a"
                                      )}
                                    </span>
                                  </div>
                                  <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() =>
                                        handleEditComment(
                                          commentItem.id,
                                          commentItem.content
                                        )
                                      }
                                      className="h-6 w-6 p-0"
                                    >
                                      <Edit className="w-3 h-3" />
                                    </Button>
                                    <DropdownMenu>
                                      <DropdownMenuTrigger asChild>
                                        <Button
                                          id="delete-comment-button"
                                          variant="ghost"
                                          size="sm"
                                          className="h-6 w-6 p-0"
                                        >
                                          <MoreHorizontal className="w-3 h-3" />
                                        </Button>
                                      </DropdownMenuTrigger>
                                      <DropdownMenuContent align="end">
                                        <DropdownMenuItem
                                          onClick={() =>
                                            handleDeleteComment(commentItem.id)
                                          }
                                          disabled={isDeletingComment}
                                          className="text-red-600 focus:text-red-600"
                                        >
                                          <Trash2 className="w-4 h-4 mr-2" />
                                          Delete
                                        </DropdownMenuItem>
                                      </DropdownMenuContent>
                                    </DropdownMenu>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-text-secondary text-sm">
                      <p>No comments yet</p>
                    </div>
                  )}
                </div>
              )}

              {activeTab === "Log Work" && (
                <div className="space-y-4">
                  {/* Log Work Section - Only show if no work logs exist */}
                  {workLogs.length === 0 && (
                    <div className="mb-6 p-4 bg-neutral-50 rounded-lg border border-neutral-200">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="text-sm font-medium text-text-primary">
                          LOG WORK
                        </h4>
                        <Button
                          size="sm"
                          className="bg-blue-600 hover:bg-blue-700 text-white rounded-md px-4 py-2"
                          onClick={() => handleMoreOptionClick("logWork")}
                        >
                          <Clock className="w-4 h-4 mr-2" />
                          Log work
                        </Button>
                      </div>
                      <div className="p-3 bg-neutral-100 rounded-md border border-neutral-200">
                        <p className="text-sm text-text-secondary mb-2">
                          Track time spent on this work item.
                        </p>
                        <div className="flex items-center space-x-2 text-xs text-text-tertiary">
                          <Clock className="w-3 h-3" />
                          <span>Record time spent and update estimates</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Work Log Entries */}
                  {workLogs.length > 0 ? (
                    <div className="space-y-3">
                      {workLogs.map((workLog) => (
                        <div
                          key={workLog.id}
                          className="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg"
                        >
                          <Avatar className="w-8 h-8">
                            <AvatarImage
                              src={workLog.author.avatar || undefined}
                            />
                            <AvatarFallback className="text-xs bg-blue-500 text-white">
                              {workLog.author.initials}
                            </AvatarFallback>
                          </Avatar>

                          <div className="flex-1 min-w-0">
                            <div className="text-sm text-gray-700">
                              <span className="font-medium">
                                {workLog.author.name}
                              </span>
                              <span> logged {workLog.timeSpent}</span>
                            </div>

                            <div className="text-xs text-gray-500 mt-1">
                              {formatDistanceToNow(
                                new Date(workLog.createdAt),
                                { addSuffix: true }
                              )}
                            </div>

                            <div className="flex items-center space-x-2 mt-2">
                              <button
                                onClick={() => handleEditWorkLog(workLog)}
                                className="text-xs text-blue-600 hover:text-blue-800"
                              >
                                Edit
                              </button>
                              <span className="text-gray-400">•</span>
                              <button
                                onClick={() => handleDeleteWorkLog(workLog.id)}
                                className="text-xs text-red-600 hover:text-red-800"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-text-secondary text-sm">
                      <p>No work has been logged on this issue yet.</p>
                    </div>
                  )}
                </div>
              )}

              {activeTab === "History" && (
                <div className="py-2">
                  <TicketHistory history={history} />
                </div>
              )}
            </div>

            {/* Sidebar */}
            <div className="w-[500px] border-l border-border-primary p-8 pl-4 pb-16 overflow-y-auto h-[calc(90vh-80px)]">
              {/* Top bar with status dropdown and title */}
              <div className="flex items-center space-x-4">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      className={`rounded-sm px-2 py-1 transition-colors ${getStatusColor(
                        localStatus
                      )} hover:bg-blue-100`}
                    >
                      <span>{getStatusText(localStatus)}</span>
                      <ChevronDown className="w-3 h-3 ml-1" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    className="bg-white border border-gray-200 shadow-lg rounded-lg p-1 w-64"
                    sideOffset={8}
                    align="start"
                  >
                    {/* Dynamic status options from board columns */}
                    {boardColumns.map((column) => (
                      <DropdownMenuItem
                        key={column.id}
                        onClick={() => handleStatusChange(column.type)}
                        className="text-text-primary hover:bg-gray-100 rounded-sm p-2 relative group"
                      >
                        <div className="absolute left-0 top-0 bottom-0 w-1 bg-blue-500 opacity-0 group-hover:opacity-100 transition-opacity rounded-l-sm"></div>
                        <div
                          className={`w-full px-2 py-1 rounded-sm text-sm font-medium ${getStatusColor(
                            column.type
                          )}`}
                        >
                          {column.name.toUpperCase()}
                        </div>
                      </DropdownMenuItem>
                    ))}

                    <DropdownMenuSeparator className="my-1 bg-gray-300" />
                    <DropdownMenuItem className="text-text-primary font-medium hover:bg-gray-100 rounded-sm p-2">
                      Create status
                    </DropdownMenuItem>
                    <DropdownMenuItem className="text-text-primary font-medium hover:bg-gray-100 rounded-sm p-2">
                      Edit status
                    </DropdownMenuItem>
                    <DropdownMenuItem className="text-text-primary font-medium hover:bg-gray-100 rounded-sm p-2">
                      View workflow
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              {/* Details section */}
              <div className="border border-gray-300 rounded-sm mr-1 border-border-primary flex-shrink-0 mt-6">
                <div className="flex items-center justify-between p-4 pb-2 border-b border-gray-200">
                  <h3 className="text-lg font-bold text-text-primary">
                    Details
                  </h3>
                </div>
                {/* Content area */}
                <div className="p-4">
                  {/* Assignee */}
                  <div className="flex items-start py-3 group">
                    <div className="flex items-center space-x-2 min-w-[140px]">
                      <label className="text-sm font-medium text-text-primary">
                        Assignee
                      </label>
                      <span className="text-gray-500 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Pin className="w-3 h-3 mx-2 rotate-45" />{" "}
                      </span>
                    </div>
                    <div className="flex-1 ml-6">
                      <DropdownMenu
                        open={showAssigneeDropdown}
                        onOpenChange={setShowAssigneeDropdown}
                      >
                        <DropdownMenuTrigger asChild>
                          <div className="group cursor-pointer hover:bg-neutral-50 p-2 rounded-sm -m-2 hover:border hover:border-blue-500 focus-within:border focus-within:border-blue-500 transition-colors">
                            <div className="flex items-center space-x-2">
                              {selectedAssignee ? (
                                <>
                                  <Avatar className="w-6 h-6">
                                    <AvatarImage
                                      src={
                                        selectedAssignee?.avatar || undefined
                                      }
                                    />
                                    <AvatarFallback
                                      className={`${getUserColor(
                                        selectedAssignee?.name || ""
                                      )} text-white text-xs font-medium`}
                                    >
                                      {selectedAssignee?.initials}
                                    </AvatarFallback>
                                  </Avatar>
                                  <span className="text-text-primary text-sm">
                                    {selectedAssignee?.name}
                                  </span>
                                </>
                              ) : (
                                <span className="text-text-secondary text-sm">
                                  Unassigned
                                </span>
                              )}
                              <ChevronDown className="w-3 h-3 opacity-0 group-hover:opacity-50" />
                            </div>
                          </div>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent className="bg-white border border-gray-200 shadow-lg min-w-[200px] max-h-64 overflow-y-auto">
                          <div className="p-2">
                            <Input
                              value={assigneeSearchValue}
                              onChange={(e) =>
                                handleAssigneeSearchChange(e.target.value)
                              }
                              placeholder="Search assignee"
                              className="bg-transparent border-none text-text-primary rounded-sm w-full focus:ring-0 focus:outline-none"
                              autoFocus
                            />
                          </div>
                          <DropdownMenuSeparator className="my-1 bg-gray-300" />
                          {availableUsers
                            .filter((user: any) =>
                              user.name
                                .toLowerCase()
                                .includes(assigneeSearchValue.toLowerCase())
                            )
                            .map((user: any) => (
                              <DropdownMenuItem
                                key={user.name}
                                className="text-text-primary hover:bg-neutral-50"
                                onClick={() => handleAssigneeChange(user)}
                              >
                                <div className="flex items-center space-x-2">
                                  <Avatar className="w-6 h-6">
                                    <AvatarImage
                                      src={user.avatar || undefined}
                                    />
                                    <AvatarFallback
                                      className={`${getUserColor(
                                        user.name
                                      )} text-white text-xs font-medium`}
                                    >
                                      {user.initials}
                                    </AvatarFallback>
                                  </Avatar>
                                  <div className="flex flex-col">
                                    <span>{user.name}</span>
                                    {user.name && (
                                      <span className="text-xs text-text-secondary">
                                        {user.name}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </DropdownMenuItem>
                            ))}
                          <DropdownMenuSeparator className="my-1 bg-gray-300" />
                          <DropdownMenuItem
                            className="text-text-primary hover:bg-neutral-50"
                            onClick={() => handleAssigneeChange(null)}
                          >
                            <div className="flex items-center space-x-2">
                              <span className="w-6 h-6 bg-neutral-200 rounded-full flex items-center justify-center">
                                <span className="text-neutral-600 text-xs">
                                  👤
                                </span>
                              </span>
                              <span>Unassigned</span>
                            </div>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="text-text-primary hover:bg-neutral-50"
                            onClick={() =>
                              handleAssigneeChange({
                                name: "Automatic",
                                initials: "A",
                                avatar: undefined,
                              })
                            }
                          >
                            <div className="flex items-center space-x-2">
                              <span className="w-6 h-6 bg-neutral-200 rounded-full flex items-center justify-center">
                                <span className="text-neutral-600 text-xs">
                                  👤
                                </span>
                              </span>
                              <span>Automatic</span>
                            </div>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>

                  {/* Priority */}
                  <div className="flex items-start py-3 group">
                    <div className="flex items-center space-x-2 min-w-[140px]">
                      <label className="text-sm font-medium text-text-primary">
                        Priority
                      </label>
                      <span className="text-gray-500 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Pin className="w-3 h-3 mx-2 rotate-45" />{" "}
                      </span>
                    </div>
                    <div className="flex-1 ml-6">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <div className="group cursor-pointer hover:bg-neutral-50 p-2 rounded-sm -m-2 hover:border hover:border-blue-500 focus-within:border focus-within:border-blue-500 transition-colors">
                            <div className="flex items-center space-x-2">
                              {selectedPriority !== "None" ? (
                                <>
                                  <span
                                    className={
                                      selectedPriority === "Highest"
                                        ? "text-red-500"
                                        : selectedPriority === "High"
                                        ? "text-red-500"
                                        : selectedPriority === "Medium"
                                        ? "text-orange-500"
                                        : selectedPriority === "Low"
                                        ? "text-blue-500"
                                        : selectedPriority === "Lowest"
                                        ? "text-blue-500"
                                        : ""
                                    }
                                  >
                                    {selectedPriority === "Highest" ? (
                                      <ChevronsUp className="w-3 h-3 text-red-600" />
                                    ) : selectedPriority === "High" ? (
                                      <ChevronUp className="w-3 h-3 text-red-600" />
                                    ) : selectedPriority === "Medium" ? (
                                      <Equal className="w-3 h-3 text-orange-500" />
                                    ) : selectedPriority === "Low" ? (
                                      <ChevronDown className="w-3 h-3 text-blue-600" />
                                    ) : selectedPriority === "Lowest" ? (
                                      <ChevronsDown className="w-3 h-3 text-blue-600" />
                                    ) : (
                                      ""
                                    )}
                                  </span>
                                  <span className="text-text-primary text-sm">
                                    {selectedPriority}
                                  </span>
                                </>
                              ) : (
                                <span className="text-text-primary text-sm">
                                  None
                                </span>
                              )}
                              <ChevronDown className="w-3 h-3 opacity-0 group-hover:opacity-50" />
                            </div>
                          </div>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent className="bg-white border border-gray-200 shadow-lg min-w-[200px]">
                          <DropdownMenuItem
                            className="text-text-primary hover:bg-neutral-50"
                            onClick={() => handlePriorityChange("Highest")}
                          >
                            <div className="flex items-center space-x-2">
                              <ChevronsUp className="w-3 h-3 text-red-600" />
                              <span>Highest</span>
                            </div>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="text-text-primary hover:bg-neutral-50"
                            onClick={() => handlePriorityChange("High")}
                          >
                            <div className="flex items-center space-x-2">
                              <ChevronUp className="w-3 h-3 text-red-600" />
                              <span>High</span>
                            </div>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="text-text-primary hover:bg-neutral-50"
                            onClick={() => handlePriorityChange("Medium")}
                          >
                            <div className="flex items-center space-x-2">
                              <Equal className="w-3 h-3 text-orange-600" />
                              <span>Medium</span>
                            </div>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="text-text-primary hover:bg-neutral-50"
                            onClick={() => handlePriorityChange("Low")}
                          >
                            <div className="flex items-center space-x-2">
                              <ChevronDown className="w-3 h-3 text-blue-600" />
                              <span>Low</span>
                            </div>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="text-text-primary hover:bg-neutral-50"
                            onClick={() => handlePriorityChange("Lowest")}
                          >
                            <div className="flex items-center space-x-2">
                              <ChevronsDown className="w-3 h-3 text-blue-600" />
                              <span>Lowest</span>
                            </div>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>

                  {/* Due date */}
                  <div className="flex items-start py-3 group">
                    <div className="flex items-center space-x-2 min-w-[140px]">
                      <label className="text-sm font-medium text-text-primary">
                        Due date
                      </label>
                      <span className="text-gray-500 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Pin className="w-3 h-3 mx-2 rotate-45" />{" "}
                      </span>
                    </div>
                    <div className="flex-1 ml-6">
                      <Popover
                        open={showCalendar}
                        onOpenChange={setShowCalendar}
                      >
                        <PopoverTrigger asChild>
                          <div className="group cursor-pointer hover:bg-neutral-50 p-2 rounded-sm -m-2">
                            <div className="flex items-center space-x-2">
                              <CalendarIcon className="w-4 h-4 text-text-secondary" />
                              <span className="text-text-primary text-sm">
                                {dueDate
                                  ? format(dueDate!, "MMM dd, yyyy")
                                  : "None"}
                              </span>
                              <Edit className="w-3 h-3 opacity-0 group-hover:opacity-50" />
                            </div>
                          </div>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0 bg-white border-border-primary">
                          <Calendar
                            mode="single"
                            selected={dueDate}
                            onSelect={handleDueDateChange}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                    </div>
                  </div>

                  {/* Labels */}
                  <div className="flex items-start py-3 group">
                    <div className="flex items-center space-x-2 min-w-[140px]">
                      <label className="text-sm font-medium text-text-primary">
                        Labels
                      </label>
                      <span className="text-gray-500 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Zap className="w-3 h-3 mx-2" />
                      </span>
                    </div>
                    <div className="flex-1 ml-6">
                      {showLabelsDropdown ? (
                        <div className="relative">
                          <div className="flex flex-wrap items-center gap-1 min-h-[32px] p-1 border border-border-primary rounded-sm bg-white">
                            <Input
                              ref={labelInputRef}
                              value={labelsValue}
                              onChange={(e) =>
                                handleLabelsInputChange(e.target.value)
                              }
                              placeholder="Select label"
                              className="flex-1 border-none shadow-none focus-visible:ring-0 p-0 min-w-[100px] text-sm"
                              onKeyPress={(e) =>
                                e.key === "Enter" &&
                                labelsValue.trim() &&
                                handleLabelSelect(labelsValue.trim())
                              }
                              onFocus={() => setShowLabelsDropdown(true)}
                              onBlur={() =>
                                setTimeout(
                                  () => setShowLabelsDropdown(false),
                                  200
                                )
                              }
                              autoFocus
                            />
                            <ChevronDown className="w-3 h-3 text-gray-400 ml-1" />
                          </div>

                          <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 shadow-lg rounded-sm z-10 max-h-48 overflow-y-auto">
                            {allLabelOptions
                              .filter((label) =>
                                label
                                  .toLowerCase()
                                  .includes(labelsValue.toLowerCase())
                              )
                              .map((label) => (
                                <div
                                  key={label}
                                  className="px-3 py-2 text-sm text-text-primary hover:bg-neutral-50 cursor-pointer"
                                  onMouseDown={(e) => e.preventDefault()}
                                  onClick={() => handleLabelSelect(label)}
                                >
                                  {label}
                                </div>
                              ))}
                            {allLabelOptions.filter((label) =>
                              label
                                .toLowerCase()
                                .includes(labelsValue.toLowerCase())
                            ).length === 0 &&
                              labelsValue.trim() && (
                                <div
                                  className="px-3 py-2 text-sm text-text-primary hover:bg-neutral-50 cursor-pointer"
                                  onMouseDown={(e) => e.preventDefault()}
                                  onClick={() =>
                                    handleLabelSelect(labelsValue.trim())
                                  }
                                >
                                  {labelsValue.trim()} (New label)
                                </div>
                              )}
                            {allLabelOptions.filter((label) =>
                              label
                                .toLowerCase()
                                .includes(labelsValue.toLowerCase())
                            ).length === 0 &&
                              !labelsValue.trim() && (
                                <div className="px-3 py-2 text-sm text-text-secondary">
                                  No matches found.
                                </div>
                              )}
                          </div>
                        </div>
                      ) : (
                        <div
                          className="group cursor-pointer hover:bg-neutral-50 p-2 rounded-sm -m-2"
                          onClick={() => setShowLabelsDropdown(true)}
                        >
                          <div className="flex items-center space-x-2">
                            {labels.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {labels.map((label, index) => (
                                  <Badge
                                    key={index}
                                    variant="secondary"
                                    className="bg-neutral-200 text-neutral-700 rounded-sm text-xs group/label relative"
                                  >
                                    {label}
                                    <X
                                      className="w-3 h-3 ml-1 opacity-0 group-hover/label:opacity-100 cursor-pointer hover:text-red-500 transition-opacity"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleRemoveLabel(label);
                                      }}
                                    />
                                  </Badge>
                                ))}
                              </div>
                            ) : (
                              <span className="text-text-primary text-sm">
                                None
                              </span>
                            )}
                            <Edit className="w-3 h-3 opacity-0 group-hover:opacity-50" />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Team */}
                  <div className="flex items-start py-3 group">
                    <div className="flex items-center space-x-2 min-w-[140px]">
                      <label className="text-sm font-medium text-text-primary">
                        Team
                      </label>
                      <span className="text-gray-500 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Zap className="w-3 h-3 mx-2" />
                      </span>
                    </div>
                    <div className="flex-1 ml-6">
                      {showTeamDropdown ? (
                        <div className="relative">
                          <div className="flex items-center gap-1 min-h-[32px] p-1 border border-border-primary rounded-sm bg-white">
                            <Users className="w-4 h-4 text-gray-400 ml-1" />
                            <Input
                              value={teamValue}
                              onChange={(e) =>
                                handleTeamInputChange(e.target.value)
                              }
                              placeholder="Choose a team"
                              className="flex-1 border-none shadow-none focus-visible:ring-0 p-0 min-w-[100px] text-sm"
                              onKeyPress={(e) =>
                                e.key === "Enter" &&
                                teamValue.trim() &&
                                handleTeamSelect(teamValue.trim())
                              }
                              onFocus={() => setShowTeamDropdown(true)}
                              onBlur={() =>
                                setTimeout(
                                  () => setShowTeamDropdown(false),
                                  200
                                )
                              }
                              autoFocus
                            />
                            <ChevronDown className="w-3 h-3 text-gray-400 ml-1" />
                          </div>

                          <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 shadow-lg rounded-sm z-10 max-h-48 overflow-y-auto">
                            {availableTeams
                              .filter((team) =>
                                team.name
                                  .toLowerCase()
                                  .includes(teamValue.toLowerCase())
                              )
                              .map((team) => (
                                <div
                                  key={team.id}
                                  className="px-3 py-2 text-sm text-text-primary hover:bg-neutral-50 cursor-pointer flex items-center space-x-2"
                                  onClick={() => handleTeamSelect(team.name)}
                                >
                                  <Users className="w-4 h-4 text-red-500" />
                                  <span>{team.name}</span>
                                  <span className="text-text-secondary">
                                    • {team.members} member
                                    {team.members !== 1 ? "s" : ""}
                                  </span>
                                </div>
                              ))}
                            {availableTeams.filter((team) =>
                              team.name
                                .toLowerCase()
                                .includes(teamValue.toLowerCase())
                            ).length === 0 &&
                              teamValue.trim() && (
                                <div
                                  className="px-3 py-2 text-sm text-text-primary hover:bg-neutral-50 cursor-pointer flex items-center space-x-2"
                                  onClick={() =>
                                    handleTeamSelect(teamValue.trim())
                                  }
                                >
                                  <Users className="w-4 h-4 text-blue-500" />
                                  <span>Create a team</span>
                                </div>
                              )}
                            {availableTeams.filter((team) =>
                              team.name
                                .toLowerCase()
                                .includes(teamValue.toLowerCase())
                            ).length === 0 &&
                              !teamValue.trim() && (
                                <div className="px-3 py-2 text-sm text-text-secondary">
                                  No matches found.
                                </div>
                              )}
                          </div>
                        </div>
                      ) : (
                        <div
                          className="group cursor-pointer hover:bg-neutral-50 p-2 rounded-sm -m-2"
                          onClick={() => setShowTeamDropdown(true)}
                        >
                          <div className="flex items-center space-x-2">
                            {selectedTeam ? (
                              <div className="flex items-center space-x-2">
                                <Users className="w-4 h-4 text-red-500" />
                                <span className="text-text-primary text-sm">
                                  {selectedTeam}
                                </span>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleRemoveTeam();
                                  }}
                                  className="ml-2 text-gray-400 hover:text-gray-600"
                                  title="Remove team"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            ) : (
                              <span className="text-text-primary text-sm">
                                None
                              </span>
                            )}
                            <Edit className="w-3 h-3 opacity-0 group-hover:opacity-50" />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Start date */}
                  <div className="flex items-start py-3 group">
                    <div className="flex items-center space-x-2 min-w-[140px]">
                      <label className="text-sm font-medium text-text-primary">
                        Start date
                      </label>
                      <span className="text-gray-500 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Pin className="w-3 h-3 mx-2 rotate-45" />{" "}
                      </span>
                    </div>
                    <div className="flex-1 ml-6">
                      <Popover
                        open={showStartDateCalendar}
                        onOpenChange={setShowStartDateCalendar}
                      >
                        <PopoverTrigger asChild>
                          <div className="group cursor-pointer hover:bg-neutral-50 p-2 rounded-sm -m-2">
                            <div className="flex items-center space-x-2">
                              <CalendarIcon className="w-4 h-4 text-text-secondary" />
                              <span className="text-text-primary text-sm">
                                {startDate
                                  ? format(startDate!, "MMM dd, yyyy")
                                  : "None"}
                              </span>
                              <Edit className="w-3 h-3 opacity-0 group-hover:opacity-50" />
                            </div>
                          </div>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0 bg-white border-border-primary">
                          <Calendar
                            mode="single"
                            selected={startDate}
                            onSelect={handleStartDateChange}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                    </div>
                  </div>

                  {/* Custom Fields */}
                  {getFormFieldDefinitions().map((fieldDef) => {
                    const fieldValue = customFieldValues[fieldDef.id];
                    // Only render if the field has a value (not empty)
                    if (
                      fieldValue === undefined ||
                      fieldValue === null ||
                      fieldValue === ""
                    ) {
                      return null;
                    }
                    return renderCustomField(fieldDef, fieldValue);
                  })}

                  {/* Reporter */}
                  <div className="flex items-start py-3 group">
                    <div className="flex items-center space-x-2 min-w-[140px]">
                      <label className="text-sm font-medium text-text-primary">
                        Reporter
                      </label>
                      <span className="text-gray-500 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Pin className="w-3 h-3 mx-2 rotate-45" />{" "}
                      </span>
                    </div>
                    <div className="flex-1 ml-6">
                      {showReporterDropdown ? (
                        <div className="relative">
                          <div className="flex items-center gap-1 min-h-[32px] p-1 border border-border-primary rounded-sm bg-white">
                            <Input
                              value={reporterValue}
                              onChange={(e) =>
                                handleReporterInputChange(e.target.value)
                              }
                              placeholder="Search users..."
                              className="flex-1 border-none shadow-none focus-visible:ring-0 p-0 min-w-[100px] text-sm"
                              onKeyPress={(e) =>
                                e.key === "Enter" &&
                                reporterValue.trim() &&
                                handleReporterSelect({
                                  name: reporterValue.trim(),
                                  initials: reporterValue
                                    .trim()
                                    .split(" ")
                                    .map((n) => n[0])
                                    .join("")
                                    .toUpperCase(),
                                  email: "",
                                  avatar: "",
                                })
                              }
                              onFocus={() => setShowReporterDropdown(true)}
                              onBlur={() =>
                                setTimeout(
                                  () => setShowReporterDropdown(false),
                                  200
                                )
                              }
                              autoFocus
                            />
                            <ChevronDown className="w-3 h-3 text-gray-400 ml-1" />
                          </div>

                          <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 shadow-lg rounded-sm z-10 max-h-48 overflow-y-auto">
                            {availableUsers
                              .filter(
                                (user) =>
                                  user.name
                                    .toLowerCase()
                                    .includes(reporterValue.toLowerCase()) ||
                                  (user.name &&
                                    user.name
                                      .toLowerCase()
                                      .includes(reporterValue.toLowerCase()))
                              )
                              .map((user) => (
                                <div
                                  key={user.name || user.name}
                                  className="px-3 py-2 text-sm text-text-primary hover:bg-neutral-50 cursor-pointer flex items-center space-x-2"
                                  onClick={() => handleReporterSelect(user)}
                                >
                                  <Avatar className="w-5 h-5">
                                    <AvatarImage
                                      src={user.avatar || undefined}
                                    />
                                    <AvatarFallback
                                      className={`${getUserColor(
                                        user.name
                                      )} text-white text-xs`}
                                    >
                                      {user.initials}
                                    </AvatarFallback>
                                  </Avatar>
                                  <div className="flex flex-col">
                                    <span className="font-medium">
                                      {user.name}
                                    </span>
                                    <span className="text-text-secondary text-xs">
                                      {user.name || ""}
                                    </span>
                                  </div>
                                </div>
                              ))}
                            {availableUsers.filter(
                              (user) =>
                                user.name
                                  .toLowerCase()
                                  .includes(reporterValue.toLowerCase()) ||
                                (user.name &&
                                  user.name
                                    .toLowerCase()
                                    .includes(reporterValue.toLowerCase()))
                            ).length === 0 &&
                              reporterValue.trim() && (
                                <div
                                  className="px-3 py-2 text-sm text-text-primary hover:bg-neutral-50 cursor-pointer"
                                  onClick={() =>
                                    handleReporterSelect({
                                      name: reporterValue.trim(),
                                      initials: reporterValue
                                        .trim()
                                        .split(" ")
                                        .map((n) => n[0])
                                        .join("")
                                        .toUpperCase(),
                                      email: "",
                                      avatar: "",
                                    })
                                  }
                                >
                                  {reporterValue.trim()} (New user)
                                </div>
                              )}
                            {availableUsers.filter(
                              (user) =>
                                user.name
                                  .toLowerCase()
                                  .includes(reporterValue.toLowerCase()) ||
                                (user.name &&
                                  user.name
                                    .toLowerCase()
                                    .includes(reporterValue.toLowerCase()))
                            ).length === 0 &&
                              !reporterValue.trim() && (
                                <div className="px-3 py-2 text-sm text-text-secondary">
                                  No matches found.
                                </div>
                              )}
                          </div>
                        </div>
                      ) : (
                        <div
                          className="group cursor-pointer hover:bg-neutral-50 p-2 rounded-sm -m-2"
                          onClick={() => setShowReporterDropdown(true)}
                        >
                          <div className="flex items-center space-x-2">
                            {selectedReporter ? (
                              <>
                                <Avatar className="w-6 h-6">
                                  <AvatarImage
                                    src={
                                      selectedReporter.avatar || (
                                        <UserIcon className="w-4 h-4 text-gray-400" />
                                      )
                                    }
                                  />
                                  <AvatarFallback
                                    className={`${getUserColor(
                                      selectedReporter.name
                                    )} text-white text-xs font-medium`}
                                  >
                                    {selectedReporter?.initials}
                                  </AvatarFallback>
                                </Avatar>
                                <span className="text-text-primary text-sm">
                                  {selectedReporter.name}
                                </span>
                              </>
                            ) : (
                              <>
                                <span className="text-text-secondary text-sm">
                                  Unassigned
                                </span>
                              </>
                            )}

                            <Edit className="w-3 h-3 opacity-0 group-hover:opacity-50" />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Timestamps */}
                  <div className="flex items-start justify-between pb-8 pt-4">
                    <div className="space-y-1">
                      <p className="text-xs text-text-secondary">
                        {currentEpic?.createdAt
                          ? `Created ${formatDistanceToNow(
                              new Date(currentEpic.createdAt),
                              {
                                addSuffix: true,
                              }
                            )}`
                          : "Created just now"}
                      </p>
                      <p className="text-xs text-text-secondary">
                        {currentEpic?.updatedAt
                          ? `Updated ${formatDistanceToNow(
                              new Date(currentEpic.updatedAt),
                              {
                                addSuffix: true,
                              }
                            )}`
                          : "Updated just now"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Time Tracking Modal */}
      <TimeTrackingModal
        isOpen={showTimeTrackingModal}
        onClose={() => {
          dispatch({
            type: "SET_MODAL_OPEN",
            payload: { modal: "timeTracking", isOpen: false },
          });
          setEditingWorkLog(null);
          setLastLoggedWork(undefined);
        }}
        onSave={handleTimeTrackingSave}
        ticketTitle={currentEpic?.name}
        currentTimeSpent={currentEpic?.timeSpent}
        currentTimeEstimate={currentEpic?.timeEstimate}
        lastLoggedWork={lastLoggedWork}
      />
    </>
  );
}
