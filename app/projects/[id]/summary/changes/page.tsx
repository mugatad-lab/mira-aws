'use client';

import { use, useMemo, useEffect } from 'react';
import { useSearchParams, usePathname } from 'next/navigation';
import { useAppState } from '@/hooks/use-app-state';
import ProjectHeader from '@/components/dashboard/project-header';
import AllWorkTable from '@/components/dashboard/all-work-table';
import TicketDetailsPane from '@/components/dashboard/ticket-details-pane';
import { TicketType, TicketPriority, type Ticket } from '@/hooks/types';

interface PageProps { params: { id: string } }

function daysFromNow(days: number) {
  const now = new Date();
  const d = new Date(now);
  d.setDate(now.getDate() + days);
  return d;
}

function isWithin(dateIso: string | undefined, start: Date, end: Date) {
  if (!dateIso) return false;
  const d = new Date(dateIso);
  return d >= start && d <= end;
}

// Dynamic normalization helper that will be used inside the component
const createNormalizeStatus = (boardColumns: any[]) => (status: any): string => {
  if (!status) return '';
  const statusStr = String(status).toLowerCase().trim();
  
  // First check if this is a valid board column type
  if (boardColumns.length > 0) {
    const matchingColumn = boardColumns.find(col => 
      col.type.toLowerCase() === statusStr ||
      col.name.toLowerCase() === statusStr
    );
    if (matchingColumn) {
      return matchingColumn.type;
    }
  }
  
  // Fallback to legacy status mapping for backwards compatibility
  const statusMap: Record<string, string> = {
    'to do': 'todo',
    'to-do': 'todo',
    'in progress': 'in-progress',
    'inprogress': 'in-progress',
    'in_progress': 'in-progress',
    'obsolete testing': 'obstesting',
    'obsolete_testing': 'obstesting'
  };
  return statusMap[statusStr] || statusStr;
};

const normalizePriority = (priority: any): string => {
  if (!priority) return '';
  const priorityStr = String(priority).toLowerCase().trim();
  const priorityMap: Record<string, string> = {
    'highest': 'Highest',
    'high': 'High',
    'medium': 'Medium',
    'med': 'Medium',
    'normal': 'Medium',
    'low': 'Low',
    'lowest': 'Lowest'
  };
  return priorityMap[priorityStr] || String(priority);
};

const normalizeWorkType = (type: any): string => {
  if (!type) return '';
  const typeStr = String(type).toLowerCase().trim();
  const typeMap: Record<string, string> = {
    'task': 'task',
    'bug': 'bug',
    'story': 'story',
    'epic': 'epic',
    'subtask': 'subtask',
    'sub-task': 'subtask',
    'sub_task': 'subtask',
    'request': 'request',
    'feature': 'feature'
  };
  return typeMap[typeStr] || String(type);
};

