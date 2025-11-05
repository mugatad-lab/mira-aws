'use client';

import { type DragEvent, useState, useRef, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { type Ticket, TicketType, SprintStatus } from '@/hooks/types';
import TicketCard from './ticket-card';
import MiniTicketCreationForm from './mini-ticket-creation-form';
import { Input } from '@/components/ui/input';
import { MoreVertical, Check, X } from 'lucide-react';
import { useAppState } from '@/hooks/use-app-state';
import { useRouter } from 'next/navigation';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from '@/components/ui/dialog';

interface KanbanColumnProps {
  column: {
    id: string;
    title: string;
    count: number;
    color: string;
  };
  tickets: Ticket[];
  onTicketClick: (ticket: Ticket) => void;
  onDragStart: (e: DragEvent, ticket: Ticket) => void;
  onDragEnd: () => void;
  onDragOver: (e: DragEvent) => void;
  onDrop: (e: DragEvent, targetStatus: string, targetIndex?: number) => void;
  onCreateTicket?: (title: string, type: TicketType, status: string) => void;
  onDeleteColumn?: (columnId: string) => void;
onUpdateColumnName?: (columnId: string, newName: string) => void;
  onArchiveTicket?: (ticket: Ticket) => void;
  onCloneTicket?: (ticket: Ticket) => void;
  onDeleteTicket?: (ticket: Ticket) => void;
  // Access control props
  canEdit?: boolean;
  canCreate?: boolean;
  canDragDrop?: boolean;
}

export default function KanbanColumn({
  column,
  tickets,
  onTicketClick,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDrop,
  onCreateTicket,
  onDeleteColumn,
  onUpdateColumnName,
  onArchiveTicket,
  onCloneTicket,
  onDeleteTicket,
  canEdit = true,
  canCreate = true,
  canDragDrop = true,
}: KanbanColumnProps) {
  const { state } = useAppState();
  const router = useRouter();
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState(column.title);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLDivElement>(null);

  // Check if this is the TO DO column of a newly created project
  const currentProject = state.uiState.currentProject;
  const currentProjectId = currentProject?.id;
  const projectBoards = state.jiraState.boards.filter(b => b.projectId === currentProjectId);
  const activeSprints = state.jiraState.sprints.filter(s => 
    s.status === SprintStatus.InProgress && projectBoards.some(board => board.id === s.boardId)
  );
  const isToDoColumn = column.id === 'todo' || column.title.toLowerCase().includes('to do');
  const shouldShowEmptyState = isToDoColumn && tickets.length === 0 && activeSprints.length === 0;

  const handleGoToBacklog = () => {
    if (currentProject) {
      router.push(`/projects/${currentProject.id}/backlog`);
    }
  };

  // Handle click outside to close form
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (formRef.current && !formRef.current.contains(event.target as Node)) {
        // Check if the click is on a dropdown content (which is portaled outside the form)
        const clickedElement = event.target as Element;
        const isDropdownContent = clickedElement.closest('[data-radix-select-content]') || 
                                 clickedElement.closest('[role="listbox"]') ||
                                 clickedElement.closest('[data-radix-popper-content-wrapper]');
        
        if (!isDropdownContent) {
          setShowCreateForm(false);
        }
      }
    };

    if (showCreateForm) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [showCreateForm]);

  useEffect(() => {
    if (isEditingName && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditingName]);
  
  useEffect(() => {
    setEditedName(column.title);
  }, [column.title]);

  const handleDragOver = (e: DragEvent, index?: number) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverIndex(index !== undefined ? index : null);
  };

  const handleDrop = (e: DragEvent, index?: number) => {
    e.preventDefault();
    e.stopPropagation();
    onDrop(e, column.id, index);
    setDragOverIndex(null);
  };

  const handleDragLeave = () => {
    setDragOverIndex(null);
  };

  // Handle general column drop (when dropping in column area without specific position)
  const handleColumnDrop = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    // Use the current highlighted position if available, otherwise add to the end
    const targetIndex = dragOverIndex !== null ? dragOverIndex : tickets.length;
    onDrop(e, column.id, targetIndex);
    setDragOverIndex(null);
  };

  // Handle general column drag over - only set index if no specific position is already set
  const handleColumnDragOver = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    // Only set the index to end if no specific position is already highlighted
    // This prevents overriding specific drop positions
    if (dragOverIndex === null) {
      setDragOverIndex(tickets.length);
    }
  };

  // Precise threshold-based drag-over on a card: above middle => insert before, below => after
  const handleCardDragOver = (e: DragEvent, cardIndex: number) => {
    e.preventDefault();
    e.stopPropagation();
    const target = e.currentTarget as HTMLElement;
    const rect = target.getBoundingClientRect();
    const middleY = rect.top + rect.height / 2;
    const nextIndex = e.clientY < middleY ? cardIndex : cardIndex + 1;
    setDragOverIndex(nextIndex);
  };

  const handleCardDrop = (e: DragEvent, cardIndex: number) => {
    e.preventDefault();
    e.stopPropagation();
    const target = e.currentTarget as HTMLElement;
    const rect = target.getBoundingClientRect();
    const middleY = rect.top + rect.height / 2;
    const nextIndex = e.clientY < middleY ? cardIndex : cardIndex + 1;
    handleDrop(e, nextIndex);
    setDragOverIndex(null);
  };

  // Enhanced drag over handling for better responsiveness
  const handleEnhancedDragOver = (e: DragEvent, index?: number) => {
    e.preventDefault();
    e.stopPropagation();
    if (index !== undefined) {
      setDragOverIndex(index);
    }
  };

  const handleCreateClick = () => {
    setShowCreateForm(true);
  };

  const handleSaveTicket = (title: string, type: TicketType) => {
    if (onCreateTicket) {
      onCreateTicket(title, type, column.id);
    }
    setShowCreateForm(false);
  };

  const handleCancelCreate = () => {
    setShowCreateForm(false);
  };

  // Column name editing functions
