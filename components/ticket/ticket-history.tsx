'use client';

import React from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { format, formatDistanceToNow } from 'date-fns';
import {
  type HistoryItem,
  HistoryAction,
  StatusCategory,
} from '@/hooks/types';
import { MessageSquare, Clock } from 'lucide-react';

interface TicketHistoryProps {
  history: HistoryItem[];
}

export default function TicketHistory({ history }: TicketHistoryProps) {

  // Helper function to find previous comment value when oldValue is missing
  const findPreviousCommentValue = (currentIndex: number, fieldKey: string): string | undefined => {
    for (let i = currentIndex - 1; i >= 0; i--) {
      const prev = history[i];
      if ((prev.field || '').toLowerCase() === fieldKey &&
          [HistoryAction.COMMENT, HistoryAction.EDIT_COMMENT, HistoryAction.DELETE_COMMENT].includes(prev.action) &&
          prev.newValue && prev.newValue.trim() !== '') {
        return prev.newValue;
      }
    }
    return undefined;
  };

  // Helper function to get simple action text (similar to the image)
  const getSimpleActionText = (item: HistoryItem): string => {
    const { action, field } = item;
    
    switch (action) {
      case HistoryAction.CREATE:
        return 'created this work item';
      case HistoryAction.DELETE:
        return 'deleted this work item';
      case HistoryAction.UPDATE:
      case HistoryAction.CHANGE_STATUS:
      case HistoryAction.CHANGE_PRIORITY:
      case HistoryAction.CHANGE_TYPE:
        return `updated the ${formatFieldName((field || 'work item').toLowerCase())}`;
      case HistoryAction.ASSIGN:
      case HistoryAction.UNASSIGN:
        return 'changed the Assignee';
      case HistoryAction.COMMENT:
        return 'added a comment';
      case HistoryAction.EDIT_COMMENT:
        return 'edited a comment';
      case HistoryAction.DELETE_COMMENT:
        return 'deleted a comment';
      case HistoryAction.ARCHIVE:
        return 'archived this work item';
      case HistoryAction.RESTORE:
        return 'restored this work item';
      case HistoryAction.ATTACH_FILE:
        return 'attached a file';
      case HistoryAction.REMOVE_FILE:
        return 'removed an attachment';
      case HistoryAction.ADD_MEMBER:
        return field === 'teams' ? 'added a team' : 'added a team member';
      case HistoryAction.REMOVE_MEMBER:
        return field === 'teams' ? 'removed a team' : 'removed a team member';
      case HistoryAction.SET_DUE_DATE:
        return 'set the Due Date';
      case HistoryAction.REMOVE_DUE_DATE:
        return 'removed the Due Date';
      case HistoryAction.SET_START_DATE:
        return 'set the Start Date';
      case HistoryAction.REMOVE_START_DATE:
        return 'removed the Start Date';
      case HistoryAction.ADD_TO_SPRINT:
        return 'moved to Sprint';
      case HistoryAction.REMOVE_FROM_SPRINT:
        return 'removed from Sprint';
      case HistoryAction.SET_EPIC:
        return 'added to Epic';
      case HistoryAction.REMOVE_EPIC:
        return 'removed from Epic';
      default:
        return `performed ${action}`;
    }
  };

  // Helper function to determine if we should show value changes
  const shouldShowValueChange = (item: HistoryItem): boolean => {
    const { action, field } = item;
    
    // Show value changes for these specific actions and fields
    const showValueChangeActions = [
      HistoryAction.UPDATE,
      HistoryAction.CHANGE_STATUS,
      HistoryAction.CHANGE_PRIORITY,
      HistoryAction.CHANGE_TYPE,
      HistoryAction.COMMENT,
      HistoryAction.EDIT_COMMENT,
      HistoryAction.DELETE_COMMENT,
      HistoryAction.ASSIGN,
      HistoryAction.UNASSIGN,
      HistoryAction.ADD_MEMBER,
      HistoryAction.REMOVE_MEMBER,
      HistoryAction.SET_DUE_DATE,
      HistoryAction.REMOVE_DUE_DATE,
      HistoryAction.SET_START_DATE,
      HistoryAction.REMOVE_START_DATE,
      HistoryAction.ADD_TO_SPRINT,
      HistoryAction.REMOVE_FROM_SPRINT,
      HistoryAction.SET_EPIC,
      HistoryAction.REMOVE_EPIC,
      HistoryAction.ARCHIVE,
      HistoryAction.RESTORE,
      HistoryAction.ATTACH_FILE,
      HistoryAction.REMOVE_FILE,
    ];
    
    const showValueChangeFields = [
      'status',
      'priority',
      'type',
      'labels',
      'assignee',
      'reporter',
      'teams',
      'duedate',
      'startdate',
      'storypoints',
      'epic',
      'sprint',
      'title',
      'description',
      'archived',
      'attachment',
      'attachments',
      'comment',
    ];
    
    return showValueChangeActions.includes(action) && 
           !!field && 
           showValueChangeFields.includes(field.toLowerCase());
  };

  // Helper function to format field names for display
  const formatFieldName = (field: string): string => {
    const fieldMap: Record<string, string> = {
      'title': 'Summary',
      'description': 'Description',
      'status': 'Status',
      'priority': 'Priority',
      'assignee': 'Assignee',
      'type': 'Issue Type',
      'storypoints': 'Story Points',
      'duedate': 'Due Date',
      'startdate': 'Start Date',
      'labels': 'Labels',
      'teams': 'Teams',
      'reporter': 'Reporter',
      'epic': 'Epic',
      'sprint': 'Sprint',
      'parent': 'Parent',
      'archived': 'Archive Status',
      'attachment': 'Attachment',
      'attachments': 'Attachments',
      'comment': 'Comment',
    };
    return fieldMap[field] || field.charAt(0).toUpperCase() + field.slice(1);
  };

  // Helper function to format field values for display
  const formatFieldValue = (field: string, value: string): string => {
    if (!value || value === 'null' || value === 'undefined') return 'None';
    
    switch (field) {
      case 'priority':
        return value;
      case 'status':
        return formatStatusValue(value);
      case 'type':
        return value;
      case 'assignee':
        // Handle assignee values
        if (value === 'null' || value === 'undefined' || value === '' || !value) return 'Unassigned';
        if (value === 'Unassigned') return 'Unassigned';
        // If it's already a formatted string, return it
        return value;
      case 'reporter':
        // Handle reporter values
        if (value === 'null' || value === 'undefined' || value === '' || !value) return 'None';
        return value;
      case 'labels':
        // Handle labels - for ADD_LABEL/REMOVE_LABEL, value is a single label
        if (value === '' || !value) return 'None';
        return value;
      case 'teams':
        // Handle teams - show team names
        if (value === '' || !value) return 'None';
        return value;
      case 'storypoints':
        // Handle story points
        if (value === '' || !value || value === 'None') return 'None';
        return value;
      case 'sprint':
        // Handle sprint values
        if (value === '' || !value || value === 'None') return 'None';
        return value;
      case 'epic':
        // Handle epic values
        if (value === '' || !value || value === 'None') return 'None';
        return value;
      case 'duedate':
      case 'startdate':
        // If the value is already formatted (contains letters), return as is
        if (value && /[a-zA-Z]/.test(value)) {
          return value;
        }
        // Otherwise, try to format it as a date
        try {
          return format(new Date(value), 'MMM d, yyyy');
        } catch {
          return value;
        }
      case 'archived':
        // Handle archived field - convert boolean to readable text
        if (value === 'true') return 'Archived';
        if (value === 'false') return 'Unarchived';
        return value;
      case 'attachment':
      case 'attachments':
        // Handle attachment values
        if (value === '' || !value) return 'None';
        return value;
      default:
        return value;
    }
  };

  // Helper function to format status values
  const formatStatusValue = (status?: string): string => {
    if (!status) return 'Unknown';
    
    const statusMap: Record<string, string> = {
      [StatusCategory.Todo]: 'To Do',
      [StatusCategory.InProgress]: 'In Progress',
      [StatusCategory.Testing]: 'Testing',
      [StatusCategory.Done]: 'Done',
      [StatusCategory.Bugs]: 'Bugs',
    };
    
    return statusMap[status] || status;
  };

  if (history.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        <Clock className="w-8 h-8 mx-auto mb-2 text-gray-400" />
        <p className="text-sm">No activity yet</p>
        <p className="text-xs text-gray-400 mt-1">
          Changes to this work item will appear here
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-0 max-w-full">
      {history.map((item, index) => (
        <div key={item.id} className="flex items-start space-x-3 py-4 border-b border-gray-100 last:border-b-0 max-w-full">
          <Avatar className="w-8 h-8 flex-shrink-0">
            <AvatarImage src={item.author.avatar || '/placeholder.svg'} />
            <AvatarFallback className="bg-orange-400 text-white text-sm font-medium">
              {item.author.initials}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0 max-w-full overflow-hidden">
            {/* Main action text */}
            <div className="text-sm text-gray-900 mb-1 break-words">
              <span className="font-medium">{item.author.name}</span>{' '}
              {getSimpleActionText(item)}
            </div>
            
            {/* Timestamp above transition */}
            <div className="text-xs text-gray-500 mb-1">
              <span title={format(new Date(item.createdAt), 'MMM d, yyyy h:mm a')}>
                {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}
              </span>
            </div>

            {/* Value change display */}
            {shouldShowValueChange(item) && (() => {
              const fieldKey = (item.field || '').toLowerCase();
              let effectiveOldValue = item.oldValue || '';
              
              // For comment edits/deletes, if oldValue is missing or empty, try to infer from previous history
              if ((!effectiveOldValue || effectiveOldValue.trim() === '') &&
                  (item.action === HistoryAction.EDIT_COMMENT || item.action === HistoryAction.DELETE_COMMENT)) {
                const prevValue = findPreviousCommentValue(index, fieldKey);
                if (prevValue) {
                  effectiveOldValue = prevValue;
                }
              }
              
              return (
                <div className="text-sm text-gray-600 break-words whitespace-pre-wrap overflow-hidden">
                  <span className="break-all">{formatFieldValue(fieldKey, effectiveOldValue || 'None')}</span> → <span className="break-all">{formatFieldValue(fieldKey, item.newValue || 'None')}</span>
                </div>
              );
            })()}
          </div>
        </div>
      ))}
    </div>
  );
}
