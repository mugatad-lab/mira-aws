'use client';

import { type DragEvent, useState, useRef } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
    DropdownMenuSub,
    DropdownMenuSubTrigger,
    DropdownMenuSubContent,
    DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import {
    Dialog,
    DialogContent,
    DialogTitle,
} from '@/components/ui/dialog';

import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
    MoreHorizontal,
    ChevronDown,
    Plus, // Import Plus icon
    AlertTriangle,
    X,
    GitBranch,
    CheckSquare,
    BookOpen,
    Bug,
    Target,
    Tags,
    PlusSquare
} from 'lucide-react';
import { type Ticket, TicketType, StatusCategory, TicketPriority } from '@/hooks/types';
import { useAppState } from '@/hooks/use-app-state';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';

interface TicketCardProps {
    ticket: Ticket;
    onClick: () => void;
    onDragStart?: (e: DragEvent, ticket: Ticket) => void;
    onDragEnd?: () => void;
    isChecked: boolean; // New prop for checkbox state
    onCheckedChange: (checked: boolean) => void; // New prop for checkbox change handler
    isSelected: boolean; // To highlight the selected card
    onStatusChange: (newStatus: Ticket['status']) => void;
    onDelete: (ticketId: string) => void; // Delete handler
    epicOptions?: string[]; // dynamic epic options
    onSetEpic?: (epicName: string | null) => void;
    // Access control props
    canEdit?: boolean;
    canDragDrop?: boolean;
    selectedCount?: number; // number of selected items for bulk actions
    onBulkDeleteSelected?: () => void; // trigger bulk delete confirmation
    moveTargets?: { id: string; name: string }[]; // list of sprint targets plus backlog
    onMoveToTarget?: (targetId: string | 'backlog', ticketId: string) => void; // move handler
    onBacklogPositionAction?: (action: 'up' | 'down') => void; // backlog ordering actions
}