const handleDoubleClick = () => {
  if (onUpdateColumnName) {
    setIsEditingName(true);
  }
};

const handleSaveName = () => {
  if (editedName.trim() && editedName !== column.title && onUpdateColumnName) {
    onUpdateColumnName(column.id, editedName.trim());
  }
  setIsEditingName(false);
};

const handleCancelEdit = () => {
  setEditedName(column.title);
  setIsEditingName(false);
};

const handleKeyPress = (e: React.KeyboardEvent) => {
  if (e.key === 'Enter') {
    handleSaveName();
  } else if (e.key === 'Escape') {
    handleCancelEdit();
  }
};

// Column deletion functions
const handleDeleteClick = () => {
  setShowDeleteDialog(true);
};

const handleConfirmDelete = () => {
  if (onDeleteColumn) {
    onDeleteColumn(column.id);
  }
  setShowDeleteDialog(false);
};

  return (
    <>
    <div
      className="w-80 flex-shrink-0 flex flex-col group bg-[#F8F8F8] rounded-lg p-4 transition-all duration-200"
      onDragLeave={handleDragLeave}
      onDragOver={handleColumnDragOver}
      onDrop={handleColumnDrop}
    >
      <div className="flex items-center justify-between mb-4 flex-shrink-0">
        <div className="flex items-center space-x-2 flex-1">
          {isEditingName ? (
            <div className="flex items-center space-x-2 flex-1">
              <Input
                ref={inputRef}
                value={editedName}
                onChange={(e) => setEditedName(e.target.value)}
                onKeyDown={handleKeyPress}
                className="text-sm border-neutral-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 h-8"
              />
              <Button
                onClick={handleSaveName}
                size="sm"
                className="h-8 w-8 p-0 bg-green-600 hover:bg-green-700"
              >
                <Check className="w-4 h-4" />
              </Button>
              <Button
                onClick={handleCancelEdit}
                size="sm"
                variant="ghost"
                className="h-8 w-8 p-0 hover:bg-neutral-100"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          ) : (
            <h3 
              className={`font-semibold text-text-secondary uppercase text-sm tracking-wide transition-colors ${
                canEdit ? 'cursor-pointer hover:text-primary-400' : ''
              }`}
              onDoubleClick={canEdit ? handleDoubleClick : undefined}
            >
              {column.title}
            </h3>
          )}
          <Badge
            variant="secondary"
            className="bg-neutral-100 text-neutral-700 rounded-sm"
          >
            {column.count}
          </Badge>
        </div>
        
        {/* Hover menu with 3 dots - only for admins */}
        {canEdit && (
          <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 hover:bg-neutral-200"
                >
                  <MoreVertical className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem 
                  onClick={handleDeleteClick}
                  className="text-red-600 focus:text-red-600 focus:bg-red-50"
                >
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}

        {column.id === 'done' && (
          <Button
            variant="ghost"
            size="sm"
            className="text-success-400 rounded-sm hover:bg-neutral-50 hover:text-primary-400 px-2 py-1.5 h-8"
          >
            ✓
          </Button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto space-y-2 pr-2">
        {shouldShowEmptyState ? (
          /* Empty State Content for TO DO column */
          <div className="flex flex-col items-center justify-center h-full min-h-[400px] text-center px-4">
            {/* Icon */}
            <div className="mb-6 flex justify-center">
              <div className="relative">
                <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center">
                  <svg className="w-8 h-8 text-white" viewBox="0 0 24 24" fill="none">
                    <path d="M12 2L2 7V17L12 22L22 17V7L12 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M12 22V12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M2 7L12 12L22 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
                <div className="absolute -right-1 -top-1 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                  <svg className="w-3 h-3 text-white" viewBox="0 0 24 24" fill="none">
                    <path d="M5 12L10 17L20 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
              </div>
            </div>
            
            {/* Title */}
            <h3 className="text-lg font-semibold text-gray-900 mb-3">
              Get started in the backlog
            </h3>
            
            {/* Description */}
            <p className="text-gray-600 mb-6 leading-relaxed">
              Plan and start a sprint to see<br />
              work here.
            </p>
            
            {/* Button */}
            <Button 
              onClick={handleGoToBacklog}
              className="bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 px-4 py-2 rounded-md"
            >
              Go to Backlog
            </Button>
          </div>
        ) : (
          <>
            {/* Drop zone at the top of the column */}
            <div
              className={`h-1 rounded transition-colors relative ${
                dragOverIndex === 0 ? 'bg-blue-500 opacity-100' : 'bg-transparent'
              }`}
              onDragOver={(e) => handleEnhancedDragOver(e, 0)}
              onDrop={(e) => handleDrop(e, 0)}
            >
              {dragOverIndex === 0 && (
                <div className="absolute left-0 top-1/2 transform -translate-y-1/2 w-2 h-2 bg-blue-300 rounded-full border border-blue-500" />
              )}
            </div>

            {tickets.map((ticket, index) => (
              <div key={ticket.id} onDragOver={(e) => handleCardDragOver(e, index)} onDrop={(e) => handleCardDrop(e, index)}>
                <TicketCard
                  ticket={ticket}
                  onClick={() => onTicketClick(ticket)}
                  onDragStart={onDragStart}
                  onDragEnd={onDragEnd}
                  onArchive={(t) => onArchiveTicket && onArchiveTicket(t)}
                  onClone={(t) => onCloneTicket && onCloneTicket(t)}
                  onDelete={(t) => onDeleteTicket && onDeleteTicket(t)}
                  canEdit={canEdit}
                  canDragDrop={canDragDrop}
                />
                
                {/* Drop zone after each ticket */}
                <div
                  className={`h-1 rounded transition-colors relative ${
                    dragOverIndex === index + 1 ? 'bg-blue-500 opacity-100' : 'bg-transparent'
                  }`}
                  onDragOver={(e) => handleEnhancedDragOver(e, index + 1)}
                  onDrop={(e) => handleDrop(e, index + 1)}
                >
                  {dragOverIndex === index + 1 && (
                    <div className="absolute left-0 top-1/2 transform -translate-y-1/2 w-2 h-2 bg-white rounded-full border border-blue-500" />
                  )}
                </div>
              </div>
            ))}
            
            {/* Create Form or Create Button */}
            {showCreateForm ? (
              <div ref={formRef}>
                <MiniTicketCreationForm
                  onSave={handleSaveTicket}
                  onCancel={handleCancelCreate}
                />
              </div>
            ) : canCreate ? (
              <Button
                variant="ghost"
                className="w-full justify-start text-text-secondary hover:bg-neutral-50 hover:text-primary-400 rounded-sm py-2 h-auto opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                onClick={handleCreateClick}
              >
                <Plus className="w-4 h-4 mr-2" />
                Create
              </Button>
            ) : null}
          </>
        )}
      </div>
    </div>
    {/* Delete Confirmation Dialog */}
    <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent className="z-50 max-w-md mx-auto bg-white rounded-lg shadow-xl border border-gray-200">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-gray-900">
              Delete Column
            </DialogTitle>
            <DialogDescription className="text-sm text-gray-600 mt-2">
              Are you sure you want to delete the "{column.title}" column? 
              All tickets in this column will be moved to the backlog.
            </DialogDescription>
          </DialogHeader>
            <DialogFooter className="flex gap-2 mt-4">
              <DialogClose asChild>
                <Button className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50" variant="outline">
                  Cancel
                </Button>
              </DialogClose>
              <Button 
                onClick={handleConfirmDelete}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-md"
              >
                Delete
              </Button>
            </DialogFooter>
        </DialogContent>
      </Dialog>
      </>
  );
        
} 