export default function SummaryChangesPage({ params }: PageProps) {
  const resolved = use(params as any) as { id: string };
  const projectId = resolved.id;
  const searchParams = useSearchParams();
  const filter = (searchParams.get('filter') || '').toLowerCase();
  const pathname = usePathname();

  const { state, dispatch } = useAppState();
  const project = state.jiraState.projects.find(p => p.id === projectId) || state.uiState.currentProject;
  const selectedTicket = state.uiState.selectedTicket;

  // Clear selected ticket when navigating to this page
  useEffect(() => {
    dispatch({ type: 'SET_SELECTED_TICKET', payload: null });
  }, [pathname, dispatch]);

  // Get board columns for dynamic status normalization
  const currentBoard = state.jiraState.boards[0]; // or get the current project's board
  const boardColumns = currentBoard?.boardColumns || [];

  const now = new Date();
  const sevenDaysAgo = daysFromNow(-7);
  const sevenDaysAhead = daysFromNow(7);

  const status = searchParams.get('status') || '';
  
  // Get all filter parameters from URL
  const parentFilter = searchParams.get('parent');
  const parentIds = parentFilter ? parentFilter.split(',') : [];
  const priorityFilter = searchParams.get('priorities');
  const priorityIds = priorityFilter ? priorityFilter.split(',') : [];
  const statusFilter = searchParams.get('statuses');
  const statusIds = statusFilter ? statusFilter.split(',') : [];
  const workTypeFilter = searchParams.get('workTypes');
  const workTypeIds = workTypeFilter ? workTypeFilter.split(',') : [];
  const assigneeFilter = searchParams.get('assignees');
  const assigneeIds = assigneeFilter ? assigneeFilter.split(',') : [];

  // Make filtering reactive to state changes
  const filteredTickets = useMemo(() => {
    const ticketsAll = (state.jiraState.tickets || []).filter(t => t.projectId === projectId);

    // Create the dynamic normalizeStatus function
    const normalizeStatus = createNormalizeStatus(boardColumns);

    let filtered = ticketsAll.filter(t => {
    switch (filter) {
      case 'completed':
        return String(t.status) === 'done' && isWithin(t.updatedAt, sevenDaysAgo, now);
      case 'updated':
        return isWithin(t.updatedAt, sevenDaysAgo, now);
      case 'created':
        return isWithin(t.createdAt, sevenDaysAgo, now);
      case 'duesoon':
      case 'due-soon':
        return Boolean(t.dueDate) && isWithin(t.dueDate, now, sevenDaysAhead);
      case 'status':
        // Strictly filter by the status passed in the URL (from summary card/donut)
        return status ? normalizeStatus(t.status) === normalizeStatus(status) : true;
      default:
        return true;
    }
  });

  // Apply parent filter if present
  if (parentIds.length > 0) {
    const hasNoParentFilter = parentIds.includes('NO_PARENT');
    const selectedParentIds = parentIds.filter(id => id !== 'NO_PARENT');
    
    if (selectedParentIds.length > 0) {
      // Show ONLY subtasks of the selected parents - exclude all parent tickets
      filtered = filtered.filter(t => {
        const isSubtask = t.type === TicketType.Subtask || String(t.type).toLowerCase() === 'subtask';
        const hasMatchingParent = t.parentId && selectedParentIds.includes(t.parentId);
        return isSubtask && hasMatchingParent;
      });
      
      // Extra safety: explicitly remove any tickets that are the selected parents themselves
      filtered = filtered.filter(t => !selectedParentIds.includes(t.id));
    } else if (hasNoParentFilter) {
      // Show all tickets (no parent filtering applied)
      // Keep all tickets in the filteredTickets array
    } else {
      // No valid parent selection - show nothing
      filtered = [];
    }
  }

  // Apply additional filters from URL parameters
  // Filter by priorities
  if (priorityIds.length > 0) {
    filtered = filtered.filter(t => {
      const ticketPriority = normalizePriority(t.priority);
      return priorityIds.some(filterId => 
        normalizePriority(filterId) === ticketPriority
      );
    });
  }

  // Filter by statuses (in addition to the basic status filter above)
  {
    // If drilling down by a single status via donut, merge it with the multi-select statuses
    const effectiveStatusIds = Array.from(new Set([
      ...statusIds,
      ...(filter === 'status' && status ? [status] : [])
    ].filter(Boolean)));

    if (effectiveStatusIds.length > 0) {
    filtered = filtered.filter(t => {
      const ticketStatus = normalizeStatus(t.status);
      return effectiveStatusIds.some(filterId => 
        normalizeStatus(filterId) === ticketStatus
      );
    });
  }
  }

  // Filter by work types
  if (workTypeIds.length > 0) {
    filtered = filtered.filter(t => {
      const ticketType = normalizeWorkType(t.type);
      return workTypeIds.some(filterId => 
        normalizeWorkType(filterId) === ticketType
      );
    });
  }

  // Filter by assignees
  if (assigneeIds.length > 0) {
    const currentUser = state.jiraState.users[0];
    filtered = filtered.filter(t => {
      // Handle special assignee filters
      if (assigneeIds.includes('current-user')) {
        return t.assignee?.id === currentUser?.id;
      }
      if (assigneeIds.includes('unassigned')) {
        return !t.assignee;
      }
      // Handle group filters
      if (assigneeIds.some(a => a.includes('jira-software-users'))) {
        return true; // For now, include all users for group filters
      }
      // Handle specific assignee IDs
      return t.assignee && assigneeIds.some(filterId => 
        String(t.assignee?.id).trim() === String(filterId).trim()
      );
    });
  }

  // If Epic is selected OR the high-level filter is created/updated, append project epics so table aligns with KPI
  if (workTypeIds.some(w => normalizeWorkType(w) === 'epic') || filter === 'created' || filter === 'updated') {
    const epics = (state.jiraState.epics || []).filter(e => e.projectId === projectId);
    let epicRows = epics.map(e => ({
      id: e.id,
      title: e.name,
      description: '',
      type: 'epic' as any,
      status: 'epic' as any,
      priority: 'Medium' as any,
      assignee: undefined,
      reporter: state.jiraState.currentUser,
      labels: [],
      isArchived: false,
      boardId: state.jiraState.boards?.[0]?.id || '',
      projectId: projectId,
      createdAt: (e as any).createdAt,
      updatedAt: (e as any).updatedAt,
      dueDate: (e as any).dueDate,
    }));

    // Respect the top-level quick filter for time/status
    epicRows = epicRows.filter(t => {
      switch (filter) {
        case 'completed':
          return false;
        case 'updated':
          return isWithin(t.updatedAt, sevenDaysAgo, now);
        case 'created':
          return isWithin(t.createdAt, sevenDaysAgo, now);
        case 'duesoon':
        case 'due-soon':
          return Boolean(t.dueDate) && isWithin(t.dueDate as any, now, sevenDaysAhead);
        case 'status':
          return status ? normalizeStatus(t.status) === normalizeStatus(status) : true;
        default:
          return true;
      }
    });

    // Also respect explicit status filters passed via URL (e.g., statuses=in-progress)
    {
      const effectiveStatusIds = Array.from(new Set([
        ...statusIds,
        ...(filter === 'status' && status ? [status] : [])
      ].filter(Boolean)));
      if (effectiveStatusIds.length > 0) {
        epicRows = epicRows.filter(t => effectiveStatusIds.some(s => normalizeStatus(s) === normalizeStatus(t.status)));
      }
    }

    filtered = [...filtered, ...epicRows];
  }

    return filtered;
  }, [
    state.jiraState.tickets, 
    projectId, 
    filter, 
    status, 
    sevenDaysAgo, 
    now, 
    sevenDaysAhead,
    parentIds,
    priorityIds,
    statusIds,
    workTypeIds,
    assigneeIds,
    state.jiraState.users,
    boardColumns  // Add boardColumns to dependency array
  ]);

  const titleMap: Record<string, string> = {
    'completed': 'Completed (last 7 days)',
    'updated': 'Updated (last 7 days)',
    'created': 'Created (last 7 days)',
    'duesoon': 'Due soon (next 7 days)',
    'status': status ? `Status: ${status.replace('-', ' ')}` : 'All statuses'
  };
  const title = titleMap[filter] || 'All changes';

  // Handle ticket updates from details pane
  const handleTicketUpdate = (updates: Partial<Ticket>) => {
    if (!selectedTicket) return;
    
    const updatedTicket = {
      ...selectedTicket,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    
    dispatch({
      type: 'UPDATE_TICKET',
      payload: updatedTicket,
    });
  };

  return (
    <div className="flex flex-col h-full">
      <ProjectHeader activeTab="summary" projectName={project?.name} />
      <div className="flex flex-1 overflow-hidden">
        {/* Table Section */}
        <div className="flex-1 overflow-auto p-6">
          <div className="mb-4">
            <div className="text-xl font-semibold">{title}</div>
            <div className="text-sm text-gray-600">{filteredTickets.length} item{filteredTickets.length !== 1 ? 's' : ''}</div>
          </div>
          <AllWorkTable tickets={filteredTickets} defaultStatus={filter === 'status' && status ? (status as any) : undefined} />
        </div>
        
        {/* Details Pane */}
        {selectedTicket && (
          <TicketDetailsPane
            key={pathname}
            ticket={selectedTicket}
            onClose={() => {
              dispatch({ type: 'SET_SELECTED_TICKET', payload: null });
            }}
            onUpdate={handleTicketUpdate}
          />
        )}
      </div>
    </div>
  );
}