export default function TicketCard({
    ticket,
    onClick,
    onDragStart,
    onDragEnd,
    isChecked, // Destructure new prop
    onCheckedChange, // Destructure new prop
    isSelected,
    onStatusChange,
	onDelete,
    epicOptions = [],
    onSetEpic,
    canEdit = true,
    canDragDrop = true,
    selectedCount = 0,
    onBulkDeleteSelected,
    moveTargets = [],
    onMoveToTarget,
    onBacklogPositionAction,
}: TicketCardProps) {
    const { state } = useAppState();

    // Get board columns for dynamic status options
    const currentBoard = state.jiraState.boards[0]; // or get the current project's board
    const boardColumns = currentBoard?.boardColumns || [];

    // Helper function to get status display name
    const getStatusDisplayName = (status: string): string => {
        const customColumn = boardColumns.find((col) => col.type === status);
        if (customColumn) {
            return customColumn.name;
        }
        // Fallback to legacy display names
        switch (status) {
            case "in-progress":
                return "In Progress";
            case "todo":
                return "To Do";
            case "testing":
                return "Testing";
            case "bugs":
                return "Bugs";
            case "done":
                return "Done";
            default:
                return status.replace('-', ' ').toUpperCase();
        }
    };

    // Create dynamic status options from board columns with fallback
    const statusOptions = boardColumns.length > 0 
        ? boardColumns.map(column => ({
            value: column.type,
            label: getStatusDisplayName(column.type)
        }))
        : [
            { value: StatusCategory.Todo, label: "TO DO" },
            { value: StatusCategory.InProgress, label: "IN PROGRESS" },
            { value: StatusCategory.Testing, label: "TESTING" },
            { value: StatusCategory.Done, label: "DONE" },
        ];
    
    // Find epic by ID from state
    const epic = ticket.epicId ? state.jiraState.epics?.find(e => e.id === ticket.epicId) : null;
    const [isDragging, setIsDragging] = useState(false);
    const [isHovered, setIsHovered] = useState(false); // State to track hover
    const [isEpicDropdownOpen, setIsEpicDropdownOpen] = useState(false); // State for epic dropdown open
    const [isEpicBadgeDropdownOpen, setIsEpicBadgeDropdownOpen] = useState(false); // State for epic badge dropdown
    const [showDeleteDialog, setShowDeleteDialog] = useState(false);
    const [deleteConfirmation, setDeleteConfirmation] = useState('');
    const isDeleting = useRef(false);

    const confirmDeleteTicket = () => {
        if (deleteConfirmation.trim().toLowerCase() === 'delete' && !isDeleting.current) {
            // Mark as deleting to prevent reopening
            isDeleting.current = true;
            // Close modal and reset state immediately
            setShowDeleteDialog(false);
            setDeleteConfirmation('');
            // Use setTimeout to ensure the modal closes before deletion triggers parent re-renders
            setTimeout(() => {
                onDelete(ticket.id);
            }, 50);
        }
    };


    const getTypeIcon = (type: TicketType) => {
        switch (type) {
            case TicketType.Task:
                return <CheckSquare className="w-4 h-4 text-blue-600" />;
            case TicketType.Story:
                return <BookOpen className="w-4 h-4 text-green-600" />;
            case TicketType.Epic:
                return <Zap className="w-4 h-4 text-purple-600" />;
            case TicketType.Bug:
                return <Bug className="w-4 h-4 text-red-600" />;
            case TicketType.Subtask:
                return <PlusSquare className="w-4 h-4 text-green-600" />;
            case TicketType.Request:
                return <Target className="w-4 h-4 text-orange-600" />;
            case TicketType.Feature:
                return <Tags className="w-4 h-4 text-indigo-600" />;
            default:
                return <CheckSquare className="w-4 h-4 text-gray-600" />;
        }
    };

    const getStatusIcon = (status: StatusCategory) => {
        switch (status) {
            case StatusCategory.Todo:
                return <div className="w-3 h-3 bg-neutral-400 rounded-full"></div>;
            case StatusCategory.InProgress:
                return <div className="w-3 h-3 bg-blue-500 rounded-full"></div>;
            case StatusCategory.Testing:
                return <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>;
            case StatusCategory.Done:
                return <div className="w-3 h-3 bg-green-500 rounded-full"></div>;
            default:
                return <div className="w-3 h-3 bg-gray-400 rounded-full"></div>;
        }
    };

    const getStatusClasses = (status: StatusCategory) => {
        switch (status) {
            case StatusCategory.Todo:
                return 'bg-neutral-100 text-neutral-700 border-neutral-300';
            case StatusCategory.InProgress:
                return 'bg-blue-100 text-blue-700 border-blue-300';
            case StatusCategory.Testing:
                return 'bg-yellow-100 text-yellow-700 border-yellow-300';
            case StatusCategory.Done:
                return 'bg-green-100 text-green-700 border-green-300';
            default:
                return 'bg-gray-100 text-gray-700 border-gray-300';
        }
    };

    const getPriorityIcon = (priority: TicketPriority) => {
        switch (priority) {
            case TicketPriority.Highest:
            case TicketPriority.High:
                return <div className="w-3 h-3 bg-red-500 rounded-full"></div>;
            case TicketPriority.Medium:
                return <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>;
            case TicketPriority.Low:
            case TicketPriority.Lowest:
                return <div className="w-3 h-3 bg-green-500 rounded-full"></div>;
            default:
                return <div className="w-3 h-3 bg-gray-500 rounded-full"></div>;
        }
    };


    return (
        <Card
            id={`ticket-${ticket.id}`}
            className={`bg-white hover:shadow-md cursor-pointer transition-all duration-200 rounded-md border mb-2 ticket-card ${(isSelected || isChecked) ? 'border-blue-500 bg-blue-50' : 'border-border-primary'} ${isDragging
                    ? 'opacity-50 scale-95 shadow-lg rotate-1'
                    : 'hover:shadow-md'
                }`}
            onClick={onClick}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            draggable={canDragDrop}
            onDragStart={canDragDrop && onDragStart ? (e) => onDragStart(e, ticket) : undefined}
            onDragEnd={canDragDrop ? onDragEnd : undefined}
        >
            <CardContent className="p-2 flex items-center w-full gap-4">
                {/* Left side: Checkbox and Ticket ID */}
                {/* Left side: Checkbox, Type Icon, and Ticket ID */}
                <div className="flex items-center gap-2 flex-shrink-0">
                    <Checkbox
                        checked={isChecked}
                        onCheckedChange={onCheckedChange}
                        onClick={(e) => e.stopPropagation()} // Prevent click from bubbling to the card
                        className="w-4 h-4 rounded-[2px] align-middle"
                    />
                    <div className="w-6 h-6 flex items-center justify-center">{getTypeIcon(ticket.type)}</div>
                    <span className="text-lg text-text-tertiary font-mono whitespace-nowrap">
                        {ticket.id}
                    </span>
                </div>

                {/* Center: Title and Labels */}
                <div className="flex-grow flex items-center gap-4 overflow-hidden">
                    <p className="text-sm font-medium text-text-primary">
                        {ticket.title}
                    </p>
                    {ticket.labels && ticket.labels.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                            {ticket.labels.map((label, index) => (
                                <Badge key={index} variant={"secondary"} className={`whitespace-nowrap`}>
                                    {label.name}
                                </Badge>
                            ))}
                        </div>
                    )}
                    {epic?.name && (
                        <div className="flex items-center gap-1">
                            {ticket.subtasks && ticket.subtasks.length > 0 && (
                                <GitBranch className="w-3 h-3 text-blue-600 flex-shrink-0" />
                            )}
                            <DropdownMenu open={isEpicBadgeDropdownOpen} onOpenChange={setIsEpicBadgeDropdownOpen}>
                                <DropdownMenuTrigger asChild>
                                    <Badge 
                                        variant={"default"} 
                                        className="whitespace-nowrap bg-purple-600 text-white hover:bg-purple-700 cursor-pointer"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setIsEpicBadgeDropdownOpen(true);
                                        }}
                                    >
                                        {epic.name}
                                    </Badge>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent onClick={(e) => e.stopPropagation()}>
                                    <div className="px-2 py-1 text-xs text-gray-500 font-medium">Recent</div>
                                    {epicOptions
                                        .filter(epicName => epicName !== epic?.name)
                                        .map((epicName) => (
                                            <DropdownMenuItem
                                                key={epicName}
                                                onSelect={() => {
                                                    onSetEpic && onSetEpic(epicName);
                                                    setIsEpicBadgeDropdownOpen(false);
                                                }}
                                                className="flex items-center gap-2"
                                            >
                                                <div className="w-4 h-4 bg-purple-500 rounded-sm flex-shrink-0"></div>
                                                {epicName}
                                            </DropdownMenuItem>
                                        ))}
                                    {epicOptions.filter(epicName => epicName !== epic?.name).length === 0 && (
                                        <DropdownMenuItem disabled className="text-gray-500">
                                            No other epics available
                                        </DropdownMenuItem>
                                    )}
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                        onSelect={() => {
                                            onSetEpic && onSetEpic(null);
                                            setIsEpicBadgeDropdownOpen(false);
                                        }}
                                        className="text-gray-600"
                                    >
                                        Unlink
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    )}
                    {!epic?.name && ticket.subtasks && ticket.subtasks.length > 0 && (
                        <GitBranch className="w-3 h-3 text-blue-600 flex-shrink-0" />
                    )}
                </div>

                {/* Right side: Status, Priority, Assignee, and More button */}
                <div className="flex items-center gap-3 flex-shrink-0">
                    {canEdit && (
                      <DropdownMenu open={isEpicDropdownOpen} onOpenChange={setIsEpicDropdownOpen}>
                          <DropdownMenuTrigger asChild>
                              <Button
                                  variant="outline"
                                  size="sm"
                                  className={`h-6 px-2 text-xs gap-1 text-gray-600 border-gray-300 ${isHovered || isEpicDropdownOpen ? '' : 'opacity-0 pointer-events-none'}`}
                                  onClick={(e) => e.stopPropagation()}
                              >
                                  <span className="mr-1">Epic</span>
                                  <Plus className="w-3 h-3" />
                              </Button>
                          </DropdownMenuTrigger>
                        <DropdownMenuContent onClick={(e) => e.stopPropagation()}>
                            <DropdownMenuItem
                                key="__no_epic__"
                                onSelect={() => {
                                    onSetEpic && onSetEpic(null);
                                    setIsEpicDropdownOpen(false);
                                }}
                                className="flex items-center gap-2"
                            >
                                No epic
                            </DropdownMenuItem>
                            {epicOptions.map((name) => (
                                <DropdownMenuItem
                                    key={name}
                                    onSelect={() => {
                                        onSetEpic && onSetEpic(name);
                                        setIsEpicDropdownOpen(false); // Close dropdown after selection
                                    }}
                                    className="flex items-center gap-2"
                                >
                                    {name}
                                </DropdownMenuItem>
                            ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                    {canEdit ? (
                      <DropdownMenu>
                          <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                              <Button variant="outline" size="sm" className={`h-6 px-2 text-xs gap-1 ${getStatusClasses(ticket.status)}`}>
                                  {getStatusIcon(ticket.status)}
                                  <span className="ml-1">{ticket.status.replace('-', ' ').toUpperCase()}</span>
                                  <ChevronDown className="w-3 h-3 ml-1" />
                              </Button>
                          </DropdownMenuTrigger>
                        <DropdownMenuContent onClick={(e) => e.stopPropagation()}>
                            {/* Dynamic status options from board columns */}
                            {statusOptions.map((status) => (
                                <DropdownMenuItem
                                    key={status.value}
                                    onSelect={() => onStatusChange(status.value as any)}
                                    className="flex items-center gap-2"
                                >
                                    {getStatusIcon(status.value as any)}
                                    {status.label}
                                </DropdownMenuItem>
                            ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    ) : (
                      // Read-only status display for viewers
                      <div className={`h-6 px-2 text-xs gap-1 flex items-center ${getStatusClasses(ticket.status)} border rounded`}>
                          {getStatusIcon(ticket.status)}
                          <span className="ml-1">{ticket.status.replace('-', ' ').toUpperCase()}</span>
                      </div>
                    )}

                    <div className="w-4 h-4">
                        {getPriorityIcon(ticket.priority)}
                    </div>

                    <Avatar className="w-6 h-6 rounded-full">
                        <AvatarImage src={ticket.assignee?.avatar} />
                        <AvatarFallback className="text-xs bg-neutral-200 text-neutral-700">
                            {ticket.assignee?.initials}
                        </AvatarFallback>
                    </Avatar>

                    {canEdit && (
                      <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                              <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-6 w-6 p-0 text-text-tertiary hover:text-primary-400 rounded-sm hover:bg-neutral-50"
                                  onClick={(e) => e.stopPropagation()} // Prevent card click
                              >
                                  <MoreHorizontal className="w-4 h-4" />
                              </Button>
                          </DropdownMenuTrigger>
                        <DropdownMenuContent onClick={(e) => e.stopPropagation()}>
                            {/* Move Work Item submenu */}
                            {moveTargets && moveTargets.length > 0 && (
                              <DropdownMenuSub>
                                <DropdownMenuSubTrigger>Move work item</DropdownMenuSubTrigger>
                                <DropdownMenuSubContent>
                                  <DropdownMenuItem
                                    onSelect={() => onMoveToTarget && onMoveToTarget('backlog', ticket.id)}
                                  >
                                    To backlog
                                  </DropdownMenuItem>
                                  {moveTargets.map((t) => (
                                    <DropdownMenuItem
                                      key={t.id}
                                      onSelect={() => onMoveToTarget && onMoveToTarget(t.id, ticket.id)}
                                    >
                                      {t.name}
                                    </DropdownMenuItem>
                                  ))}
                                  {onBacklogPositionAction && (
                                    <>
                                      <DropdownMenuSeparator />
                                      <DropdownMenuItem onSelect={() => onBacklogPositionAction('up')}>Up</DropdownMenuItem>
                                      <DropdownMenuItem onSelect={() => onBacklogPositionAction('down')}>Down</DropdownMenuItem>
                                    </>
                                  )}
                                </DropdownMenuSubContent>
                              </DropdownMenuSub>
                            )}
                            <DropdownMenuItem
                                className="text-red-600 focus:text-red-700"
                                onSelect={() => {
                                    const isBulk = (selectedCount || 0) > 1;
                                    if (isBulk) {
                                        onBulkDeleteSelected && onBulkDeleteSelected();
                                    } else {
                                        if (!isDeleting.current) {
                                            setShowDeleteDialog(true);
                                        }
                                    }
                                }}
                            >
                                {(selectedCount || 0) > 1 ? 'Bulk Delete' : 'Delete'}
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                </div>
            </CardContent>

            {/* Delete Confirmation Dialog */}
            {showDeleteDialog && !isDeleting.current && (
                <Dialog open={showDeleteDialog} onOpenChange={(open) => {
                    if (!open && !isDeleting.current) {
                        setShowDeleteDialog(false);
                        setDeleteConfirmation('');
                    }
                }}>
                <DialogContent className="sm:max-w-md z-[9999] bg-white border-2 border-gray-200 shadow-2xl" onClick={(e) => e.stopPropagation()}>
                    <DialogTitle className="flex items-center space-x-2 text-gray-900 font-semibold">
                        <div className="w-6 h-6 bg-red-100 rounded-full flex items-center justify-center">
                            <AlertTriangle className="w-4 h-4 text-red-600" />
                        </div>
                        <span>Delete ticket?</span>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                                if (!isDeleting.current) {
                                    setShowDeleteDialog(false);
                                    setDeleteConfirmation('');
                                }
                            }}
                            className="ml-auto h-6 w-6 p-0"
                        >
                            <X className="w-4 h-4" />
                        </Button>
                    </DialogTitle>
                    
                    <div className="space-y-4 pt-4">
                        <div className="text-sm text-gray-600">
                            This action cannot be undone. The ticket will be permanently deleted.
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
                                    if (e.key === 'Enter' && deleteConfirmation.trim().toLowerCase() === 'delete') {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        confirmDeleteTicket();
                                    }
                                }}
                            />
                        </div>
                        
                        <div className="flex justify-end space-x-2 pt-4">
                            <Button
                                variant="outline"
                                onClick={() => {
                                    if (!isDeleting.current) {
                                        setShowDeleteDialog(false);
                                        setDeleteConfirmation('');
                                    }
                                }}
                            >
                                Cancel
                            </Button>
                            <Button
                                variant="destructive"
                                onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    confirmDeleteTicket();
                                }}
                                disabled={deleteConfirmation.trim().toLowerCase() !== 'delete'}
                            >
                                Delete Ticket
                            </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
            )}

        </Card>
    );
} 