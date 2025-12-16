'use client';

import { useState, useEffect, useRef } from 'react';
import { type Ticket, type User, type WorkLogItem, TicketType, TicketPriority, StatusCategory, HistoryAction } from '@/hooks/types';
import { useAppState } from '@/hooks/use-app-state';
import { Button } from '@/components/ui/button';
import { X, MoreHorizontal, CheckSquare, MessageSquare, AlertTriangle, Plus, XCircle, Pencil, ChevronDown, Settings, ChevronUp, GitBranch, GitCommit, User as UserIcon, Loader2, Edit, CheckCircle, Star, ChevronsUp, Equal, ChevronsDown, Check, Search, BookOpen, Zap, Bug, Target, Tags, PlusSquare, Calendar as CalendarIcon, Clock, Send, History, FileText, Trash2 } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import { format, formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';
import TimeTrackingModal from '@/components/ticket/time-tracking-modal';
import TicketHistory from '@/components/ticket/ticket-history';
import MentionTextarea from '@/components/comment-section/mention-textarea';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog';

// Interface for assignee data (now using users from state)
interface Assignee {
  name: string;
  avatar: string;
  initials: string;
}


interface TicketDetailsPaneProps {
  ticket: Ticket | null;
  onClose: () => void;
  onUpdate: (updatedTicket: Partial<Ticket>) => void;
}

export default function TicketDetailsPane({ ticket, onClose, onUpdate }: TicketDetailsPaneProps) {
  // Guard early before any hooks to keep hook order consistent
  if (!ticket) {
    return null;
  }

  // All useState hooks first
  const [editingLabels, setEditingLabels] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [date, setDate] = useState<Date | undefined>(
    ticket?.dueDate ? new Date(ticket.dueDate) : undefined
  );
  const [localTitle, setLocalTitle] = useState('');
  const [localDescription, setLocalDescription] = useState('');
  const [editingDescription, setEditingDescription] = useState(false);
  const [tempDescription, setTempDescription] = useState('');
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  
  // Subtask-related state
  const [subtasks, setSubtasks] = useState<Ticket[]>([]);
  const [editingSubtaskId, setEditingSubtaskId] = useState<string | null>(null);
  const [editingSubtaskField, setEditingSubtaskField] = useState<string | null>(null);
  const [subtaskEditValue, setSubtaskEditValue] = useState('');
  const [showSubtaskInput, setShowSubtaskInput] = useState(false);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  
  // Subtask delete confirmation state
  const [showDeleteSubtaskDialog, setShowDeleteSubtaskDialog] = useState(false);
  const [subtaskToDelete, setSubtaskToDelete] = useState<string | null>(null);
  const [subtaskDeleteConfirmation, setSubtaskDeleteConfirmation] = useState('');
  
  // Assignee dropdown state
  const [assigneeOpen, setAssigneeOpen] = useState(false);
  
  // Date picker states
  const [dueDateOpen, setDueDateOpen] = useState(false);
  const [startDateOpen, setStartDateOpen] = useState(false);
  const [dueDate, setDueDate] = useState<Date | undefined>(
    ticket?.dueDate ? new Date(ticket.dueDate) : undefined
  );
  const [startDate, setStartDate] = useState<Date | undefined>(
    ticket?.startDate ? new Date(ticket.startDate) : undefined
  );
  
  // Linked work items state
  const [showAddLinkDialog, setShowAddLinkDialog] = useState(false);
  const [linkType, setLinkType] = useState<string>('relatesTo');
  const [linkTargetId, setLinkTargetId] = useState<string>('');
  const [linkSearchValue, setLinkSearchValue] = useState('');
  const [showLinkDropdown, setShowLinkDropdown] = useState(false);
  
  // Activity tab state
  const [activeActivityTab, setActiveActivityTab] = useState<'comments' | 'history' | 'worklog'>('comments');
  const [newComment, setNewComment] = useState('');
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingCommentContent, setEditingCommentContent] = useState('');
  
  // Comment loading states
  const [isAddingComment, setIsAddingComment] = useState(false);
  const [isUpdatingComment, setIsUpdatingComment] = useState(false);
  const [isDeletingComment, setIsDeletingComment] = useState(false);
  
  // Work log state - use Time Tracking Modal like RTK
  const [showTimeTrackingModal, setShowTimeTrackingModal] = useState(false);
  const [editingWorkLog, setEditingWorkLog] = useState<WorkLogItem | null>(null);
  const [lastLoggedWork, setLastLoggedWork] = useState<{
    timeSpent: string;
    timeRemaining: string;
    dateStarted?: Date;
    workDescription?: string;
  } | undefined>(undefined);
  
  // Reporter dropdown state
  const [reporterOpen, setReporterOpen] = useState(false);
  const [reporterSearchValue, setReporterSearchValue] = useState('');
  
  // Story points editing state
  const [showStoryPointsEdit, setShowStoryPointsEdit] = useState(false);
  const [storyPointsValue, setStoryPointsValue] = useState<number | null>(null);
  
  // Labels editing state
  const [labelsOpen, setLabelsOpen] = useState(false);
  const [labelSearchValue, setLabelSearchValue] = useState('');
  
  // All useRef hooks
  const titleTimerRef = useRef<NodeJS.Timeout | null>(null);
  const descriptionTimerRef = useRef<NodeJS.Timeout | null>(null);
  const reporterInputRef = useRef<HTMLInputElement>(null);
  const linkSearchInputRef = useRef<HTMLInputElement>(null);
  
  // App state dispatch for reducer-based updates
  const { state, dispatch } = useAppState();

  const {comments, currentUser} = state.jiraState;

  console.log({comments, currentUser});
  
  // Get fresh ticket data from global state to ensure we have the latest data
  const freshTicket = state.jiraState.tickets.find(t => t.id === ticket.id) || ticket;
  
  // Get board columns for dynamic status options
  const currentBoard = state.jiraState.boards[0]; // or get the current project's board
  const boardColumns = currentBoard?.boardColumns || [];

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
        return "bg-blue-100 text-blue-800"
      case "done":
        return "bg-green-100 text-green-800"
      case "testing":
        return "bg-blue-100 text-blue-800"
      case "bugs":
        return "bg-red-100 text-red-800"
      case "todo":
        return "bg-gray-100 text-gray-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getStatusText = (status: string) => {
    // Check if it's a custom board column first
    const customColumn = boardColumns.find((col) => col.type === status);
    if (customColumn) {
      return customColumn.name;
    }
    // Fallback to hardcoded text
    switch (status) {
      case "in-progress":
        return "In Progress"
      case "todo":
        return "To Do"
      case "testing":
        return "Testing"
      case "bugs":
        return "Bug"
      case "done":
        return "Done"
      default:
        return status
    }
  }

  // Update local state when ticket changes
  useEffect(() => {
    if (freshTicket) {
      setLocalTitle(freshTicket.title);
      setLocalDescription(freshTicket.description || '');
      setStoryPointsValue(freshTicket.storyPoints ?? null);
      // Reset editing state when ticket changes
      setEditingDescription(false);
      setTempDescription('');
      
      // Reset subtask editing states
      setEditingSubtaskId(null);
      setEditingSubtaskField(null);
      setSubtaskEditValue('');
      
      // Reset subtask creation states
      setShowSubtaskInput(false);
      setNewSubtaskTitle('');
    }
  }, [freshTicket.id, freshTicket.title, freshTicket.description]);

  // Load subtasks when ticket changes
  useEffect(() => {
    if (freshTicket) {
      // Get all tickets that have this ticket as their parent (subtasks)
      const subtaskTickets = state.jiraState.tickets.filter(t => 
        t.parentId === freshTicket.id && t.type === TicketType.Subtask
      );
      setSubtasks(subtaskTickets);
    }
  }, [state.jiraState.tickets, freshTicket.id]);
  
  // Update the date state when ticket changes
  useEffect(() => {
    if (freshTicket?.dueDate) {
      setDate(new Date(freshTicket.dueDate));
      setDueDate(new Date(freshTicket.dueDate));
    } else {
      setDate(undefined);
      setDueDate(undefined);
    }
    
    if (freshTicket?.startDate) {
      setStartDate(new Date(freshTicket.startDate));
    } else {
      setStartDate(undefined);
    }
  }, [freshTicket.dueDate, freshTicket.startDate]);
  
  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (titleTimerRef.current) {
        clearTimeout(titleTimerRef.current);
      }
      if (descriptionTimerRef.current) {
        clearTimeout(descriptionTimerRef.current);
      }
    };
  }, []);

  const handleAssigneeChange = (assigneeName: string) => {
    const assigneeData = state.jiraState.users.find(user => user.name === assigneeName);
    if (assigneeData) {
      onUpdate({
        id: ticket.id,
        assignee: assigneeData
      });
      dispatch({ type: 'ASSIGN_TICKET', payload: { ticketId: ticket.id, assignee: assigneeData } as any });
    }
  };

  const handleStatusChange = async (status: Ticket['status']) => {
    try {
      setIsUpdatingStatus(true);
      await updateTicket({ status });
    } catch (e) {
      console.error('Failed to update status', e);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleTitleChange = (value: string) => {
    setLocalTitle(value);
    if (titleTimerRef.current) clearTimeout(titleTimerRef.current);
    titleTimerRef.current = setTimeout(async () => {
      await updateTicket({ title: value });
    }, 400);
  };

  const handleDescriptionEdit = () => {
    setTempDescription(localDescription);
    setEditingDescription(true);
  };

  const handleDescriptionCancel = () => {
    setEditingDescription(false);
    setTempDescription('');
  };

  const handleDescriptionSave = async () => {
    const value = tempDescription;
    setLocalDescription(value);
    setEditingDescription(false);
    await updateTicket({ description: value });
  };

  const handleAssignToMe = async () => {
    // Simple demo: assign to a placeholder current user
    const me: User = state.jiraState.currentUser;
    onUpdate({ id: ticket.id, assignee: me });
    dispatch({ type: 'ASSIGN_TICKET', payload: { ticketId: ticket.id, assignee: me } as any });
  };

  // Unified updateTicket function with history logging
  const updateTicket = async (updates: Partial<Ticket>) => {
    if (!ticket) return;

    try {
      const updatedTicket = {
        ...ticket,
        ...updates,
        updatedAt: new Date().toISOString(),
      };

      // Get current user for history logging
      const currentUser = state.jiraState.users[0];

      // Log history for each changed field
      Object.keys(updates).forEach((field) => {
        const oldValue = (ticket as any)[field];
        const newValue = (updates as any)[field];

        // Skip logging for fields that shouldn't be tracked or didn't actually change
        if (field === 'updatedAt' || field === 'id') {
          return;
        }

        // Check if values actually changed
        const valuesEqual = (oldVal: any, newVal: any): boolean => {
          if (oldVal === newVal) return true;
          if (oldVal == null && newVal == null) return true;

          if (field === 'storyPoints') {
            const oldNum = oldVal == null ? null : Number(oldVal);
            const newNum = newVal == null ? null : Number(newVal);
            return oldNum === newNum;
          }

          if (typeof oldVal === 'object' && typeof newVal === 'object') {
            return JSON.stringify(oldVal) === JSON.stringify(newVal);
          }
          return false;
        };

        if (valuesEqual(oldValue, newValue)) {
          return;
        }

        // Format values for history display
        const formatValueForHistory = (value: any, fieldName: string): string => {
          switch (fieldName) {
            case 'assignee':
            case 'reporter':
              if (value === null || value === undefined) return 'Unassigned';
              return typeof value === 'object' && value !== null ? value.name || 'Unknown' : String(value);
            case 'labels':
              if (value === null || value === undefined) return '';
              if (Array.isArray(value)) {
                return value.map(label => typeof label === 'object' ? label.name : label).join(', ');
              }
              return String(value);
            case 'teams':
              if (value === null || value === undefined) return '';
              if (Array.isArray(value)) {
                return value.map(team => typeof team === 'object' ? team.name : team).join(', ');
              }
              return String(value);
            case 'status':
            case 'priority':
            case 'type':
              if (value === null || value === undefined) return '';
              return String(value);
            case 'storyPoints':
              if (value === null || value === undefined) return 'None';
              return String(value);
            case 'dueDate':
            case 'startDate':
              if (value === null || value === undefined) return 'None';
              try {
                return format(new Date(value), 'MMM d, yyyy');
              } catch {
                return String(value);
              }
            default:
              if (value === null || value === undefined) return '';
              return String(value);
          }
        };

        const oldValueFormatted = formatValueForHistory(oldValue, field);
        const newValueFormatted = formatValueForHistory(newValue, field);

        // Determine the history action based on the field
        let action = 'UPDATE' as any;
        if (field === 'status') {
          action = 'CHANGE_STATUS';
        } else if (field === 'assignee') {
          action = newValue ? 'ASSIGN' : 'UNASSIGN';
        } else if (field === 'priority') {
          action = 'CHANGE_PRIORITY';
        } else if (field === 'dueDate') {
          action = newValue ? 'SET_DUE_DATE' : 'REMOVE_DUE_DATE';
        } else if (field === 'startDate') {
          action = newValue ? 'SET_START_DATE' : 'REMOVE_START_DATE';
        }

        // Log the history item
        dispatch({
          type: 'ADD_HISTORY_ITEM',
          payload: {
            author: currentUser,
            action: action,
            field: field,
            oldValue: oldValueFormatted,
            newValue: newValueFormatted,
            ticket: ticket,
          },
        });
      });

      // Update the ticket
      onUpdate(updates);
      dispatch({
        type: 'UPDATE_TICKET',
        payload: updatedTicket,
      });
    } catch (error) {
      console.error('Failed to update ticket:', error);
    }
  };

  // Comment handlers
  const handleAddComment = async () => {
    if (!newComment.trim()) return;
    
    const currentUser = state.jiraState.users[0];
    if (!currentUser) return;
    
    try {
      setIsAddingComment(true);
      
      const comment = {
        id: `COMMENT-${Date.now()}`,
        author: state.jiraState.currentUser,
        content: newComment,
        ticketId: ticket.id,
        isEdited: false,
        isDeleted: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      
      // Find latest comment for this ticket from global state BEFORE adding new comment
      const ticketComments = state.jiraState.comments.filter(c => c.ticketId === freshTicket.id && !c.isDeleted);
      const lastComment = ticketComments.length > 0 ? ticketComments[ticketComments.length - 1] : null;
      
      dispatch({ type: 'CREATE_COMMENT', payload: { comment: { content: newComment, author_id: currentUser.id }, ticket_id: ticket.id } });
      
      // Log comment history AFTER creating the comment
      dispatch({
        type: "ADD_HISTORY_ITEM",
        payload: {
          author: currentUser,
          action: HistoryAction.COMMENT,
          field: 'comment',
          oldValue: lastComment?.content || '',
          newValue: newComment.trim(),
          ticket: freshTicket,
        },
      });
      
      setNewComment('');
    } catch (error) {
      console.error("Failed to add comment:", error);
    } finally {
      setIsAddingComment(false);
    }
  };

  const handleEditComment = (commentId: string, content: string) => {
    setEditingCommentId(commentId);
    setEditingCommentContent(content);
  };

  const handleSaveCommentEdit = async () => {
    if (!editingCommentId) return;
    
    try {
      setIsUpdatingComment(true);
      const currentUser = state.jiraState.users[0];
      if (!currentUser) return;
      
      // Capture old content BEFORE dispatching the edit action
      const existingComment = state.jiraState.comments.find(c => c.id === editingCommentId);
      const oldContent = (existingComment?.content || '').trim();
      
      dispatch({ 
        type: 'EDIT_COMMENT', 
        payload: { 
          commentId: editingCommentId, 
          content: editingCommentContent, 
          editedBy: currentUser 
        } 
      });
      
      // Log comment edit history
      dispatch({
        type: "ADD_HISTORY_ITEM",
        payload: {
          author: currentUser,
          action: HistoryAction.EDIT_COMMENT,
          field: 'comment',
          oldValue: oldContent,
          newValue: editingCommentContent.trim(),
          ticket: freshTicket,
        },
      });
      
      setEditingCommentId(null);
      setEditingCommentContent('');
    } catch (error) {
      console.error("Failed to update comment:", error);
    } finally {
      setIsUpdatingComment(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      setIsDeletingComment(true);
      const currentUser = state.jiraState.users[0];
      if (!currentUser) return;
      
      // Capture old content BEFORE deleting
      const existingComment = state.jiraState.comments.find(c => c.id === commentId);
      const oldContent = (existingComment?.content || '').trim();
      
      dispatch({ type: 'SOFT_DELETE_COMMENT', payload: commentId });
      
      // Log comment deletion history
      dispatch({
        type: "ADD_HISTORY_ITEM",
        payload: {
          author: currentUser,
          action: HistoryAction.DELETE_COMMENT,
          field: 'comment',
          oldValue: oldContent,
          newValue: '',
          ticket: freshTicket,
        },
      });
    } catch (error) {
      console.error("Failed to delete comment:", error);
    } finally {
      setIsDeletingComment(false);
    }
  };

  // Work log handlers - use TimeTrackingModal like RTK
  const handleTimeTrackingSave = (timeSpent: string, timeRemaining: string, dateStarted?: Date, workDescription?: string) => {
    if (!freshTicket) return;
    
    const currentUser = state.jiraState.users[0];
    if (!currentUser) return;

    // Parse time strings to minutes (same logic as RTK modal)
    const parseTimeToMinutes = (timeStr: string): number => {
      if (!timeStr.trim()) return 0;
      let totalMinutes = 0;
      const regex = /(\d+)([wdhm])/g;
      let match;
      while ((match = regex.exec(timeStr)) !== null) {
        const value = parseInt(match[1]);
        const unit = match[2];
        switch (unit) {
          case 'w':
            totalMinutes += value * 7 * 24 * 60; // weeks to minutes
            break;
          case 'd':
            totalMinutes += value * 24 * 60; // days to minutes
            break;
          case 'h':
            totalMinutes += value * 60; // hours to minutes
            break;
          case 'm':
            totalMinutes += value; // minutes
            break;
        }
      }
      return totalMinutes;
    };

    const timeSpentMinutes = parseTimeToMinutes(timeSpent);
    const timeRemainingMinutes = parseTimeToMinutes(timeRemaining);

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
          ticket: freshTicket,
        },
      });
    } else {
      // Create new work log
      // Update the ticket with new time values
      const updatedTicket = {
        ...freshTicket,
        timeSpent: (freshTicket.timeSpent || 0) + timeSpentMinutes,
        timeEstimate: timeRemainingMinutes > 0 ? timeRemainingMinutes : freshTicket.timeEstimate,
        updatedAt: new Date().toISOString(),
      };

      // Dispatch the ticket update
      dispatch({
        type: "UPDATE_TICKET",
        payload: updatedTicket,
      });

      // Add a history item for the time logging
      dispatch({
        type: "ADD_HISTORY_ITEM",
        payload: {
          author: currentUser,
          action: HistoryAction.UPDATE,
          field: "time tracking",
          oldValue: `${freshTicket.timeSpent || 0}m`,
          newValue: `${updatedTicket.timeSpent}m spent, ${timeRemainingMinutes}m remaining`,
          ticket: updatedTicket,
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
          ticket: updatedTicket,
        },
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
    setShowTimeTrackingModal(true);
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
  
  // Reporter handlers
  const handleReporterChange = async (reporter: User | null) => {
    if (freshTicket) {
      await updateTicket({ reporter: reporter || undefined });
      setReporterOpen(false);
      setReporterSearchValue('');
    }
  };

  // Label handlers
  const handleAddLabel = async (labelName: string) => {
    if (!freshTicket || !labelName.trim()) return;
    
    const currentLabels = freshTicket.labels || [];
    const labelNames = currentLabels.map(l => typeof l === 'string' ? l : l.name);
    
    if (labelNames.includes(labelName)) return; // Already exists
    
    const updatedLabels = [...currentLabels, { id: labelName, name: labelName, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }];
    await updateTicket({ labels: updatedLabels as any });
    setLabelSearchValue('');
  };

  const handleRemoveLabel = async (labelToRemove: string) => {
    if (!freshTicket) return;
    
    const currentLabels = freshTicket.labels || [];
    const updatedLabels = currentLabels.filter(l => {
      const labelName = typeof l === 'string' ? l : l.name;
      return labelName !== labelToRemove;
    });
    
    await updateTicket({ labels: updatedLabels as any });
  };

  // Subtask handlers
  // Helper function to map old priority values to new 3-level system
  const mapPriorityToNewSystem = (priority: string) => {
    switch (priority) {
      case 'Highest':
      case 'High':
        return 'High';
      case 'Medium':
        return 'Medium';
      case 'Low':
      case 'Lowest':
        return 'Low';
      default:
        return 'Medium';
    }
  };

  const handleEditSubtask = (subtask: Ticket, field: string) => {
    setEditingSubtaskId(subtask.id);
    setEditingSubtaskField(field);
    
    if (field === 'title') {
      setSubtaskEditValue(subtask.title);
    } else if (field === 'priority') {
      setSubtaskEditValue(mapPriorityToNewSystem(subtask.priority));
    } else if (field === 'assignee') {
      setSubtaskEditValue(subtask.assignee?.name || 'unassigned');
    } else if (field === 'status') {
      setSubtaskEditValue(subtask.status);
    }
  };

  const handleSaveSubtaskEdit = async () => {
    if (!editingSubtaskId || !editingSubtaskField) return;

    const subtask = subtasks.find(s => s.id === editingSubtaskId);
    if (!subtask) return;

    const updates: Partial<Ticket> = { id: subtask.id };

    if (editingSubtaskField === 'title') {
      updates.title = subtaskEditValue;
    } else if (editingSubtaskField === 'priority') {
      updates.priority = subtaskEditValue as TicketPriority;
    } else if (editingSubtaskField === 'assignee') {
      const selectedUser = state.jiraState.users.find(u => u.name === subtaskEditValue);
      updates.assignee = selectedUser;
    } else if (editingSubtaskField === 'status') {
      updates.status = subtaskEditValue as StatusCategory;
    }

    dispatch({ type: 'UPDATE_TICKET', payload: { ...subtask, ...updates } as Ticket });

    // Reset editing state
    setEditingSubtaskId(null);
    setEditingSubtaskField(null);
    setSubtaskEditValue('');
  };

  const handleCancelSubtaskEdit = () => {
    setEditingSubtaskId(null);
    setEditingSubtaskField(null);
    setSubtaskEditValue('');
  };

  const handleDeleteSubtask = (subtaskId: string) => {
    setSubtaskToDelete(subtaskId);
    setShowDeleteSubtaskDialog(true);
  };

  const confirmDeleteSubtask = () => {
    if (subtaskDeleteConfirmation === 'delete' && subtaskToDelete) {
      dispatch({ type: 'DELETE_TICKET', payload: subtaskToDelete });
      
      // Reset state
      setShowDeleteSubtaskDialog(false);
      setSubtaskToDelete(null);
      setSubtaskDeleteConfirmation('');
    }
  };

  const handleAddSubtask = () => {
    if (newSubtaskTitle.trim() && ticket) {
      const newSubtask: Ticket = {
        id: `${ticket.id}-${subtasks.length + 1}`,
        title: newSubtaskTitle.trim(),
        description: "",
        type: TicketType.Subtask,
        status: StatusCategory.Todo,
        priority: 'Medium' as TicketPriority,
        assignee: undefined,
        reporter: ticket.reporter || state.jiraState.users[0],
        labels: [],
        parentId: ticket.id,
        subtasks: [],
        teams: [],
        storyPoints: undefined,
        dueDate: undefined,
        startDate: undefined,
        boardId: ticket.boardId || state.jiraState.boards[0].id,
        sprintId: undefined,
        projectId: ticket.projectId || state.jiraState.projects[0].id,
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

      // Add subtask to global state as a regular ticket with parent relationship
      dispatch({
        type: "CREATE_TICKET",
        payload: {
          title: newSubtask.title,
          description: newSubtask.description,
          type: newSubtask.type,
          status: newSubtask.status,
          priority: newSubtask.priority,
          assignee: newSubtask.assignee,
          reporter: newSubtask?.reporter || state.jiraState.users[0],
          projectId: newSubtask.projectId,
          boardId: newSubtask.boardId,
          parentId: ticket.id,
          
        }
      });

      setNewSubtaskTitle("");
      setShowSubtaskInput(false);
    }
  };

  const handleCancelSubtaskAdd = () => {
    setNewSubtaskTitle("");
    setShowSubtaskInput(false);
  };

  const getTypeIcon = (type: TicketType) => {
    switch (type) {
      case TicketType.Task:
      case 'task':
        return <CheckSquare className="w-4 h-4 text-blue-600" />;
      case TicketType.Story:
      case 'story':
        return <BookOpen className="w-4 h-4 text-green-600" />;
      case TicketType.Epic:
      case 'epic':
        return <Zap className="w-4 h-4 text-purple-600" />;
      case TicketType.Bug:
      case 'bug':
        return <Bug className="w-4 h-4 text-red-600" />;
      case TicketType.Subtask:
      case 'subtask':
        return <PlusSquare className="w-4 h-4 text-green-600" />;
      case TicketType.Request:
      case 'request':
        return <Target className="w-4 h-4 text-orange-600" />;
      case TicketType.Feature:
      case 'feature':
        return <Tags className="w-4 h-4 text-indigo-600" />;
      default:
        return <CheckSquare className="w-4 h-4 text-gray-600" />;
    }
  };

  return (
    <>
      <div className="w-[450px] h-screen bg-white border-l border-border-primary flex flex-col flex-shrink-0 shadow-sm">
      <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-white flex-shrink-0">
        <div className="flex items-center gap-3">
          {getTypeIcon(freshTicket.type)}
          <span className="text-sm text-gray-500 font-medium">{freshTicket.id}</span>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0 hover:bg-gray-100" onClick={onClose}><X className="w-4 h-4 text-gray-500" /></Button>
        </div>
      </div>
      <div className="flex-1 px-6 py-6 overflow-y-auto space-y-8 bg-white min-h-0">
        {/* Type indicator */}
        <div className="flex items-center gap-2">
          <div className="flex-shrink-0">
            {getTypeIcon(freshTicket.type)}
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="text-xs capitalize">
                {freshTicket.type} <ChevronDown className="ml-1 w-3 h-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={() => updateTicket({ type: TicketType.Task })}>
                <CheckSquare className="w-4 h-4 text-blue-500 mr-2" /> Task
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => updateTicket({ type: TicketType.Story })}>
                <MessageSquare className="w-4 h-4 text-green-500 mr-2" /> Story
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => updateTicket({ type: TicketType.Bug })}>
                <AlertTriangle className="w-4 h-4 text-red-500 mr-2" /> Bug
              </DropdownMenuItem>
              
              <DropdownMenuItem onClick={() => updateTicket({ type: TicketType.Request })}>
                <CheckCircle className="w-4 h-4 text-yellow-500 mr-2" /> Request
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => updateTicket({ type: TicketType.Feature })}>
                <Star className="w-4 h-4 text-orange-500 mr-2" /> Feature
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Title */}
        <div>
          <Input
            className="text-2xl font-bold border-none focus:ring-0 shadow-none p-0 h-auto text-gray-900 placeholder:text-gray-400"
            value={localTitle}
            onChange={(e) => handleTitleChange(e.target.value)}
            placeholder="Enter ticket title..."
          />
        </div>

        {/* Status */}
        <div>
          <Label htmlFor="status" className="text-sm font-semibold text-gray-700 mb-3 block">Status</Label>
          <Select 
            value={freshTicket.status} 
            onValueChange={(value) => handleStatusChange(value as Ticket['status'])}
            disabled={isUpdatingStatus}
          >
            <SelectTrigger className="border-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 h-10 w-fit min-w-[140px]">
              <div className="flex items-center">
                {isUpdatingStatus && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                <SelectValue placeholder="Select status">
                  <div className={`px-2 py-1 rounded-sm text-sm font-medium ${getStatusColor(freshTicket.status)}`}>
                    {getStatusText(freshTicket.status)}
                  </div>
                </SelectValue>
              </div>
            </SelectTrigger>
            <SelectContent className="w-full min-w-[200px]">
              {/* Dynamic status options from board columns */}
              {boardColumns.length > 0 ? (
                boardColumns.map((column) => (
                  <SelectItem key={column.id} value={column.type} className="w-full">
                    <div className={`w-full px-2 py-1 rounded-sm text-sm font-medium ${getStatusColor(column.type)}`}>
                      {getStatusText(column.type)}
                    </div>
                  </SelectItem>
                ))
              ) : (
                /* Fallback to hardcoded columns if no board columns exist */
                <>
                  <SelectItem value="todo" className="w-full">
                    <div className={`w-full px-2 py-1 rounded-sm text-sm font-medium ${getStatusColor("todo")}`}>
                      To Do
                    </div>
                  </SelectItem>
                  <SelectItem value="in-progress" className="w-full">
                    <div className={`w-full px-2 py-1 rounded-sm text-sm font-medium ${getStatusColor("in-progress")}`}>
                      In Progress
                    </div>
                  </SelectItem>
                  <SelectItem value="testing" className="w-full">
                    <div className={`w-full px-2 py-1 rounded-sm text-sm font-medium ${getStatusColor("testing")}`}>
                      Testing
                    </div>
                  </SelectItem>
                  <SelectItem value="done" className="w-full">
                    <div className={`w-full px-2 py-1 rounded-sm text-sm font-medium ${getStatusColor("done")}`}>
                      Done
                    </div>
                  </SelectItem>
                  <SelectItem value="bugs" className="w-full">
                    <div className={`w-full px-2 py-1 rounded-sm text-sm font-medium ${getStatusColor("bugs")}`}>
                      Bugs
                    </div>
                  </SelectItem>
                </>
              )}
            </SelectContent>
          </Select>
        </div>

        {/* Description */}
        <div>
          <Label htmlFor="description" className="text-sm font-semibold text-gray-700 mb-3 block">Description</Label>
          {editingDescription ? (
            <div className="space-y-3">
              <Textarea
                value={tempDescription}
                onChange={(e) => setTempDescription(e.target.value)}
                placeholder="Add a description..."
                className="min-h-[120px] border-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 resize-none"
                autoFocus
              />
              <div className="flex gap-2">
                <Button 
                  onClick={handleDescriptionSave}
                  size="sm"
                  className="bg-blue-600 text-white hover:bg-blue-700"
                >
                  Save
                </Button>
                <Button 
                  onClick={handleDescriptionCancel}
                  variant="outline"
                  size="sm"
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div 
              className="min-h-[40px] p-3 border border-gray-200 rounded-md cursor-pointer hover:bg-gray-50 group relative"
              onClick={handleDescriptionEdit}
            >
              {localDescription ? (
                <p className="text-gray-700 whitespace-pre-wrap">{localDescription}</p>
              ) : (
                <p className="text-gray-400">Add a description...</p>
              )}
              <Edit className="w-4 h-4 absolute top-2 right-2 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          )}
        </div>

        {/* Subtasks */}
        {subtasks.length > 0 && (
          <div>
            {/* Header with progress */}
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-lg font-semibold text-gray-900">Subtasks</h3>
              <span className="text-sm text-gray-500">
                {subtasks.filter(s => s.status === 'done').length} of {subtasks.length} done
              </span>
            </div>
            
            {/* Progress bar */}
            <div className="mb-4">
              <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                <span>{Math.round((subtasks.filter(s => s.status === 'done').length / subtasks.length) * 100)}% Done</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-1.5">
                <div 
                  className="bg-blue-600 h-1.5 rounded-full transition-all duration-300" 
                  style={{ width: `${(subtasks.filter(s => s.status === 'done').length / subtasks.length) * 100}%` }}
                />
              </div>
            </div>

            {/* Table - Scrollable Container */}
            <div className="border border-gray-200 rounded-md overflow-hidden">
              <div className="overflow-x-auto max-h-[400px] overflow-y-auto">
                <table className="w-full min-w-full">
                  <thead className="bg-gray-50 border-b border-gray-200 sticky top-0 z-10">
                    <tr>
                      <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3 min-w-[200px]">Work</th>
                      <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3 min-w-[120px]">Priority</th>
                      <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3 min-w-[150px]">Assignee</th>
                      <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3 min-w-[120px]">Status</th>
                      <th className="w-10 px-4 py-3"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 bg-white">
                  {subtasks.map((subtask) => (
                    <tr key={subtask.id} className="hover:bg-gray-50">
                      {/* Work */}
                      <td className="px-4 py-3 min-w-[200px]">
                        {editingSubtaskId === subtask.id && editingSubtaskField === 'title' ? (
                          <Input
                            value={subtaskEditValue}
                            onChange={(e) => setSubtaskEditValue(e.target.value)}
                            className="text-sm w-full"
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                handleSaveSubtaskEdit();
                              } else if (e.key === 'Escape') {
                                handleCancelSubtaskEdit();
                              }
                            }}
                            onBlur={() => {
                              // Delay to allow clicking on other elements
                              setTimeout(handleSaveSubtaskEdit, 100);
                            }}
                            autoFocus
                          />
                        ) : (
                          <button
                            onClick={() => handleEditSubtask(subtask, 'title')}
                            className="text-sm text-gray-900 hover:text-blue-600 text-left w-full block"
                          >
                            {subtask.id} {subtask.title}
                          </button>
                        )}
                      </td>

                      {/* Priority */}
                      <td className="px-4 py-3 min-w-[120px]">
                        {editingSubtaskId === subtask.id && editingSubtaskField === 'priority' ? (
                          <Select 
                            value={subtaskEditValue} 
                            onValueChange={setSubtaskEditValue}
                            onOpenChange={(open) => !open && handleSaveSubtaskEdit()}
                          >
                            <SelectTrigger className="h-8 text-xs w-24">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="High">
                                <div className="flex items-center">
                                  <ChevronsUp className="w-4 h-4 text-red-600 mr-2" />
                                  High
                                </div>
                              </SelectItem>
                              <SelectItem value="Medium">
                                <div className="flex items-center">
                                  <Equal className="w-4 h-4 text-orange-500 mr-2" />
                                  Medium
                                </div>
                              </SelectItem>
                              <SelectItem value="Low">
                                <div className="flex items-center">
                                  <ChevronsDown className="w-4 h-4 text-blue-600 mr-2" />
                                  Low
                                </div>
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        ) : (
                          <button
                            onClick={() => handleEditSubtask(subtask, 'priority')}
                            className="flex items-center hover:bg-gray-100 px-1 py-1 rounded"
                          >
                            <div className="flex items-center space-x-1">
                              {(() => {
                                const mappedPriority = mapPriorityToNewSystem(subtask.priority);
                                return mappedPriority === 'High' ? (
                                  <>
                                    <ChevronsUp className="w-4 h-4 text-red-600" />
                                    <span className="text-xs font-medium">High</span>
                                  </>
                                ) : mappedPriority === 'Medium' ? (
                                  <>
                                    <Equal className="w-4 h-4 text-orange-500" />
                                    <span className="text-xs font-medium">Medium</span>
                                  </>
                                ) : mappedPriority === 'Low' ? (
                                  <>
                                    <ChevronsDown className="w-4 h-4 text-blue-600" />
                                    <span className="text-xs font-medium">Low</span>
                                  </>
                                ) : (
                                  <>
                                    <Equal className="w-4 h-4 text-gray-400" />
                                    <span className="text-xs font-medium text-gray-400">Medium</span>
                                  </>
                                );
                              })()}
                            </div>
                          </button>
                        )}
                      </td>

                      {/* Assignee */}
                      <td className="px-4 py-3 min-w-[150px]">
                        {editingSubtaskId === subtask.id && editingSubtaskField === 'assignee' ? (
                          <Select 
                            value={subtaskEditValue} 
                            onValueChange={setSubtaskEditValue}
                            onOpenChange={(open) => !open && handleSaveSubtaskEdit()}
                          >
                            <SelectTrigger className="h-8 text-xs w-32">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="unassigned">
                                <div className="flex items-center">
                                  <div className="w-6 h-6 mr-2 rounded-full bg-gray-300 flex items-center justify-center">
                                    <UserIcon className="w-3 h-3 text-gray-600" />
                                  </div>
                                  <span>Unassigned</span>
                                </div>
                              </SelectItem>
                              {state.jiraState.users.map((user) => (
                                <SelectItem key={user.id} value={user.name}>
                                  <div className="flex items-center">
                                    <Avatar className="h-6 w-6 mr-2">
                                      <AvatarImage src={user.avatar} alt={user.name} />
                                      <AvatarFallback>{user.initials}</AvatarFallback>
                                    </Avatar>
                                    <span>{user.name}</span>
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          <button
                            onClick={() => handleEditSubtask(subtask, 'assignee')}
                            className="flex items-center text-sm text-gray-600 hover:text-blue-600"
                          >
                            {subtask.assignee ? (
                              <>
                                <Avatar className="h-6 w-6 mr-2">
                                  <AvatarImage src={subtask.assignee.avatar} alt={subtask.assignee.name} />
                                  <AvatarFallback>{subtask.assignee.initials}</AvatarFallback>
                                </Avatar>
                                <span>{subtask.assignee.name}</span>
                              </>
                            ) : (
                              <>
                                <div className="w-6 h-6 mr-2 rounded-full bg-gray-300 flex items-center justify-center">
                                  <UserIcon className="w-3 h-3 text-gray-600" />
                                </div>
                                <span>Unassigned</span>
                              </>
                            )}
                          </button>
                        )}
                      </td>

                      {/* Status */}
                      <td className="px-4 py-3 min-w-[120px]">
                        {editingSubtaskId === subtask.id && editingSubtaskField === 'status' ? (
                          <Select 
                            value={subtaskEditValue} 
                            onValueChange={setSubtaskEditValue}
                            onOpenChange={(open) => !open && handleSaveSubtaskEdit()}
                          >
                            <SelectTrigger className="h-8 text-xs w-28">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="todo">
                                <div className="flex items-center">
                                  <div className="w-3 h-3 rounded-full bg-slate-400 mr-2"></div>
                                  To Do
                                </div>
                              </SelectItem>
                              <SelectItem value="in-progress">
                                <div className="flex items-center">
                                  <div className="w-3 h-3 rounded-full bg-blue-500 mr-2"></div>
                                  In Progress
                                </div>
                              </SelectItem>
                              <SelectItem value="testing">
                                <div className="flex items-center">
                                  <div className="w-3 h-3 rounded-full bg-amber-500 mr-2"></div>
                                  Testing
                                </div>
                              </SelectItem>
                              <SelectItem value="done">
                                <div className="flex items-center">
                                  <div className="w-3 h-3 rounded-full bg-green-500 mr-2"></div>
                                  Done
                                </div>
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        ) : (
                          <button
                            onClick={() => handleEditSubtask(subtask, 'status')}
                            className="inline-block"
                          >
                            <Badge 
                              className={`text-xs px-2 py-1 rounded ${
                                subtask.status === 'done' ? 'bg-green-100 text-green-700 border-green-200' :
                                subtask.status === 'in-progress' ? 'bg-blue-100 text-blue-700 border-blue-200' :
                                subtask.status === 'testing' ? 'bg-amber-100 text-amber-700 border-amber-200' :
                                'bg-slate-100 text-slate-700 border-slate-200'
                              }`}
                            >
                              {subtask.status === 'todo' ? 'To Do' :
                               subtask.status === 'in-progress' ? 'In Progress' :
                               subtask.status === 'testing' ? 'Testing' :
                               subtask.status === 'done' ? 'Done' :
                               subtask.status}
                            </Badge>
                          </button>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleEditSubtask(subtask, 'title')}>
                              Edit
                            </DropdownMenuItem>
                                                        <DropdownMenuItem
                              className="text-red-600"
                              onClick={() => handleDeleteSubtask(subtask.id)}
                            >
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Add subtask input or button */}
            {showSubtaskInput ? (
              <div className="mt-3 flex items-center gap-2">
                <Input
                  value={newSubtaskTitle}
                  onChange={(e) => setNewSubtaskTitle(e.target.value)}
                  placeholder="Enter subtask title"
                  className="flex-1 h-8 text-sm"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleAddSubtask();
                    } else if (e.key === 'Escape') {
                      handleCancelSubtaskAdd();
                    }
                  }}
                  autoFocus
                />
                <Button 
                  size="sm" 
                  onClick={handleAddSubtask}
                  disabled={!newSubtaskTitle.trim()}
                  className="h-8"
                >
                  Add
                </Button>
                <Button 
                  size="sm" 
                  variant="outline" 
                  onClick={handleCancelSubtaskAdd}
                  className="h-8"
                >
                  Cancel
                </Button>
              </div>
            ) : (
              <Button 
                variant="ghost" 
                onClick={() => setShowSubtaskInput(true)}
                className="mt-3 text-blue-600 hover:text-blue-700 hover:bg-blue-50 p-0 h-auto font-normal"
              >
                <Plus className="w-4 h-4 mr-1" />
                Add subtask
              </Button>
            )}
          </div>
        )}

        {/* Linked Work Items */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <Label className="text-sm font-semibold text-gray-700">Linked work items</Label>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowAddLinkDialog(!showAddLinkDialog)}
              className="h-7 text-xs text-blue-600 hover:text-blue-700 hover:bg-blue-50"
            >
              <Plus className="w-3 h-3 mr-1" />
              Link work item
            </Button>
          </div>
          
          {/* Add Link Form */}
          {showAddLinkDialog && (
            <div className="border border-gray-200 rounded-md p-3 mb-3 bg-gray-50">
              <div className="space-y-3">
                <div>
                  <Label className="text-xs font-medium text-gray-600">Link Type</Label>
                  <Select value={linkType} onValueChange={setLinkType}>
                    <SelectTrigger className="h-8 text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="blocks">Blocks</SelectItem>
                      <SelectItem value="isBlockedBy">Is Blocked By</SelectItem>
                      <SelectItem value="relatesTo">Relates To</SelectItem>
                      <SelectItem value="duplicates">Duplicates</SelectItem>
                      <SelectItem value="clones">Clones</SelectItem>
                      <SelectItem value="isClonedBy">Is Cloned By</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="relative">
                  <Label className="text-xs font-medium text-gray-600">Ticket</Label>
                  <div className="relative">
                    <Input
                      ref={linkSearchInputRef}
                      value={linkSearchValue}
                      onChange={(e) => {
                        setLinkSearchValue(e.target.value);
                        setShowLinkDropdown(true);
                      }}
                      onFocus={() => setShowLinkDropdown(true)}
                      placeholder="Search by ticket ID or title..."
                      className="h-8 text-sm"
                    />
                    {showLinkDropdown && (
                      <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-md shadow-lg z-50 max-h-60 overflow-hidden">
                        <div className="p-2 border-b border-gray-200 flex items-center justify-between">
                          <span className="text-xs font-medium text-gray-500">Available tickets</span>
                          <button
                            onClick={() => {
                              setShowLinkDropdown(false);
                              setLinkSearchValue('');
                            }}
                            className="h-6 w-6 p-0 text-gray-400 hover:text-gray-600"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                        <div className="max-h-52 overflow-y-auto">
                          {state.jiraState.tickets
                            .filter(t => {
                              // Don't show current ticket
                              if (t.id === ticket.id) return false;
                              // Don't show tickets from other projects
                              if (t.projectId !== ticket.projectId) return false;
                              // Don't show already linked tickets
                              const alreadyLinked = ticket.linkedWorkItems?.some(link => 
                                link.targetTicketId === t.id || link.sourceTicketId === t.id
                              );
                              if (alreadyLinked) return false;
                              // Filter by search value
                              if (linkSearchValue.trim()) {
                                return (
                                  t.title.toLowerCase().includes(linkSearchValue.toLowerCase()) ||
                                  t.id.toLowerCase().includes(linkSearchValue.toLowerCase())
                                );
                              }
                              return true;
                            })
                            .slice(0, 10)
                            .map((t) => (
                              <button
                                key={t.id}
                                onClick={() => {
                                  setLinkTargetId(t.id);
                                  setLinkSearchValue(`${t.id} - ${t.title}`);
                                  setShowLinkDropdown(false);
                                }}
                                className="w-full text-left px-3 py-2 hover:bg-gray-50 text-sm border-b border-gray-100 last:border-b-0"
                              >
                                <div className="font-medium text-gray-900">{t.id}</div>
                                <div className="text-xs text-gray-500 truncate">{t.title}</div>
                              </button>
                            ))}
                          {state.jiraState.tickets.filter(t => {
                            if (t.id === ticket.id) return false;
                            if (t.projectId !== ticket.projectId) return false;
                            const alreadyLinked = ticket.linkedWorkItems?.some(link => 
                              link.targetTicketId === t.id || link.sourceTicketId === t.id
                            );
                            if (alreadyLinked) return false;
                            if (linkSearchValue.trim()) {
                              return (
                                t.title.toLowerCase().includes(linkSearchValue.toLowerCase()) ||
                                t.id.toLowerCase().includes(linkSearchValue.toLowerCase())
                              );
                            }
                            return true;
                          }).length === 0 && (
                            <div className="px-3 py-4 text-center text-sm text-gray-500">
                              No tickets found
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    className="h-7 text-xs bg-blue-600 hover:bg-blue-700 text-white"
                    onClick={() => {
                      // Prevent linking to self
                      if (linkTargetId && linkTargetId !== ticket.id) {
                        const newLink = {
                          id: `LINK-${Date.now()}`,
                          sourceTicketId: ticket.id,
                          targetTicketId: linkTargetId,
                          type: linkType as any,
                          comment: linkType,
                          createdAt: new Date().toISOString(),
                          updatedAt: new Date().toISOString(),
                        };
                        dispatch({ type: 'ADD_MULTIPLE_LINKED_WORK_ITEMS', payload: { ticketId: ticket.id, linkedWorkItems: [newLink] } });
                        setLinkTargetId('');
                        setLinkSearchValue('');
                        setShowAddLinkDialog(false);
                      }
                    }}
                    disabled={!linkTargetId || linkTargetId === ticket.id}
                  >
                    Link
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs"
                    onClick={() => {
                      setShowAddLinkDialog(false);
                      setLinkTargetId('');
                      setLinkSearchValue('');
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </div>
          )}
          
          {/* Linked Items List */}
          {freshTicket.linkedWorkItems && freshTicket.linkedWorkItems.length > 0 ? (
            <div className="space-y-2">
              {freshTicket.linkedWorkItems.map((link, index) => {
                const linkedTicket = state.jiraState.tickets.find(t => 
                  t.id === link.targetTicketId
                );
                const displayText = link.comment || link.type || 'relates to';
                
                // Skip if no target ticket found or if target is the current ticket (self-link)
                if (!linkedTicket || linkedTicket.id === freshTicket.id) return null;
                
                return (
                  <div key={index} className="border border-gray-200 rounded-md p-3 hover:bg-gray-50 group">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 flex-1">
                        <div className="w-5 h-5 rounded-sm bg-green-100 text-green-700 flex items-center justify-center text-[10px] font-bold">
                          {linkedTicket.type?.toString()?.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-blue-600 hover:underline cursor-pointer">
                              {linkedTicket.id}
                            </span>
                            <span className="text-xs text-gray-500">{displayText}</span>
                          </div>
                          <p className="text-sm text-gray-700 mt-1">{linkedTicket.title}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs">
                          {linkedTicket.status}
                        </Badge>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100"
                          onClick={() => {
                            dispatch({
                              type: 'REMOVE_LINKED_WORK_ITEM',
                              payload: {
                                ticketId: freshTicket.id,
                                linkedWorkItemId: link.id
                              }
                            });
                          }}
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : !showAddLinkDialog && (
            <p className="text-sm text-gray-400 italic">No linked work items</p>
          )}
        </div>

        {/* Details Accordion */}
        <div>
          <Accordion type="single" collapsible defaultValue="details" className="w-full">
            <AccordionItem value="details" className="border-none">
              <AccordionTrigger className="flex items-center gap-2 p-0 text-left hover:no-underline hover:text-gray-700">
                <Settings className="w-5 h-5 text-gray-600" />
                <span className="text-lg font-semibold text-gray-800">Details</span>
              </AccordionTrigger>
              <AccordionContent className="space-y-0 pt-6 bg-white rounded-lg p-4 mt-4">
                
                {/* Assignee */}
                <div className="flex items-start py-3 group">
                  <div className="flex items-center space-x-2 min-w-[140px]">
                    <label className="text-sm font-medium text-text-primary">Assignee</label>
                  </div>
                  <div className="flex-1 ml-6">
                    <DropdownMenu open={assigneeOpen} onOpenChange={setAssigneeOpen}>
                      <DropdownMenuTrigger asChild>
                        <div className="group cursor-pointer hover:bg-neutral-50 p-2 rounded-sm -m-2 hover:border hover:border-blue-500 focus-within:border focus-within:border-blue-500 transition-colors">
                          <div className="flex items-center space-x-2">
                            {freshTicket.assignee ? (
                              <>
                                <Avatar className="w-6 h-6">
                                  <AvatarImage src={freshTicket.assignee?.avatar || undefined} />
                                  <AvatarFallback className="text-white text-xs font-medium bg-purple-500">
                                    {freshTicket.assignee?.initials}
                                  </AvatarFallback>
                                </Avatar>
                                <span className="text-text-primary text-sm">{freshTicket.assignee?.name}</span>
                              </>
                            ) : (
                              <span className="text-text-secondary text-sm">Unassigned</span>
                            )}
                            <ChevronDown className="w-3 h-3 opacity-0 group-hover:opacity-50" />
                          </div>
                        </div>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent className="bg-white border border-gray-200 shadow-lg min-w-[200px]">
                        <div className="p-2">
                          <Input
                            placeholder="Search assignee"
                            className="bg-transparent border-none text-text-primary rounded-sm w-full focus:ring-0 focus:outline-none"
                          />
                        </div>
                        <DropdownMenuSeparator className="my-1 bg-gray-300" />
                        <div className="max-h-52 overflow-y-auto">
                          {state.jiraState.users.map((user) => (
                            <DropdownMenuItem
                              key={user.id}
                              className="text-text-primary hover:bg-neutral-50"
                              onClick={() => {
                                updateTicket({ assignee: user });
                                setAssigneeOpen(false);
                              }}
                            >
                              <div className="flex items-center space-x-2">
                                <Avatar className="w-6 h-6">
                                  <AvatarImage src={user.avatar || undefined} />
                                  <AvatarFallback className="text-white text-xs font-medium bg-purple-500">
                                    {user.initials}
                                  </AvatarFallback>
                                </Avatar>
                                <div className="flex flex-col">
                                  <span>{user.name}</span>
                                </div>
                              </div>
                            </DropdownMenuItem>
                          ))}
                        </div>
                        <DropdownMenuSeparator className="my-1 bg-gray-300" />
                        <DropdownMenuItem
                          className="text-text-primary hover:bg-neutral-50"
                          onClick={() => {
                            updateTicket({ assignee: undefined });
                            setAssigneeOpen(false);
                          }}
                        >
                          <div className="flex items-center space-x-2">
                            <span className="w-6 h-6 bg-neutral-200 rounded-full flex items-center justify-center">
                              <span className="text-neutral-600 text-xs">👤</span>
                            </span>
                            <span>Unassigned</span>
                          </div>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
                
                {/* Priority */}
                <div className="flex items-start py-3 group">
                  <div className="flex items-center space-x-2 min-w-[140px]">
                    <label className="text-sm font-medium text-text-primary">Priority</label>
                  </div>
                  <div className="flex-1 ml-6">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <div className="group cursor-pointer hover:bg-neutral-50 p-2 rounded-sm -m-2 hover:border hover:border-blue-500 focus-within:border focus-within:border-blue-500 transition-colors">
                          <div className="flex items-center space-x-2">
                            {freshTicket.priority ? (
                              <>
                                <span className={
                                  freshTicket.priority === "Highest" || freshTicket.priority === "High" ? "text-red-500" :
                                  freshTicket.priority === "Medium" ? "text-orange-500" : "text-blue-500"
                                }>
                                  {freshTicket.priority === "Highest" ? <ChevronsUp className="w-3 h-3 text-red-600" /> :
                                   freshTicket.priority === "High" ? <ChevronUp className="w-3 h-3 text-red-600" /> :
                                   freshTicket.priority === "Medium" ? <Equal className="w-3 h-3 text-orange-500" /> :
                                   freshTicket.priority === "Low" ? <ChevronDown className="w-3 h-3 text-blue-600" /> :
                                   <ChevronsDown className="w-3 h-3 text-blue-600" />}
                                </span>
                                <span className="text-text-primary text-sm">{freshTicket.priority}</span>
                              </>
                            ) : (
                              <span className="text-text-primary text-sm">None</span>
                            )}
                            <ChevronDown className="w-3 h-3 opacity-0 group-hover:opacity-50" />
                          </div>
                        </div>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent className="bg-white border border-gray-200 shadow-lg min-w-[200px]">
                        <DropdownMenuItem className="text-text-primary hover:bg-neutral-50" onClick={() => updateTicket({ priority: TicketPriority.Highest })}>
                          <div className="flex items-center space-x-2">
                            <ChevronsUp className="w-3 h-3 text-red-600" />
                            <span>Highest</span>
                          </div>
                        </DropdownMenuItem>
                        <DropdownMenuItem className="text-text-primary hover:bg-neutral-50" onClick={() => updateTicket({ priority: TicketPriority.High })}>
                          <div className="flex items-center space-x-2">
                            <ChevronUp className="w-3 h-3 text-red-600" />
                            <span>High</span>
                          </div>
                        </DropdownMenuItem>
                        <DropdownMenuItem className="text-text-primary hover:bg-neutral-50" onClick={() => updateTicket({ priority: TicketPriority.Medium })}>
                          <div className="flex items-center space-x-2">
                            <Equal className="w-3 h-3 text-orange-600" />
                            <span>Medium</span>
                          </div>
                        </DropdownMenuItem>
                        <DropdownMenuItem className="text-text-primary hover:bg-neutral-50" onClick={() => updateTicket({ priority: TicketPriority.Low })}>
                          <div className="flex items-center space-x-2">
                            <ChevronDown className="w-3 h-3 text-blue-600" />
                            <span>Low</span>
                          </div>
                        </DropdownMenuItem>
                        <DropdownMenuItem className="text-text-primary hover:bg-neutral-50" onClick={() => updateTicket({ priority: TicketPriority.Lowest })}>
                          <div className="flex items-center space-x-2">
                            <ChevronsDown className="w-3 h-3 text-blue-600" />
                            <span>Lowest</span>
                          </div>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
                
                {/* Labels */}
                <div className="flex items-start py-3 group">
                  <div className="flex items-center space-x-2 min-w-[140px]">
                    <label className="text-sm font-medium text-text-primary">Labels</label>
                  </div>
                  <div className="flex-1 ml-6">
                    <DropdownMenu open={labelsOpen} onOpenChange={setLabelsOpen}>
                      <DropdownMenuTrigger asChild>
                        <div className="group cursor-pointer hover:bg-neutral-50 p-2 rounded-sm -m-2 hover:border hover:border-blue-500 focus-within:border focus-within:border-blue-500 transition-colors">
                          <div className="flex items-center space-x-2">
                            {freshTicket.labels && freshTicket.labels.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {freshTicket.labels.map((label: any, index: number) => {
                                  const labelName = typeof label === 'string' ? label : label.name;
                                  return (
                                    <Badge 
                                      key={index} 
                                      variant="secondary" 
                                      className="bg-neutral-200 text-neutral-700 rounded-sm text-xs group/label relative pr-5"
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      {labelName}
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleRemoveLabel(labelName);
                                        }}
                                        className="absolute right-1 top-1/2 -translate-y-1/2 hover:text-red-500 opacity-0 group-hover/label:opacity-100 transition-opacity"
                                      >
                                        <X className="w-3 h-3" />
                                      </button>
                                    </Badge>
                                  );
                                })}
                              </div>
                            ) : (
                              <span className="text-text-primary text-sm">None</span>
                            )}
                            <ChevronDown className="w-3 h-3 opacity-0 group-hover:opacity-50" />
                          </div>
                        </div>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent className="bg-white border border-gray-200 shadow-lg min-w-[200px]">
                        <div className="p-2">
                          <Input
                            value={labelSearchValue}
                            onChange={(e) => setLabelSearchValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && labelSearchValue.trim()) {
                                handleAddLabel(labelSearchValue.trim());
                              } else if (e.key !== 'Escape' && e.key !== 'Tab') {
                                e.stopPropagation();
                              }
                            }}
                            placeholder="Add or search labels"
                            className="bg-transparent border-none text-text-primary rounded-sm w-full focus:ring-0 focus:outline-none"
                            autoFocus
                          />
                        </div>
                        <DropdownMenuSeparator className="my-1 bg-gray-300" />
                        <div className="max-h-52 overflow-y-auto">
                          {['frontend', 'backend', 'bug', 'enhancement', 'urgent', 'documentation']
                            .filter(label => {
                              const currentLabels = freshTicket.labels?.map(l => typeof l === 'string' ? l : l.name) || [];
                              return !currentLabels.includes(label) && label.toLowerCase().includes(labelSearchValue.toLowerCase());
                            })
                            .map((label) => (
                              <DropdownMenuItem
                                key={label}
                                className="text-text-primary hover:bg-neutral-50"
                                onClick={() => handleAddLabel(label)}
                              >
                                {label}
                              </DropdownMenuItem>
                            ))}
                          {labelSearchValue.trim() && !['frontend', 'backend', 'bug', 'enhancement', 'urgent', 'documentation'].includes(labelSearchValue.trim()) && (
                            <DropdownMenuItem
                              className="text-text-primary hover:bg-neutral-50"
                              onClick={() => handleAddLabel(labelSearchValue.trim())}
                            >
                              Create "{labelSearchValue.trim()}"
                            </DropdownMenuItem>
                          )}
                        </div>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
                
                {/* Due Date */}
                <div className="flex items-start py-3 group">
                  <div className="flex items-center space-x-2 min-w-[140px]">
                    <label className="text-sm font-medium text-text-primary">Due date</label>
                  </div>
                  <div className="flex-1 ml-6">
                    <Popover open={dueDateOpen} onOpenChange={setDueDateOpen}>
                      <PopoverTrigger asChild>
                        <div className="group cursor-pointer hover:bg-neutral-50 p-2 rounded-sm -m-2">
                          <div className="flex items-center space-x-2">
                            <CalendarIcon className="w-4 h-4 text-text-secondary" />
                            <span className="text-text-primary text-sm">
                              {dueDate ? format(dueDate, "MMM dd, yyyy") : "None"}
                            </span>
                            <Edit className="w-3 h-3 opacity-0 group-hover:opacity-50" />
                          </div>
                        </div>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={dueDate}
                          onSelect={(date) => {
                            setDueDate(date);
                            updateTicket({ dueDate: date?.toISOString() });
                            setDueDateOpen(false);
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
                                updateTicket({ dueDate: undefined });
                                setDueDateOpen(false);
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
                
                {/* Start Date */}
                <div className="flex items-start py-3 group">
                  <div className="flex items-center space-x-2 min-w-[140px]">
                    <label className="text-sm font-medium text-text-primary">Start date</label>
                  </div>
                  <div className="flex-1 ml-6">
                    <Popover open={startDateOpen} onOpenChange={setStartDateOpen}>
                      <PopoverTrigger asChild>
                        <div className="group cursor-pointer hover:bg-neutral-50 p-2 rounded-sm -m-2">
                          <div className="flex items-center space-x-2">
                            <CalendarIcon className="w-4 h-4 text-text-secondary" />
                            <span className="text-text-primary text-sm">
                              {startDate ? format(startDate, "MMM dd, yyyy") : "None"}
                            </span>
                            <Edit className="w-3 h-3 opacity-0 group-hover:opacity-50" />
                          </div>
                        </div>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={startDate}
                          onSelect={(date) => {
                            setStartDate(date);
                            updateTicket({ startDate: date?.toISOString() });
                            setStartDateOpen(false);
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
                                updateTicket({ startDate: undefined });
                                setStartDateOpen(false);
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
                
                {/* Team */}
                <div className="flex items-start py-3 group">
                  <div className="flex items-center space-x-2 min-w-[140px]">
                    <label className="text-sm font-medium text-text-primary">Team</label>
                  </div>
                  <div className="flex-1 ml-6">
                    <Select 
                      value={(() => {
                        const teamValue = freshTicket.teams?.[0];
                        if (!teamValue) return 'none';
                        // If it's already a team name, return it
                        if (typeof teamValue === 'string') {
                          // Check if it's an ID or a name
                          const teamById = state.jiraState.teams.find(t => t.id === teamValue);
                          if (teamById) return teamById.name;
                          return teamValue;
                        }
                        // If it's a team object, return the name
                        return (teamValue as any)?.name || 'none';
                      })()} 
                      onValueChange={(value) => updateTicket({ teams: value === 'none' ? [] : [value] })}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select team" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No team</SelectItem>
                        {state.jiraState.teams.map((team) => (
                          <SelectItem key={team.id} value={team.name}>
                            {team.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                {/* Sprint */}
                <div className="flex items-start py-3 group">
                  <div className="flex items-center space-x-2 min-w-[140px]">
                    <label className="text-sm font-medium text-text-primary">Sprint</label>
                  </div>
                  <div className="flex-1 ml-6">
                    <Select 
                      value={freshTicket.sprintId || 'none'} 
                      onValueChange={(value) => updateTicket({ sprintId: value === 'none' ? undefined : value })}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select sprint" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No sprint</SelectItem>
                        {state.jiraState.sprints
                          .filter(sprint => sprint.boardId === freshTicket.boardId)
                          .map((sprint) => (
                            <SelectItem key={sprint.id} value={sprint.id}>
                              {sprint.name}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                {/* Story Point estimate */}
                <div className="flex items-start py-3 group">
                  <div className="flex items-center space-x-2 min-w-[140px]">
                    <label className="text-sm font-medium text-text-primary">Story point estimate</label>
                  </div>
                  <div className="flex-1 ml-6">
                    {showStoryPointsEdit ? (
                      <div className="flex flex-col space-y-2">
                        <Input
                          type="number"
                          value={storyPointsValue ?? ''}
                          onChange={(e) => {
                            const value = e.target.value;
                            if (value === '' || value === null) {
                              setStoryPointsValue(null);
                            } else {
                              const numValue = parseInt(value);
                              if (!isNaN(numValue) && numValue >= 0) {
                                setStoryPointsValue(numValue);
                              }
                            }
                          }}
                          className="w-full text-sm"
                          min="0"
                          autoFocus
                        />
                        <div className="flex items-center space-x-1 justify-end">
                          <button
                            onClick={async () => {
                              if (freshTicket) {
                                await updateTicket({ storyPoints: storyPointsValue ?? undefined });
                              }
                              setShowStoryPointsEdit(false);
                            }}
                            className="w-5 h-5 flex items-center justify-center text-gray-400 hover:text-green-500 bg-gray-100 hover:bg-green-100 rounded-sm"
                            title="Confirm"
                          >
                            ✓
                          </button>
                          <button
                            onClick={() => {
                              setStoryPointsValue(freshTicket.storyPoints ?? null);
                              setShowStoryPointsEdit(false);
                            }}
                            className="w-5 h-5 flex items-center justify-center text-gray-400 hover:text-red-500 bg-gray-100 hover:bg-red-100 rounded-sm"
                            title="Cancel"
                          >
                            ✗
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div
                        className="group cursor-pointer hover:bg-neutral-50 p-2 rounded-sm -m-2"
                        onClick={() => setShowStoryPointsEdit(true)}
                      >
                        <div className="flex items-center space-x-2">
                          {storyPointsValue !== null ? (
                            <span className="text-text-primary text-sm">{storyPointsValue}</span>
                          ) : (
                            <span className="text-text-secondary text-sm">None</span>
                          )}
                          <Edit className="w-3 h-3 opacity-0 group-hover:opacity-50" />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Reporter */}
                <div className="flex items-start py-3 group">
                  <div className="flex items-center space-x-2 min-w-[140px]">
                    <label className="text-sm font-medium text-text-primary">Reporter</label>
                  </div>
                  <div className="flex-1 ml-6">
                    <DropdownMenu open={reporterOpen} onOpenChange={(open) => {
                      setReporterOpen(open);
                      if (open) {
                        setReporterSearchValue("");
                        setTimeout(() => {
                          reporterInputRef.current?.focus();
                        }, 50);
                      }
                    }}>
                      <DropdownMenuTrigger asChild>
                        <div className="group cursor-pointer hover:bg-neutral-50 p-2 rounded-sm -m-2 hover:border hover:border-blue-500 focus-within:border focus-within:border-blue-500 transition-colors">
                          <div className="flex items-center space-x-2">
                            {freshTicket.reporter ? (
                              <>
                                <Avatar className="w-6 h-6">
                                  <AvatarImage src={freshTicket.reporter?.avatar || undefined} />
                                  <AvatarFallback className="text-white text-xs font-medium bg-purple-500">
                                    {freshTicket.reporter?.initials}
                                  </AvatarFallback>
                                </Avatar>
                                <span className="text-text-primary text-sm">{freshTicket.reporter?.name}</span>
                              </>
                            ) : (
                              <span className="text-text-secondary text-sm">Unassigned</span>
                            )}
                            <ChevronDown className="w-3 h-3 opacity-0 group-hover:opacity-50" />
                          </div>
                        </div>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent className="bg-white border border-gray-200 shadow-lg min-w-[200px]">
                        <div className="p-2">
                          <Input
                            ref={reporterInputRef}
                            value={reporterSearchValue}
                            onChange={(e) => setReporterSearchValue(e.target.value)}
                            placeholder="Search reporter"
                            className="bg-transparent border-none text-text-primary rounded-sm w-full focus:ring-0 focus:outline-none"
                            autoFocus
                            onKeyDown={(e) => {
                              if (e.key !== 'Escape' && e.key !== 'Tab') {
                                e.stopPropagation();
                              }
                            }}
                          />
                        </div>
                        <DropdownMenuSeparator className="my-1 bg-gray-300" />
                        <div className="max-h-52 overflow-y-auto">
                          {state.jiraState.users
                            .filter((user: User) => user.name.toLowerCase().includes(reporterSearchValue.toLowerCase()))
                            .map((user: User) => (
                              <DropdownMenuItem
                                key={user.id}
                                className="text-text-primary hover:bg-neutral-50"
                                onClick={() => handleReporterChange(user)}
                              >
                                <div className="flex items-center space-x-2">
                                  <Avatar className="w-6 h-6">
                                    <AvatarImage src={user.avatar || undefined} />
                                    <AvatarFallback className="bg-purple-500 text-white text-xs font-medium">
                                      {user.initials}
                                    </AvatarFallback>
                                  </Avatar>
                                  <div className="flex flex-col">
                                    <span>{user.name}</span>
                                  </div>
                                </div>
                              </DropdownMenuItem>
                            ))}
                        </div>
                        <DropdownMenuSeparator className="my-1 bg-gray-300" />
                        <DropdownMenuItem
                          className="text-text-primary hover:bg-neutral-50"
                          onClick={() => handleReporterChange(null)}
                        >
                          <div className="flex items-center space-x-2">
                            <span className="w-6 h-6 bg-neutral-200 rounded-full flex items-center justify-center">
                              <span className="text-neutral-600 text-xs">👤</span>
                            </span>
                            <span>Unassigned</span>
                          </div>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>

        {/* Activity Section */}
        <div >
          <Label className="text-sm font-semibold text-gray-700 mb-3 block">Activity</Label>
          
          {/* Tab Navigation */}
          <div className="border border-border-primary rounded-md mb-4 w-fit">
            <nav className="flex space-x-1 px-1 py-1">
              <button
                className={cn(
                  "px-3 py-1 text-sm font-medium text-center transition-colors rounded-md whitespace-nowrap",
                  activeActivityTab === 'comments'
                    ? "text-blue-600 border border-blue-600 bg-blue-50"
                    : "text-gray-700 hover:text-gray-900 border border-transparent"
                )}
                onClick={() => setActiveActivityTab('comments')}
              >
                Comments
              </button>
              <button
                className={cn(
                  "px-3 py-1 text-sm font-medium text-center transition-colors rounded-md whitespace-nowrap",
                  activeActivityTab === 'worklog'
                    ? "text-blue-600 border border-blue-600 bg-blue-50"
                    : "text-gray-700 hover:text-gray-900 border border-transparent"
                )}
                onClick={() => setActiveActivityTab('worklog')}
              >
                Log Work
              </button>
              <button
                className={cn(
                  "px-3 py-1 text-sm font-medium text-center transition-colors rounded-md whitespace-nowrap",
                  activeActivityTab === 'history'
                    ? "text-blue-600 border border-blue-600 bg-blue-50"
                    : "text-gray-700 hover:text-gray-900 border border-transparent"
                )}
                onClick={() => setActiveActivityTab('history')}
              >
                History
              </button>
            </nav>
          </div>

          {/* Tab Content - Each tab has its own scrollable area */}
          <div className="pb-80 pt-2">
            {/* Comments Tab */}
            {activeActivityTab === 'comments' && (
              <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2">
                {/* Add Comment Form */}
                <div className="space-y-4">
                  <div className="flex items-start space-x-3">
                    <div className="flex-1 space-y-2">
                      <MentionTextarea
                        value={newComment}
                        onChange={setNewComment}
                        placeholder="Add a comment..."
                        className="min-h-[80px] resize-none w-full"
                      />
                      <div className="flex justify-end space-x-2">
                        <Button variant="ghost" size="sm" onClick={() => setNewComment("")}>
                          Cancel
                        </Button>
                        <Button size="sm" onClick={handleAddComment} disabled={!newComment.trim() || isAddingComment}>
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
                ) : comments.filter(c => c.ticketId === freshTicket.id && !c.isDeleted).length > 0 ? (
                  <div className="space-y-4 max-w-full">
                    {comments
                      .filter(c => c.ticketId === freshTicket.id && !c.isDeleted)
                      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                      .map((comment) => (
                      <div key={comment.id} className="flex items-start space-x-3 max-w-full">
                        <Avatar className="w-8 h-8 flex-shrink-0">
                          <AvatarImage src={comment.author.avatar || undefined} />
                          <AvatarFallback className="bg-neutral-200 text-neutral-700 text-xs">
                            {comment.author.initials}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 space-y-2 min-w-0">
                          {editingCommentId === comment.id ? (
                            <div className="space-y-2">
                              <MentionTextarea
                                value={editingCommentContent}
                                onChange={setEditingCommentContent}
                                placeholder="Edit your comment..."
                                className="min-h-[40px] resize-none w-full"
                              />
                              <div className="flex justify-end space-x-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    setEditingCommentId(null);
                                    setEditingCommentContent('');
                                  }}
                                  disabled={isUpdatingComment}
                                >
                                  Cancel
                                </Button>
                                <Button
                                  size="sm"
                                  onClick={handleSaveCommentEdit}
                                  disabled={!editingCommentContent.trim() || isUpdatingComment}
                                >
                                  {isUpdatingComment ? "Saving..." : "Save"}
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <div className="group">
                              <div className="bg-neutral-50 rounded-lg p-3 max-w-full overflow-hidden">
                                <p className="text-text-primary text-sm break-words whitespace-pre-wrap">{comment.content}</p>
                              </div>
                              <div className="flex items-center justify-between mt-2">
                                <div className="flex items-center space-x-2">
                                  <span className="text-text-secondary text-xs font-medium">
                                    {comment.author.name}
                                  </span>
                                  <span className="text-text-secondary text-xs">
                                    {format(new Date(comment.createdAt), "MMM d, yyyy h:mm a")}
                                  </span>
                                </div>
                                <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleEditComment(comment.id, comment.content)}
                                    className="h-6 w-6 p-0"
                                    disabled={isUpdatingComment || isDeletingComment}
                                  >
                                    <Edit className="w-3 h-3" />
                                  </Button>
                                  <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-6 w-6 p-0"
                                        disabled={isUpdatingComment || isDeletingComment}
                                      >
                                        <MoreHorizontal className="w-3 h-3" />
                                      </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                      <DropdownMenuItem
                                        onClick={() => handleDeleteComment(comment.id)}
                                        className="text-red-600 focus:text-red-600"
                                        disabled={isDeletingComment}
                                      >
                                        <Trash2 className="w-4 h-4 mr-2" />
                                        {isDeletingComment ? "Deleting..." : "Delete"}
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

          {/* History Tab */}
          {activeActivityTab === 'history' && (
            <div className="max-h-[600px] overflow-y-auto overflow-x-hidden pr-2 max-w-full">
              <TicketHistory 
                history={state.jiraState.history
                  .filter(h => {
                    if ((h.ticket as any)?.id !== freshTicket.id) return false;
                    // Filter to last 7 days
                    const sevenDaysAgo = new Date();
                    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
                    return new Date(h.createdAt) >= sevenDaysAgo;
                  })
                  .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                } 
              />
            </div>
          )}

          {/* Work Log Tab */}
          {activeActivityTab === 'worklog' && (
            <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2">
              {/* Show Log Work Button only when no work logs exist */}
              {state.jiraState.workLogs.filter(w => (w.ticket as any)?.id === freshTicket.id).length === 0 && (
                <div className="mb-6 p-4 bg-neutral-50 rounded-lg border border-neutral-200">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-sm font-medium text-text-primary">
                      LOG WORK
                    </h4>
                    <Button
                      size="sm"
                      className="bg-blue-600 hover:bg-blue-700 text-white rounded-md px-4 py-2"
                      onClick={() => setShowTimeTrackingModal(true)}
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

              {/* Work Log List */}
              <div className="space-y-3">
                {state.jiraState.workLogs
                  .filter(w => (w.ticket as any)?.id === freshTicket.id)
                  .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                  .map((log) => (
                    <div key={log.id} className="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg">
                      <Avatar className="w-8 h-8">
                        <AvatarImage src={log.author.avatar || undefined} />
                        <AvatarFallback className="text-xs bg-blue-500 text-white">
                          {log.author.initials}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm text-gray-700">
                          <span className="font-medium">{log.author.name}</span>
                          <span> logged {log.timeSpent}</span>
                        </div>
                        <div className="text-xs text-gray-500 mt-1">
                          {formatDistanceToNow(new Date(log.createdAt), { addSuffix: true })}
                        </div>
                        {log.workDescription && (
                          <p className="text-sm text-gray-700 mt-2">{log.workDescription}</p>
                        )}
                        {log.timeRemaining && (
                          <p className="text-xs text-gray-500 mt-1">
                            Time remaining: {log.timeRemaining}
                          </p>
                        )}
                        <div className="flex items-center space-x-2 mt-2">
                          <button
                            onClick={() => handleEditWorkLog(log)}
                            className="text-xs text-blue-600 hover:text-blue-800"
                          >
                            Edit
                          </button>
                          <span className="text-gray-400">•</span>
                          <button
                            onClick={() => handleDeleteWorkLog(log.id)}
                            className="text-xs text-red-600 hover:text-red-800"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                {state.jiraState.workLogs.filter(w => (w.ticket as any)?.id === freshTicket.id).length === 0 && (
                  <p className="text-sm text-gray-400 text-center py-8">No work logged yet</p>
                )}
              </div>
            </div>
          )}
          </div>
          {/* End of scrollable Activity content */}
        </div>
      </div>
      </div>

      {/* Subtask Delete Confirmation Dialog */}
    <Dialog open={showDeleteSubtaskDialog} onOpenChange={setShowDeleteSubtaskDialog}>
      <DialogContent className="sm:max-w-md z-[9999] bg-white border-2 border-gray-200 shadow-2xl">
        <DialogTitle className="flex items-center space-x-2 text-gray-900 font-semibold">
          <div className="w-6 h-6 bg-red-100 rounded-full flex items-center justify-center">
            <AlertTriangle className="w-4 h-4 text-red-600" />
          </div>
          <span>Delete subtask?</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowDeleteSubtaskDialog(false)}
            className="ml-auto h-6 w-6 p-0"
          >
            <X className="w-4 h-4" />
          </Button>
        </DialogTitle>
        
        <div className="space-y-4 pt-4">
          <div className="text-sm text-gray-600">
            This action cannot be undone. The subtask will be permanently deleted.
          </div>
          
          <div className="space-y-2">
            <p className="text-sm font-medium text-gray-900">
              Type <span className="font-bold">delete</span> to continue
            </p>
            <Input
              value={subtaskDeleteConfirmation}
              onChange={(e) => setSubtaskDeleteConfirmation(e.target.value)}
              placeholder="Type 'delete' here..."
              className="w-full"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && subtaskDeleteConfirmation === 'delete') {
                  confirmDeleteSubtask();
                }
              }}
            />
          </div>
          
          <div className="flex justify-end space-x-2 pt-4">
            <Button
              variant="outline"
              onClick={() => {
                setShowDeleteSubtaskDialog(false);
                setSubtaskDeleteConfirmation('');
              }}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDeleteSubtask}
              disabled={subtaskDeleteConfirmation !== 'delete'}
            >
              Delete Subtask
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>

    {/* Time Tracking Modal */}
    <TimeTrackingModal
      isOpen={showTimeTrackingModal}
      onClose={() => {
        setShowTimeTrackingModal(false);
        setEditingWorkLog(null);
        setLastLoggedWork(undefined);
      }}
      onSave={handleTimeTrackingSave}
      ticketTitle={freshTicket?.title}
      currentTimeSpent={freshTicket?.timeSpent}
      currentTimeEstimate={freshTicket?.timeEstimate}
      lastLoggedWork={lastLoggedWork}
    />
    </>
  );
}
