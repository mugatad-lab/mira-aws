'use client';

import { useState, useEffect, useRef } from 'react';
import { type Ticket, type User, TicketType, TicketPriority, StatusCategory } from '@/hooks/types';
import { useAppState } from '@/hooks/use-app-state';
import { Button } from '@/components/ui/button';
import { X, MoreHorizontal, CheckSquare, MessageSquare, AlertTriangle, Plus, XCircle, Pencil, ChevronDown, Settings, ChevronUp, GitBranch, GitCommit, User as UserIcon, Loader2, Edit, CheckCircle, Star, ChevronsUp, Equal, ChevronsDown, Check, Search, BookOpen, Zap, Bug, Target, Tags, PlusSquare } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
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
  
  // All useRef hooks
  const titleTimerRef = useRef<NodeJS.Timeout | null>(null);
  const descriptionTimerRef = useRef<NodeJS.Timeout | null>(null);
  
  // App state dispatch for reducer-based updates
  const { state, dispatch } = useAppState();
  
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
    if (ticket) {
      setLocalTitle(ticket.title);
      setLocalDescription(ticket.description || '');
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
  }, [ticket]);

  // Load subtasks when ticket changes
  useEffect(() => {
    if (ticket) {
      // Get all tickets that have this ticket as their parent (subtasks)
      const subtaskTickets = state.jiraState.tickets.filter(t => 
        t.parentId === ticket.id && t.type === TicketType.Subtask
      );
      setSubtasks(subtaskTickets);
    }
  }, [state.jiraState.tickets, ticket]);
  
  // Update the date state when ticket changes
  useEffect(() => {
    if (ticket?.dueDate) {
      setDate(new Date(ticket.dueDate));
    } else {
      setDate(undefined);
    }
  }, [ticket?.dueDate]);
  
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

  const handleAddLabel = () => {
    if (!newLabel.trim()) return;
    
    const newLabelObj = { 
      id: Date.now().toString(), 
      name: newLabel.trim(), 
      color: '#0066cc' as `#${string}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    const updatedLabels = [...(ticket.labels || []), newLabelObj];
    onUpdate({
      id: ticket.id,
      labels: updatedLabels
    });
    dispatch({ type: 'UPDATE_TICKET', payload: { ...(ticket as any), labels: updatedLabels } as any });
    setNewLabel('');
  };

  const handleRemoveLabel = (labelToRemove: string) => {
    const updatedLabels = (ticket.labels || []).filter(label => 
      typeof label === 'string' ? label !== labelToRemove : label.name !== labelToRemove
    );
    onUpdate({
      id: ticket.id,
      labels: updatedLabels
    });
    dispatch({ type: 'UPDATE_TICKET', payload: { ...(ticket as any), labels: updatedLabels } as any });
  };
  
 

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
      onUpdate({ id: ticket.id, status });
      dispatch({ type: 'CHANGE_TICKET_STATUS', payload: { ticketId: ticket.id, status } as any });
    } catch (e) {
      console.error('Failed to update status', e);
    }
  };

  const handleTitleChange = (value: string) => {
    setLocalTitle(value);
    if (titleTimerRef.current) clearTimeout(titleTimerRef.current);
    titleTimerRef.current = setTimeout(async () => {
      // Only call onUpdate - this will trigger handleTicketUpdate in backlog which handles history tracking
      onUpdate({ id: ticket.id, title: value });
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
    // Only call onUpdate - this will trigger handleTicketUpdate in backlog which handles history tracking
    onUpdate({ id: ticket.id, description: value });
  };

  const handleAssignToMe = async () => {
    // Simple demo: assign to a placeholder current user
    const me: User = state.jiraState.currentUser;
    onUpdate({ id: ticket.id, assignee: me });
    dispatch({ type: 'ASSIGN_TICKET', payload: { ticketId: ticket.id, assignee: me } as any });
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
      <div className="w-[450px] h-full bg-white border-l border-border-primary flex flex-col flex-shrink-0 shadow-sm">
      <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-white">
        <div className="flex items-center gap-3">
          {getTypeIcon(ticket.type)}
          <span className="text-sm text-gray-500 font-medium">{ticket.id}</span>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0 hover:bg-gray-100" onClick={onClose}><X className="w-4 h-4 text-gray-500" /></Button>
        </div>
      </div>
      <div className="flex-1 px-6 py-6 overflow-y-auto space-y-8 bg-white">
        {/* Type indicator */}
        <div className="flex items-center gap-2">
          <div className="flex-shrink-0">
            {getTypeIcon(ticket.type)}
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="text-xs capitalize">
                {ticket.type} <ChevronDown className="ml-1 w-3 h-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={() => onUpdate({ id: ticket.id, type: TicketType.Task     })}>
                <CheckSquare className="w-4 h-4 text-blue-500 mr-2" /> Task
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onUpdate({ id: ticket.id, type: TicketType.Story })}>
                <MessageSquare className="w-4 h-4 text-green-500 mr-2" /> Story
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onUpdate({ id: ticket.id, type: TicketType.Bug })}>
                <AlertTriangle className="w-4 h-4 text-red-500 mr-2" /> Bug
              </DropdownMenuItem>
              
              <DropdownMenuItem onClick={() => onUpdate({ id: ticket.id, type: TicketType.Request })}>
                <CheckCircle className="w-4 h-4 text-yellow-500 mr-2" /> Request
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onUpdate({ id: ticket.id, type: TicketType.Feature })}>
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
            value={ticket.status} 
            onValueChange={(value) => handleStatusChange(value as Ticket['status'])}
            disabled={isUpdatingStatus}
          >
            <SelectTrigger className="border-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 h-10">
              <div className="flex items-center">
                {isUpdatingStatus && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                <SelectValue placeholder="Select status">
                  <div className={`px-2 py-1 rounded-sm text-sm font-medium ${getStatusColor(ticket.status)}`}>
                    {getStatusText(ticket.status)}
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

        {/* Linked Work Items */}
        {ticket.linkedWorkItems && ticket.linkedWorkItems.length > 0 && (
          <div>
            <Label className="text-sm font-semibold text-gray-700 mb-3 block">Linked work items</Label>
            <div className="space-y-2">
              {ticket.linkedWorkItems.map((link, index) => {
                // Find the linked ticket
                const linkedTicket = state.jiraState.tickets.find(t => 
                  t.id === link.targetTicketId || t.id === link.sourceTicketId
                );
                const isClone = link.comment?.includes('cloned') || link.comment?.includes('Clone');
                const displayText = link.comment || 'relates to';
                
                if (!linkedTicket) return null;
                
                return (
                  <div key={index} className="border border-gray-200 rounded-md p-3 hover:bg-gray-50">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-5 h-5 rounded-sm bg-green-100 text-green-700 flex items-center justify-center text-[10px] font-bold">
                          {linkedTicket.type?.toString()?.charAt(0).toUpperCase()}
                        </div>
                        <div>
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
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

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

            {/* Table */}
            <div className="border border-gray-200 rounded-md">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Work</th>
                    <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Priority</th>
                    <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Assignee</th>
                    <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">Status</th>
                    <th className="w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 bg-white">
                  {subtasks.map((subtask) => (
                    <tr key={subtask.id} className="hover:bg-gray-50">
                      {/* Work */}
                      <td className="px-4 py-3">
                        {editingSubtaskId === subtask.id && editingSubtaskField === 'title' ? (
                          <Input
                            value={subtaskEditValue}
                            onChange={(e) => setSubtaskEditValue(e.target.value)}
                            className="text-sm"
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                handleSaveSubtaskEdit();
                              } else if (e.key === 'Escape') {
                                handleCancelSubtaskEdit();
                              }
                            }}
                            onBlur={handleSaveSubtaskEdit}
                            autoFocus
                          />
                        ) : (
                          <button
                            onClick={() => handleEditSubtask(subtask, 'title')}
                            className="text-sm text-gray-900 hover:text-blue-600 text-left"
                          >
                            {subtask.id} {subtask.title}
                          </button>
                        )}
                      </td>

                      {/* Priority */}
                      <td className="px-4 py-3">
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
                      <td className="px-4 py-3">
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
                      <td className="px-4 py-3">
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

        {/* Assignee */}
        <div>
          <Label className="text-sm font-semibold text-text-secondary">Assignee</Label>
          <div className="mt-1">
            <Popover open={assigneeOpen} onOpenChange={setAssigneeOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={assigneeOpen}
                  className="w-full justify-between"
                >
                  <div className="flex items-center gap-2">
                    <Avatar className="w-6 h-6">
                      <AvatarImage src={ticket.assignee?.avatar} />
                      <AvatarFallback>{ticket.assignee?.initials}</AvatarFallback>
                    </Avatar>
                    <span>{ticket.assignee?.name || "Unassigned"}</span>
                  </div>
                  <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-full p-0" align="start">
                <Command>
                  <CommandGroup className="p-0">
                    {/* Search Input */}
                    <div className="p-2 border-b">
                      <CommandInput 
                        placeholder="Search assignees..." 
                        className="h-9 text-left"
                      />
                    </div>
                    
                    {/* Assignee List */}
                    <CommandList className="max-h-[200px] overflow-y-auto">
                      <CommandEmpty className="py-6 text-left text-sm text-gray-500 px-3">
                        No assignee found.
                      </CommandEmpty>
                      
                      {/* Unassigned Option */}
                      <CommandItem
                        key="unassigned"
                        value="unassigned"
                        onSelect={() => {
                          onUpdate({
                            id: ticket.id,
                            assignee: undefined
                          });
                          dispatch({ type: 'ASSIGN_TICKET', payload: { ticketId: ticket.id, assignee: undefined } as any });
                          setAssigneeOpen(false);
                        }}
                        className="px-3 py-2 cursor-pointer hover:bg-gray-50 justify-start text-left"
                      >
                        <div className="flex items-center gap-2 w-full justify-start">
                          <Avatar className="w-6 h-6">
                            <AvatarFallback className="text-xs bg-gray-200 text-gray-600">
                              U
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-sm text-left">Unassigned</span>
                        </div>
                      </CommandItem>
                      
                      {/* User List */}
                      {state.jiraState.users.map((user) => (
                        <CommandItem
                          key={user.id}
                          value={user.name}
                          onSelect={() => {
                            handleAssigneeChange(user.name);
                            setAssigneeOpen(false);
                          }}
                          className="px-3 py-2 cursor-pointer hover:bg-gray-50 justify-start text-left"
                        >
                          <div className="flex items-center gap-2 w-full justify-start">
                            <Avatar className="w-6 h-6">
                              <AvatarImage src={user.avatar} />
                              <AvatarFallback className="text-xs">
                                {user.initials}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex-1 text-left">
                              <div className="text-sm font-medium text-left">{user.name}</div>
                              <div className="text-xs text-gray-500 text-left">{user.email}</div>
                            </div>
                          </div>
                        </CommandItem>
                      ))}
                    </CommandList>
                  </CommandGroup>
                </Command>
              </PopoverContent>
            </Popover>
          </div>
        </div>

        {/* Priority */}
        <div>
          <Label className="text-sm font-semibold text-text-secondary">Priority</Label>
          <div className="mt-1">
            <Select 
              value={ticket.priority} 
              onValueChange={(value) => onUpdate({ id: ticket.id, priority: value as any })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="High">High</SelectItem>
                <SelectItem value="Medium">Medium</SelectItem>
                <SelectItem value="Low">Low</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Details Accordion */}
        <div>
          <Accordion type="single" collapsible defaultValue="details" className="w-full">
            <AccordionItem value="details" className="border-none">
              <AccordionTrigger className="flex items-center gap-2 p-0 text-left hover:no-underline hover:text-gray-700">
                <Settings className="w-5 h-5 text-gray-600" />
                <span className="text-lg font-semibold text-gray-800">Details</span>
              </AccordionTrigger>
              <AccordionContent className="space-y-5 pt-6 bg-gray-50 rounded-lg p-4 mt-4">
                
                {/* Assignee */}
                <div className="flex justify-between items-start">
                  <span className="text-sm font-medium text-gray-600 min-w-[80px]">Assignee</span>
                  <div className="flex-1 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <UserIcon className="w-4 h-4 text-gray-400" />
                      <span className="text-sm">{ticket.assignee?.name || 'Unassigned'}</span>
                    </div>
                    <Button 
                      variant="link" 
                      className="h-auto p-0 text-blue-600 text-sm hover:underline"
                      onClick={handleAssignToMe}
                    >
                      Assign to me
                    </Button>
                  </div>
                </div>

        {/* Labels */}
        <div>
          <div className="flex items-center justify-between">
            <Label className="text-sm font-semibold text-text-secondary">Labels</Label>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => setEditingLabels(!editingLabels)}
              className="h-6 w-6 p-0"
            >
              {editingLabels ? <X className="w-4 h-4" /> : <Pencil className="w-4 h-4" />}
            </Button>
          </div>
          
          <div className="mt-2">
            {editingLabels ? (
              <div className="space-y-2">
                <div className="flex gap-2">
                  <Input 
                    value={newLabel} 
                    onChange={(e) => setNewLabel(e.target.value)} 
                    placeholder="Add new label" 
                    className="flex-1"
                  />
                  <Button onClick={handleAddLabel} size="sm">Add</Button>
                </div>
                <div className="flex flex-wrap gap-1">
                  {ticket.labels?.map((label) => (
                    <div key={typeof label === 'string' ? label : label.id} className="flex items-center bg-neutral-100 rounded-md px-2 py-1">
                      <span className="text-xs">{typeof label === 'string' ? label : label.name}</span>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => handleRemoveLabel(typeof label === 'string' ? label : label.name)} 
                        className="h-4 w-4 p-0 ml-1"
                      >
                        <XCircle className="w-3 h-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-1">
                {ticket.labels?.map((label) => (
                  <Badge 
                    key={typeof label === 'string' ? label : label.id} 
                    variant={"secondary"}
                  >
                    {typeof label === 'string' ? label : label.name}
                  </Badge>
                ))}
                {(!ticket.labels || ticket.labels.length === 0) && (
                  <span className="text-sm text-text-tertiary">No labels</span>
                )}
              </div>
            )}
          </div>
        </div>
        
        {/* Story Points (optional) */}
        {ticket.type === TicketType.Story && (
          <div>
            <Label className="text-sm font-semibold text-text-secondary">Story Points</Label>
            <div className="mt-1">
              <Input
                type="number"
                value={(ticket as any).points || 0}
                onChange={(e) => onUpdate({ id: ticket.id, points: parseInt(e.target.value) || 0 } as any)}
                min={0}
                max={100}
              />
            </div>
          </div>
        )}
              </AccordionContent>
            </AccordionItem>
          </Accordion>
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
    </>
  );
}
