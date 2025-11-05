'use client';

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useAppState } from '@/hooks/use-app-state';
import { type Ticket, type User, StatusCategory, IssueLinkType } from '@/hooks/types';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface CloneTicketModalProps {
  isOpen: boolean;
  onClose: () => void;
  ticket: Ticket | null;
}

export default function CloneTicketModal({
  isOpen,
  onClose,
  ticket,
}: CloneTicketModalProps) {
  const { state, dispatch } = useAppState();
  const [summary, setSummary] = useState('');
  const [assignee, setAssignee] = useState<User | null>(null);
  const [reporter, setReporter] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Initialize form when ticket changes
  useEffect(() => {
    if (ticket) {
      setSummary(`CLONE - ${ticket.title}`);
      setAssignee(null); // Default to unassigned
      setReporter(currentUser);
    }
  }, [ticket]);

  const currentUser = state.jiraState.users.find(u => u.name === 'Jordan') || state.jiraState.users[0];

  const handleAssignToMe = () => {
    setAssignee(currentUser);
  };

  const handleUnassign = () => {
    setAssignee(null);
  };

  const handleClone = async () => {
    if (!ticket || !summary.trim() || !reporter) return;
    
    setIsLoading(true);
    
    try {
      // Generate unique ID for the cloned ticket
      const clonedTicketId = `T-${Math.floor(Math.random() * 10000)}`;
      
      // Create the cloned ticket
      const clonedTicket: Ticket = {
        id: clonedTicketId,
        title: summary,
        description: ticket.description || '',
        type: ticket.type,
        status: StatusCategory.Todo, // Always start in backlog/todo
        priority: ticket.priority,
        assignee: assignee || undefined,
        reporter: reporter,
        labels: ticket.labels || [],
        projectId: ticket.projectId,
        boardId: ticket.boardId,
        sprintId: undefined, // Clone to backlog, not in a sprint
        isArchived: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      // Add the cloned ticket to the state
      dispatch({ type: 'ADD_TICKET', payload: clonedTicket });

      // Create linked work item relationships
      // Clone links to original
      const cloneToOriginalLink = {
        id: `link-${Math.floor(Math.random() * 10000)}`,
        sourceTicketId: clonedTicketId,
        targetTicketId: ticket.id,
        type: IssueLinkType.Clones,
        comment: 'Cloned from',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      // Original is cloned by clone
      const originalToCloneLink = {
        id: `link-${Math.floor(Math.random() * 10000)}`,
        sourceTicketId: ticket.id,
        targetTicketId: clonedTicketId,
        type: IssueLinkType.IsClonedBy,
        comment: 'Is cloned by',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      // Update both tickets with linked work items
      const updatedClonedTicket = {
        ...clonedTicket,
        linkedWorkItems: [cloneToOriginalLink]
      };

      const existingLinks = ticket.linkedWorkItems || [];
      const updatedOriginalTicket = {
        ...ticket,
        linkedWorkItems: [...existingLinks, originalToCloneLink]
      };

      // Update both tickets
      dispatch({ type: 'UPDATE_TICKET', payload: updatedClonedTicket });
      dispatch({ type: 'UPDATE_TICKET', payload: updatedOriginalTicket });

      // Show success message
      const toastId = `toast-${Date.now()}`;
      dispatch({
        type: 'ADD_TOAST',
        payload: {
          id: toastId,
          title: 'Work item cloned',
          description: `${clonedTicket.id} has been created as a clone of ${ticket.id}`,
          open: true,
        },
      });
      // Auto-dismiss after a few seconds
      setTimeout(() => {
        dispatch({ type: 'DISMISS_TOAST', payload: toastId });
      }, 3500);

      // Close modal and reset form
      onClose();
      setSummary('');
      setAssignee(null);
      setReporter(currentUser);
    } catch (error) {
      console.error('Failed to clone ticket:', error);
      dispatch({
        type: 'ADD_TOAST',
        payload: {
          id: `toast-${Date.now()}`,
          title: 'Failed to clone work item',
          description: 'Please try again.',
          variant: 'destructive',
          open: true,
        },
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    onClose();
    setSummary('');
    setAssignee(null);
    setReporter(currentUser);
  };

  if (!ticket) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px] bg-white">
        <DialogHeader>
          <DialogTitle>Clone {ticket.id}</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6 py-4">
          <div className="text-sm text-gray-600">
            Required fields are marked with an asterisk <span className="text-red-500">*</span>
          </div>

          {/* Summary Field */}
          <div className="space-y-2">
            <Label htmlFor="summary" className="text-sm font-medium">
              Summary <span className="text-red-500">*</span>
            </Label>
            <Input
              id="summary"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Enter summary"
              className="w-full"
            />
          </div>

          {/* Assignee Field */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Assignee</Label>
            <Select
              value={assignee ? assignee.id : 'unassigned'}
              onValueChange={(val) => {
                if (val === 'unassigned') {
                  setAssignee(null);
                } else {
                  const user = state.jiraState.users.find(u => u.id === val) || null;
                  setAssignee(user);
                }
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select assignee" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="unassigned">
                  <div className="flex items-center">
                    <div className="w-6 h-6 mr-2 rounded-full bg-gray-300 flex items-center justify-center">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                        <circle cx="12" cy="7" r="4"/>
                      </svg>
                    </div>
                    <span>Unassigned</span>
                  </div>
                </SelectItem>
                {state.jiraState.users.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    <div className="flex items-center">
                      <Avatar className="h-6 w-6 mr-2">
                        <AvatarImage src={u.avatar} alt={u.name} />
                        <AvatarFallback>{u.initials}</AvatarFallback>
                      </Avatar>
                      <span>{u.name}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {!assignee ? (
              <Button 
                variant="link" 
                className="text-blue-600 hover:text-blue-800 p-0 h-auto font-normal"
                onClick={handleAssignToMe}
              >
                Assign to me
              </Button>
            ) : (
              <Button 
                variant="link" 
                className="text-blue-600 hover:text-blue-800 p-0 h-auto font-normal"
                onClick={handleUnassign}
              >
                Unassign
              </Button>
            )}
          </div>

          {/* Reporter Field */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">
              Reporter <span className="text-red-500">*</span>
            </Label>
            <Select
              value={reporter ? reporter.id : currentUser.id}
              onValueChange={(val) => {
                const user = state.jiraState.users.find(u => u.id === val) || currentUser;
                setReporter(user);
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select reporter" />
              </SelectTrigger>
              <SelectContent>
                {state.jiraState.users.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    <div className="flex items-center">
                      <Avatar className="h-6 w-6 mr-2">
                        <AvatarImage src={u.avatar} alt={u.name} />
                        <AvatarFallback>{u.initials}</AvatarFallback>
                      </Avatar>
                      <span>{u.name}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end space-x-3 pt-4 border-t">
          <Button 
            variant="outline" 
            onClick={handleCancel}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button 
            onClick={handleClone}
            disabled={isLoading || !summary.trim() || !reporter}
            className="bg-blue-600 text-white hover:bg-blue-700"
          >
            {isLoading ? 'Cloning...' : 'Clone'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
