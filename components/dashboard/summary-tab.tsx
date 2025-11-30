'use client';

import { useMemo, useState, useEffect } from 'react';
import { useAppState } from '@/hooks/use-app-state';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import ProjectHeader from './project-header';
import SummaryFilterModal, { SummaryFilterState } from './summary-filter-modal';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CheckCircle2, RefreshCw, PlusCircle, CalendarClock, Zap, CheckSquare, Bug, BookOpen, ListChecks, Filter, X } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { TicketPriority, TicketType, HistoryItem, SprintStatus, Ticket, Epic } from '@/hooks/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import Link from 'next/link';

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

export default function SummaryTab() {
  const { state } = useAppState();

  // Get board columns for dynamic status normalization
  const currentBoard = state.jiraState.boards[0]; // or get the current project's board
  const boardColumns = currentBoard?.boardColumns || [];
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tickets = state.jiraState.tickets;
  const history = state.jiraState.history as HistoryItem[];
  const project = state.uiState.currentProject ?? state.jiraState.projects[0] ?? null;
  const projectId = project?.id;
  const currentUser = state.jiraState.users[0];

  // Initialize filter state from URL params
  const [filters, setFilters] = useState<SummaryFilterState>({
    assignees: [],
    created: null,
    dueDate: null,
    updated: null,
    parent: [],
    priorities: [],
    statuses: [],
    workTypes: []
  });

  // Load filters from URL on mount
  useEffect(() => {
    const urlFilters: SummaryFilterState = {
      assignees: searchParams.get('assignees')?.split(',').filter(Boolean) || [],
      created: null, // TODO: Parse date filters from URL
      dueDate: null,
      updated: null,
      parent: searchParams.get('parent')?.split(',').filter(Boolean) || [],
      priorities: (searchParams.get('priorities')?.split(',').filter(Boolean) || []) as TicketPriority[],
      statuses: searchParams.get('statuses')?.split(',').filter(Boolean) || [],
      workTypes: (searchParams.get('workTypes')?.split(',').filter(Boolean) || []) as TicketType[]
    };
    setFilters(urlFilters);
  }, [searchParams]);

  // Update URL when filters change
  const handleFiltersChange = (newFilters: SummaryFilterState) => {
    setFilters(newFilters);
    
    const params = new URLSearchParams();
    if (newFilters.assignees.length > 0) params.set('assignees', newFilters.assignees.join(','));
    if (newFilters.priorities.length > 0) params.set('priorities', newFilters.priorities.join(','));
    if (newFilters.statuses.length > 0) params.set('statuses', newFilters.statuses.join(','));
    if (newFilters.workTypes.length > 0) params.set('workTypes', newFilters.workTypes.join(','));
    if (newFilters.parent.length > 0) params.set('parent', newFilters.parent.join(','));
    // TODO: Add date filter params
    
    const newUrl = `${pathname}${params.toString() ? '?' + params.toString() : ''}`;
    router.replace(newUrl);
  };

  // Clear all filters
  const handleClearAllFilters = () => {
    const clearedFilters: SummaryFilterState = {
      assignees: [],
      created: null,
      dueDate: null,
      updated: null,
      parent: [],
      priorities: [],
      statuses: [],
      workTypes: []
    };
    handleFiltersChange(clearedFilters);
  };

  // Helper function to build URLs with current filter parameters
  const buildChangesUrl = (filterType: string) => {
    if (!projectId) return '#';
    
    const params = new URLSearchParams();
    params.set('filter', filterType);
    
    // Propagate active filters so the changes table matches card counts
    if (filters.assignees.length > 0) params.set('assignees', filters.assignees.join(','));
    if (filters.priorities.length > 0) params.set('priorities', filters.priorities.join(','));
    if (filters.statuses.length > 0) params.set('statuses', filters.statuses.join(','));
    if (filters.workTypes.length > 0) params.set('workTypes', filters.workTypes.join(','));
    if (filters.parent.length > 0) params.set('parent', filters.parent.join(','));
    
    return `/projects/${projectId}/summary/changes?${params.toString()}`;
  };

  // Build status drilldown URL that preserves current filters and adds clicked status
  const buildStatusDrilldownUrl = (statusKey: string) => {
    if (!projectId) return '#';
    const params = new URLSearchParams();
    params.set('filter', 'status');
    params.set('status', statusKey);
    if (filters.assignees.length > 0) params.set('assignees', filters.assignees.join(','));
    if (filters.priorities.length > 0) params.set('priorities', filters.priorities.join(','));
    if (filters.statuses.length > 0) params.set('statuses', filters.statuses.join(','));
    if (filters.workTypes.length > 0) params.set('workTypes', filters.workTypes.join(','));
    if (filters.parent.length > 0) params.set('parent', filters.parent.join(','));
    return `/projects/${projectId}/summary/changes?${params.toString()}`;
  };

  // Get active filter count
  const getActiveFilterCount = () => {
    let count = 0;
    count += filters.assignees.length;
    count += filters.priorities.length;
    count += filters.statuses.length;
    count += filters.workTypes.length;
    count += filters.parent.length;
    if (filters.created) count += 1;
    if (filters.dueDate) count += 1;
    if (filters.updated) count += 1;
    return count;
  };

  // Normalization helpers for all filter types - now dynamic based on board columns
  const normalizeStatus = (status: any): string => {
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
    // Map priority variations to enum values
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
    // Map work type variations to enum values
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

  const normalizeAssignee = (assigneeId: any): string => {
    if (!assigneeId) return '';
    return String(assigneeId).trim();
  };

  // Check if date is within filter range
  const isDateWithinFilter = (dateIso: string | undefined, dateFilter: SummaryFilterState['created']) => {
    if (!dateIso || !dateFilter) return true;
    
    const date = new Date(dateIso);
    const now = new Date();
    
    switch (dateFilter.type) {
      case 'within-last':
        if (!dateFilter.value || !dateFilter.unit) return true;
        const withinDate = new Date(now);
        if (dateFilter.unit === 'days') {
          withinDate.setDate(now.getDate() - dateFilter.value);
        } else if (dateFilter.unit === 'weeks') {
          withinDate.setDate(now.getDate() - (dateFilter.value * 7));
        } else if (dateFilter.unit === 'months') {
          withinDate.setMonth(now.getMonth() - dateFilter.value);
        }
        return date >= withinDate && date <= now;
      
      case 'more-than':
        if (!dateFilter.value || !dateFilter.unit) return true;
        const moreThanDate = new Date(now);
        if (dateFilter.unit === 'days') {
          moreThanDate.setDate(now.getDate() - dateFilter.value);
        } else if (dateFilter.unit === 'weeks') {
          moreThanDate.setDate(now.getDate() - (dateFilter.value * 7));
        } else if (dateFilter.unit === 'months') {
          moreThanDate.setMonth(now.getMonth() - dateFilter.value);
        }
        return date < moreThanDate;
      
      case 'between':
        if (!dateFilter.startDate || !dateFilter.endDate) return true;
        return date >= dateFilter.startDate && date <= dateFilter.endDate;
      
      default:
        return true;
    }
  };

  // Apply filters to tickets
  const applyFilters = (ticketsToFilter: typeof tickets) => {
    let filtered = ticketsToFilter;

    // Filter by assignees
    if (filters.assignees.length > 0) {
      filtered = filtered.filter(t => {
        // Handle special assignee filters
        if (filters.assignees.includes('current-user')) {
          return t.assignee?.id === currentUser?.id;
        }
        if (filters.assignees.includes('unassigned')) {
          return !t.assignee;
        }
        // Handle group filters (like jira-software-users-turingservices)
        if (filters.assignees.some(a => a.includes('jira-software-users'))) {
          return true; // For now, include all users for group filters
        }
        // Handle specific assignee IDs
        return t.assignee && filters.assignees.some(filterId => 
          normalizeAssignee(t.assignee?.id) === normalizeAssignee(filterId)
        );
      });
    }

    // Filter by priorities
    if (filters.priorities.length > 0) {
      filtered = filtered.filter(t => {
        const ticketPriority = normalizePriority(t.priority);
        return filters.priorities.some(filterPriority => 
          normalizePriority(filterPriority) === ticketPriority
        );
      });
    }

    // Filter by statuses
    if (filters.statuses.length > 0) {
      filtered = filtered.filter(t => {
        const ticketStatus = normalizeStatus(t.status);
        return filters.statuses.some(filterStatus => 
          normalizeStatus(filterStatus) === ticketStatus
        );
      });
    }

    // Filter by work types
    if (filters.workTypes.length > 0) {
      filtered = filtered.filter(t => {
        const ticketType = normalizeWorkType(t.type);
        return filters.workTypes.some(filterType => 
          normalizeWorkType(filterType) === ticketType
        );
      });
    }

    // Filter by created date
    if (filters.created) {
      filtered = filtered.filter(t => isDateWithinFilter(t.createdAt, filters.created));
    }

    // Filter by due date
    if (filters.dueDate) {
      filtered = filtered.filter(t => isDateWithinFilter(t.dueDate, filters.dueDate));
    }

    // Filter by updated date
    if (filters.updated) {
      filtered = filtered.filter(t => isDateWithinFilter(t.updatedAt, filters.updated));
    }

    // Filter by parent: when active, show ONLY subtasks whose parent is selected. Never include the parent itself.
    if (filters.parent.length > 0) {
      const hasNoParentFilter = filters.parent.includes('NO_PARENT');
      const selectedParentIds = filters.parent.filter(v => v !== 'NO_PARENT');
      
      if (selectedParentIds.length > 0) {
        // Show ONLY subtasks of the selected parents - exclude all parent tickets
        filtered = filtered.filter(t => {
          // Must be a subtask type AND have a parent that matches one of the selected IDs
          const isSubtask = t.type === TicketType.Subtask || String(t.type).toLowerCase() === 'subtask';
          const hasMatchingParent = t.parentId && selectedParentIds.includes(t.parentId);
  
          
          return isSubtask && hasMatchingParent;
        });
        
        // Extra safety: explicitly remove any tickets that are the selected parents themselves
        filtered = filtered.filter(t => !selectedParentIds.includes(t.id));
      } else if (hasNoParentFilter) {
        // Show all tickets (no parent filtering applied)
        // Keep all tickets in the filtered array
      } else {
        // No valid parent selection - show nothing
        filtered = [];
      }
    }

    return filtered;
  };

  // Scope all calculations to the current project and apply filters
  const projectTickets = useMemo(() => {
    

    const projectFilteredTickets = tickets.filter(t => t.projectId === projectId);
    return applyFilters(projectFilteredTickets);
  }, [tickets, projectId, filters, currentUser]);

  const projectHistory = useMemo(() => {
    if (!projectId || !history) return [] as HistoryItem[];
    return history.filter(h => (h.ticket?.projectId === projectId) || (h.project?.id === projectId));
  }, [history, projectId]);

  const now = new Date();
  const sevenDaysAgo = daysFromNow(-7);
  const sevenDaysAhead = daysFromNow(7);

  // Tickets used for KPI calculations: include epics when the Epic work type is selected
  const kpiTickets = useMemo(() => {
    const base: Array<{ id: string; title?: string; status?: any; createdAt?: string; updatedAt?: string; dueDate?: string | undefined }> = [...projectTickets];
    const includeEpics = filters.workTypes.length > 0 && filters.workTypes.some(w => normalizeWorkType(w) === 'epic');
    if (includeEpics && projectId) {
      const epics = (state.jiraState.epics || []).filter(e => e.projectId === projectId);
      const mapped = epics.map(e => ({ id: e.id, title: e.name, status: 'epic', createdAt: (e as any).createdAt, updatedAt: (e as any).updatedAt, dueDate: (e as any).dueDate }));
      base.push(...mapped);
    }
    return base;
  }, [projectTickets, state.jiraState.epics, projectId, filters.workTypes]);

  const stats = useMemo(() => {
    // Use kpiTickets so epics are only included when 'epic' type is selected
    const base = kpiTickets as Array<{ status?: any; createdAt?: string; updatedAt?: string; dueDate?: string | undefined }>;
    const completed = base.filter(t => normalizeStatus(t.status) === 'done' && isWithin(t.updatedAt as any, sevenDaysAgo, now)).length;
    const updated = base.filter(t => isWithin(t.updatedAt as any, sevenDaysAgo, now)).length;
    const created = base.filter(t => isWithin(t.createdAt as any, sevenDaysAgo, now)).length;
    const dueSoon = base.filter(t => t.dueDate && isWithin(t.dueDate as any, now, sevenDaysAhead)).length;
    return { completed, updated, created, dueSoon };
  }, [kpiTickets, now, sevenDaysAgo, sevenDaysAhead]);

  const statusOverview = useMemo(() => {
    // Use dynamic board columns with fallback for ordering
    const orderedStatuses = boardColumns.length > 0 
      ? boardColumns.map(column => column.type)
      : ['todo', 'in-progress', 'testing', 'done', 'bugs', 'review', 'obstesting'];
    
    const byStatus: Record<string, number> = {};
    orderedStatuses.forEach(k => { byStatus[k] = 0; });
    
    projectTickets.forEach(t => {
      const key = normalizeStatus(t.status);
      if (byStatus[key] === undefined) byStatus[key] = 0;
      byStatus[key] += 1;
    });
    
    const total = projectTickets.length;
    
    // Dynamic status colors based on board columns
    const getStatusColor = (status: string): string => {
      switch (status) {
        case "in-progress":
          return "#60a5fa"  // blue-400
        case "done":
          return "#22c55e"  // green-500
        case "testing":
          return "#f59e0b"  // amber-500
        case "bugs":
          return "#ef4444"  // red-500
        case "todo":
          return "#9ca3af"  // gray-400
        case "review":
          return "#a78bfa"  // violet-400
        case "obstesting":
          return "#78716c"  // stone-500
        default:
          return "#e5e7eb"  // gray-200
      }
    };

    const statusColors: Record<string, string> = {};
    orderedStatuses.forEach(status => {
      statusColors[status] = getStatusColor(status);
    });

    // Build conic-gradient parts for donut
    let angle = 0;
    const parts: string[] = [];
    orderedStatuses.forEach(k => {
      const pct = total > 0 ? (byStatus[k] || 0) / total : 0;
      const deg = pct * 360;
      if (deg > 0) {
        const color = statusColors[k] || '#e5e7eb';
        parts.push(`${color} ${angle}deg ${angle + deg}deg`);
        angle += deg;
      }
    });
    
    const gradient = parts.length > 0 ? `conic-gradient(${parts.join(', ')})` : 'conic-gradient(#e5e7eb 0deg 360deg)';
    return { total, byStatus, orderedStatuses, gradient, statusColors } as { total: number; byStatus: Record<string, number>; orderedStatuses: string[]; gradient: string; statusColors: Record<string,string> };
  }, [projectTickets, boardColumns]);

  // Friendly message builder for history items
  const formatHistoryLine = (h: any): string => {
    const field = h.field || '';
    const oldV = h.oldValue ?? '';
    const newV = h.newValue ?? '';
    switch (String(h.action)) {
      case 'create':
      case 'CREATE':
        if (field === 'epic' && h.project?.id === projectId) {
          return `created epic: ${newV}`.trim();
        }
        return `created ${h.ticket?.id || 'a work item'}`;
      case 'create_form':
      case 'CREATE_FORM':
        return `created form "${h.form?.name || h.newValue || 'Unknown'}"`;
      case 'delete_form':
      case 'DELETE_FORM':
        return `deleted form "${h.form?.name || h.oldValue || 'Unknown'}"`;
      case 'activate_form':
      case 'ACTIVATE_FORM':
        return `activated form "${h.form?.name || 'Unknown'}"`;
      case 'deactivate_form':
      case 'DEACTIVATE_FORM':
        return `deactivated form "${h.form?.name || 'Unknown'}"`;
      case 'update_form':
      case 'UPDATE_FORM':
        return `updated form "${h.form?.name || h.newValue || 'Unknown'}"`;
      case 'update':
      case 'UPDATE':
        return `updated field "${field}"`;
      case 'assign':
      case 'ASSIGN':
        return `changed the Assignee to ${newV || h.ticket?.assignee?.name || ''}`.trim();
      case 'change_status':
      case 'CHANGE_STATUS':
        return `moved status to ${newV || h.ticket?.status || ''}`.trim();
      case 'add_label':
      case 'ADD_LABEL':
        return `added label ${newV}`;
      case 'remove_label':
      case 'REMOVE_LABEL':
        return `removed label ${oldV}`;
      case 'comment':
      case 'COMMENT':
        return `added a comment`;
      default:
        return `${h.action || 'updated'} ${field ? `field "${field}"` : ''}`.trim();
    }
  };

  const timeAgo = (iso: string | undefined) => {
    if (!iso) return '';
    const diff = Date.now() - new Date(iso).getTime();
    const m = Math.floor(diff / 60000);
    if (m < 1) return 'less than a minute ago';
    if (m < 60) return `${m} minute${m === 1 ? '' : 's'} ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h} hour${h === 1 ? '' : 's'} ago`;
    const d = Math.floor(h / 24);
    return `${d} day${d === 1 ? '' : 's'} ago`;
  };

  const recentActivity = useMemo(() => {
    // Always merge explicit history with derived ticket updates so actions show immediately
    // Build a quick lookup for latest ticket status/title by id
    const ticketById = new Map<string, { status?: any; title?: string }>();
    (projectTickets || []).forEach(t => ticketById.set(t.id, { status: t.status, title: t.title }));
    // Only keep activity for tickets currently visible after filters
    const visibleIds = new Set<string>((projectTickets || []).map(t => t.id));

    const historyEvents = (projectHistory || []).map((h) => {
      const id = h.ticket?.id || h.form?.id;
      const latest = (h.ticket?.id && ticketById.get(h.ticket.id)) || undefined;
      const when = new Date(h.createdAt || h.updatedAt || new Date()).toISOString();
      // Normalize create text to include id and title for consistent dedupe
      const isCreate = String(h.action).toLowerCase() === 'create';
      const formattedText = formatHistoryLine(h);

      const normalizedText = isCreate
        ? formattedText || `created ${id || ''}${latest?.title ? `: ${latest.title}` : (h.ticket as Ticket)?.title ? `: ${(h.ticket as Ticket).title}` : (h.ticket as Epic)?.name ? `: ${(h.ticket as Epic).name}` : ''}`.trim()
        : formattedText;
      return {
        id: `hist-${h.id}`,
        actor: h.author?.name || currentUser?.name || '',
        text: normalizedText,
        when,
        ticketId: id,
        ticketTitle: latest?.title || (h.ticket as Ticket)?.title || (h.ticket as Epic)?.name || h.form?.name,
        status: latest?.status || (h.ticket as Ticket)?.status || (h.form ? (h.form.isActive ? 'Active' : 'Inactive') : undefined)
      };
    }).filter(e => {
      if (!e.ticketId) return false;
      if (e.ticketId.startsWith('FORM-')) return true;
      return visibleIds.has(e.ticketId);
    });

    // Track which tickets have explicit CREATE history so we can drop duplicate derived "created" entries
    const createdFromHistory = new Set(
      (projectHistory || [])
        .filter(h => String(h.action).toLowerCase() === 'create' && h.ticket?.id)
        .map(h => h.ticket!.id)
    );

    const ticketEvents = (projectTickets || []).map((t) => {
      const createdVsUpdated = !t.updatedAt || t.updatedAt === t.createdAt ? 'created' : 'updated';
      const when = createdVsUpdated === 'created' ? t.createdAt : t.updatedAt;
      return {
        id: `t-${t.id}-${when}`,
        actor: t.reporter?.name || currentUser?.name || '',
        text: createdVsUpdated === 'created' ? `created ${t.id}: ${t.title}` : `updated ${t.title}`,
        when,
        ticketId: t.id,
        ticketTitle: t.title,
        status: t.status
      };
    });

    // Add epic events to recent activity only when 'epic' work type is selected
    const includeEpicEvents = (filters.workTypes || []).some(w => normalizeWorkType(w) === 'epic');
    const projectEpics = includeEpicEvents ? (state.jiraState.epics || []).filter(e => e.projectId === projectId) : [];
    let epicEvents = projectEpics.map((e) => {
      const createdVsUpdated = !e.updatedAt || e.updatedAt === e.createdAt ? 'created' : 'updated';
      const when = createdVsUpdated === 'created' ? e.createdAt : e.updatedAt;
      return {
        id: `e-${e.id}-${when}`,
        actor: currentUser?.name || '',
        text: createdVsUpdated === 'created' ? `created epic ${e.id}: ${e.name}` : `updated epic ${e.name}`,
        when,
        ticketId: e.id,
        ticketTitle: e.name,
        status: 'epic' as any
      };
    });
    // If not including epics, ensure no epic events leak in
    if (!includeEpicEvents) {
      epicEvents = [];
    }

    // Combine, filter to last 7 days, sort by time desc, de-dupe, and cap at 10
    const combined = [...historyEvents, ...ticketEvents, ...epicEvents]
      .filter((e) => {
        if (!e.when) return false;
        const t = new Date(e.when).getTime();
        return t >= sevenDaysAgo.getTime() && t <= now.getTime();
      })
      .sort((a, b) => new Date(b.when!).getTime() - new Date(a.when!).getTime());

    const seen = new Set<string>();
    const unique = [] as typeof combined;
    for (const e of combined) {
      // Skip derived "created" if we already have a CREATE history for this ticket
      const isDerivedCreate = e.text.startsWith('created ') && e.id.startsWith('t-');
      if (isDerivedCreate && e.ticketId && createdFromHistory.has(e.ticketId)) {
        continue;
      }

      const key = `${e.ticketId}-${e.text.startsWith('created ') ? 'created' : e.text}-${new Date(e.when!).toISOString().slice(0,16)}`;
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(e);
      }
      if (unique.length >= 10) break;
    }
    return unique;
  }, [projectHistory, projectTickets, currentUser?.name, sevenDaysAgo, now, filters.assignees]);

  const priorityBreakdown = useMemo(() => {
    const levels: TicketPriority[] = ['Highest','High','Medium','Low','Lowest'] as any;
    const counts: Record<TicketPriority, number> = {
      Highest: 0, High: 0, Medium: 0, Low: 0, Lowest: 0
    };
    projectTickets.forEach(t => { counts[t.priority] = (counts[t.priority] ?? 0) + 1; });
    const max = Math.max(1, ...levels.map(l => counts[l] || 0));
    const data = levels.map(l => ({ name: l, value: counts[l] || 0 }));
    return { levels, counts, max, data };
  }, [projectTickets]);

  const typeDistribution = useMemo(() => {
    // Reflect only the filtered tickets
    const types: TicketType[] = ['task','bug','story','epic','subtask','request','feature'] as any;
    const counts: Record<TicketType, number> = { task: 0, bug: 0, story: 0, epic: 0, subtask: 0, request: 0, feature: 0 };
    projectTickets.forEach(t => {
      const key = (t.type as TicketType);
      counts[key] = (counts[key] ?? 0) + 1;
    });
    const total = Math.max(1, projectTickets.length);
    return { types, counts, total };
  }, [projectTickets]);

  const teamWorkload = useMemo(() => {
    const map = new Map<string, number>();
    projectTickets.forEach(t => {
      const key = t.assignee?.name || 'Unassigned';
      map.set(key, (map.get(key) || 0) + 1);
    });
    const list = Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
    const total = Math.max(1, projectTickets.length);
    return { list, total };
  }, [projectTickets]);

  // Epic progress data
  const epicProgress = useMemo(() => {
    if (!projectId) return [] as Array<{ name: string; done: number; inProgress: number; todo: number; total: number }>;
    const epics = (state.jiraState.epics || []).filter(e => e.projectId === projectId);
    const rows = epics.map(e => {
      const ticketsForEpic = (projectTickets || []).filter(t => t.epicId === e.id);
      const total = ticketsForEpic.length;
      const done = ticketsForEpic.filter(t => normalizeStatus(t.status) === 'done').length;
      const inProgress = ticketsForEpic.filter(t => normalizeStatus(t.status) === 'in-progress').length;
      const todo = Math.max(0, total - done - inProgress);
      return { name: e.name, done, inProgress, todo, total };
    }).filter(r => r.total > 0); // Show only epics that have tickets after filters
    return rows;
  }, [state.jiraState.epics, projectTickets, projectId]);

  return (
    <div className="flex-1 overflow-auto">
      <ProjectHeader activeTab="summary" projectName={project?.name} />

      {/* Filter Controls */}
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <SummaryFilterModal onFiltersChange={handleFiltersChange} activeFilters={filters}>
              <Button 
                variant="outline" 
                size="sm" 
                className={`flex items-center gap-2 ${getActiveFilterCount() > 0 ? 'border-blue-600 text-blue-600' : ''}`}
              >
                <Filter className="w-4 h-4" />
                Filter
                {getActiveFilterCount() > 0 && (
                  <Badge variant="secondary" className="bg-blue-100 text-blue-700 text-xs px-2 py-0.5">
                    {getActiveFilterCount()}
                  </Badge>
                )}
              </Button>
            </SummaryFilterModal>

            {/* Active Filter Badges */}
            {getActiveFilterCount() > 0 && (
              <div className="flex items-center gap-2 flex-wrap">
                {filters.assignees.map(assignee => (
                  <Badge key={assignee} variant="outline" className="flex items-center gap-1">
                    Assignee = {assignee === 'current-user' ? 'Current User' : assignee === 'unassigned' ? 'Unassigned' : assignee}
                    <X 
                      className="w-3 h-3 cursor-pointer" 
                      onClick={() => handleFiltersChange({
                        ...filters,
                        assignees: filters.assignees.filter(a => a !== assignee)
                      })}
                    />
                  </Badge>
                ))}
                {filters.priorities.map(priority => (
                  <Badge key={priority} variant="outline" className="flex items-center gap-1">
                    Priority = {priority}
                    <X 
                      className="w-3 h-3 cursor-pointer" 
                      onClick={() => handleFiltersChange({
                        ...filters,
                        priorities: filters.priorities.filter(p => p !== priority)
                      })}
                    />
                  </Badge>
                ))}
                {filters.statuses.map(status => (
                  <Badge key={status} variant="outline" className="flex items-center gap-1">
                    Status = {status}
                    <X 
                      className="w-3 h-3 cursor-pointer" 
                      onClick={() => handleFiltersChange({
                        ...filters,
                        statuses: filters.statuses.filter(s => s !== status)
                      })}
                    />
                  </Badge>
                ))}
                {filters.workTypes.map(workType => (
                  <Badge key={workType} variant="outline" className="flex items-center gap-1">
                    Work type = {workType}
                    <X 
                      className="w-3 h-3 cursor-pointer" 
                      onClick={() => handleFiltersChange({
                        ...filters,
                        workTypes: filters.workTypes.filter(w => w !== workType)
                      })}
                    />
                  </Badge>
                ))}
                {filters.created && (
                  <Badge variant="outline" className="flex items-center gap-1">
                    Created = {filters.created.type}
                    <X 
                      className="w-3 h-3 cursor-pointer" 
                      onClick={() => handleFiltersChange({
                        ...filters,
                        created: null
                      })}
                    />
                  </Badge>
                )}
                {filters.dueDate && (
                  <Badge variant="outline" className="flex items-center gap-1">
                    Due date = {filters.dueDate.type}
                    <X 
                      className="w-3 h-3 cursor-pointer" 
                      onClick={() => handleFiltersChange({
                        ...filters,
                        dueDate: null
                      })}
                    />
                  </Badge>
                )}
                {filters.updated && (
                  <Badge variant="outline" className="flex items-center gap-1">
                    Updated = {filters.updated.type}
                    <X 
                      className="w-3 h-3 cursor-pointer" 
                      onClick={() => handleFiltersChange({
                        ...filters,
                        updated: null
                      })}
                    />
                  </Badge>
                )}
                {filters.parent.map(parent => {
                  const parentTicket = parent === 'NO_PARENT' ? null : tickets.find(t => t.id === parent);
                  const displayName = parent === 'NO_PARENT' ? 'No parent' : (parentTicket ? `${parentTicket.id}: ${parentTicket.title}` : parent);
                  return (
                    <Badge key={parent} variant="outline" className="flex items-center gap-1">
                      Parent = {displayName}
                      <X 
                        className="w-3 h-3 cursor-pointer" 
                        onClick={() => handleFiltersChange({
                          ...filters,
                          parent: filters.parent.filter(p => p !== parent)
                        })}
                      />
                    </Badge>
                  );
                })}
              </div>
            )}
          </div>

          {getActiveFilterCount() > 0 && (
            <Button variant="ghost" size="sm" onClick={handleClearAllFilters} className="text-gray-600 hover:text-gray-900">
              Clear all filters
            </Button>
          )}
        </div>
      </div>

      <div className="p-6 grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* KPI cards */}
        <Card className="p-4">
          <Link href={buildChangesUrl('completed')} className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-green-100 text-green-600 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm text-gray-600">completed</div>
              <div className="text-2xl font-semibold">{stats.completed}</div>
              <div className="text-xs text-gray-500">in the last 7 days</div>
            </div>
          </Link>
        </Card>
        <Card className="p-4">
          <Link href={buildChangesUrl('updated')} className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center">
              <RefreshCw className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm text-gray-600">updated</div>
              <div className="text-2xl font-semibold">{stats.updated}</div>
              <div className="text-xs text-gray-500">in the last 7 days</div>
            </div>
          </Link>
        </Card>
        <Card className="p-4">
          <Link href={buildChangesUrl('created')} className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center">
              <PlusCircle className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm text-gray-600">created</div>
              <div className="text-2xl font-semibold">{stats.created}</div>
              <div className="text-xs text-gray-500">in the last 7 days</div>
            </div>
          </Link>
        </Card>
        <Card className="p-4">
          <Link href={buildChangesUrl('duesoon')} className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center">
              <CalendarClock className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm text-gray-600">due soon</div>
              <div className="text-2xl font-semibold">{stats.dueSoon}</div>
              <div className="text-xs text-gray-500">in the next 7 days</div>
            </div>
          </Link>
        </Card>

        {/* Status overview & Recent activity */}
        <Card className="p-4 col-span-1 lg:col-span-2">
          <div className="text-lg font-semibold mb-4">Status overview</div>
          <div className="flex items-center gap-6">
            {/* Interactive SVG donut chart */}
            <div className="relative w-40 h-40 overflow-visible">
              <svg width="160" height="160" className="transform -rotate-90 overflow-visible" style={{ overflow: 'visible' }}>
                {(() => {
                  const radius = 70;
                  const strokeWidth = 20;
                  const center = 80;
                  const circumference = 2 * Math.PI * radius;
                  let currentAngle = 0;
                  
                  return statusOverview.orderedStatuses.map((status) => {
                    const count = statusOverview.byStatus[status] || 0;
                    if (count === 0) return null;
                    
                    const percentage = count / statusOverview.total;
                    const strokeDasharray = `${percentage * circumference} ${circumference}`;
                    const strokeDashoffset = -currentAngle * circumference;
                    const color = statusOverview.statusColors[status] || '#e5e7eb';
                    
                    currentAngle += percentage;
                    
                    return (
                      <circle
                        key={status}
                        cx={center}
                        cy={center}
                        r={radius}
                        fill="none"
                        stroke={color}
                        strokeWidth={strokeWidth}
                        strokeDasharray={strokeDasharray}
                        strokeDashoffset={strokeDashoffset}
                        className="cursor-pointer transition-transform duration-200 hover:scale-[1.08] hover:drop-shadow-lg relative z-10"
                        style={{ transformOrigin: `${center}px ${center}px` }}
                        onClick={() => {
                          if (!projectId) return;
                          const url = buildStatusDrilldownUrl(status);
                          router.push(url);
                        }}
                      >
                        <title>{`${(() => {
                          // Get display name from board columns if available
                          if (boardColumns.length > 0) {
                            const column = boardColumns.find(col => col.type === status);
                            if (column) return column.name;
                          }
                          // Fallback to legacy display names
                          if (status === 'review') return 'frontend review';
                          if (status === 'obstesting') return 'obsolete testing';
                          return status.replace('-', ' ');
                        })()}: ${count} item${count !== 1 ? 's' : ''}`}</title>
                      </circle>
                    );
                  });
                })()}
              </svg>
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="text-center">
                  <div className="text-3xl font-semibold">{statusOverview.total}</div>
                  <div className="text-xs text-gray-500">Total work items</div>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm">
              {(statusOverview.orderedStatuses || Object.keys(statusOverview.byStatus)).map((k) => {
                // Get display name from board columns if available
                const getDisplayName = (status: string): string => {
                  if (boardColumns.length > 0) {
                    const column = boardColumns.find(col => col.type === status);
                    if (column) {
                      return column.name;
                    }
                  }
                  // Fallback to legacy display names
                  if (status === 'review') return 'frontend review';
                  if (status === 'obstesting') return 'obsolete testing';
                  return status.replace('-', ' ');
                };

                return (
                  <div key={k} className="flex items-center gap-2">
                    <span className="inline-block w-2 h-2 rounded-sm" style={{ backgroundColor: statusOverview.statusColors[k] || '#e5e7eb' }} />
                    <span className="capitalize">{getDisplayName(k)}</span>
                    <span className="text-gray-500">{statusOverview.byStatus[k] || 0}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </Card>
        <Card className="p-4 col-span-1 lg:col-span-2">
          <div className="text-lg font-semibold mb-1">Recent activity</div>
          <div className="text-sm text-gray-600 mb-3">Stay up to date with what's happening across the project.</div>
          <div className="space-y-3 max-h-64 overflow-y-auto pr-2 custom-scrollbar">
            {recentActivity.length === 0 && (
              <div className="text-sm text-gray-500">No recent activity</div>
            )}
            {recentActivity.map((a, idx) => (
              <div key={`${a.id}-${idx}`} className="">
                <div className="flex items-center gap-2 text-sm">
                  <div className="w-6 h-6 rounded-full bg-orange-400 text-white flex items-center justify-center text-xs font-semibold">{(a.actor || 'U').charAt(0)}</div>
                  <span className="text-blue-600 font-medium">{a.actor || 'User'}</span>
                  <span className="text-gray-800">{a.text}</span>
                  {a.ticketId && (
                    <span className="ml-2 text-blue-600 underline cursor-pointer">{a.ticketId}{a.ticketTitle ? `: ${a.ticketTitle}` : ''}</span>
                  )}
                  {a.status && (
                    <span className="ml-2 text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded">{String(a.status).toUpperCase()}</span>
                  )}
                </div>
                <div className="ml-8 text-xs text-gray-500">{timeAgo(a.when)}</div>
              </div>
            ))}
          </div>
        </Card>

        {/* Priority breakdown & Types of work */}
        <Card className="p-4 col-span-1 lg:col-span-2">
          <div className="text-lg font-semibold mb-1">Priority breakdown</div>
          <div className="text-sm text-gray-600 mb-3">Get a holistic view of how work is being prioritized.</div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={priorityBreakdown.data} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip cursor={{ fill: 'rgba(0,0,0,0.03)' }} formatter={(v: any) => [`${v}`, 'Count']} />
                <Bar dataKey="value" radius={[4,4,0,0]} fill="#60a5fa">
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="p-4 col-span-1 lg:col-span-2">
          <div className="text-lg font-semibold mb-1">Types of work</div>
          <div className="text-sm text-gray-600 mb-3">Create some work items to view a breakdown of total work by work type.</div>
          <div className="space-y-3">
            {typeDistribution.types.map(t => {
              const pct = Math.round((100 * (typeDistribution.counts[t] || 0)) / typeDistribution.total);
              const Icon = t === 'epic' ? Zap : t === 'task' ? CheckSquare : t === 'bug' ? Bug : t === 'story' ? BookOpen : ListChecks;
              const iconColor = t === 'epic' ? 'text-violet-600' : t === 'task' ? 'text-blue-600' : t === 'bug' ? 'text-red-600' : t === 'story' ? 'text-green-600' : 'text-indigo-600';
              return (
                <div key={t} className="flex items-center gap-3">
                  <div className="w-20 flex items-center gap-2 text-xs text-gray-700 capitalize">
                    <Icon className={`w-4 h-4 ${iconColor}`} />
                    <span>{t}</span>
                  </div>
                  <div className="flex-1 bg-gray-100 h-4 rounded">
                    <div className="h-4 rounded bg-gray-300" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="w-12 text-right text-sm">{pct}%</div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Team workload */}
        <Card className="p-4 col-span-1 lg:col-span-2">
          <div className="text-lg font-semibold mb-1">Team workload</div>
          <div className="text-sm text-gray-600 mb-3">Monitor the capacity of your team.</div>
          <div className="space-y-4">
            {teamWorkload.list.map(([name, count]) => {
              const pct = Math.round((100 * count) / teamWorkload.total);
              const isUnassigned = name === 'Unassigned';
              return (
                <div key={name} className="flex items-center gap-4">
                  <div className="flex items-center w-48">
                    <div className={`w-8 h-8 rounded-full bg-gray-200 mr-3 overflow-hidden flex items-center justify-center text-gray-600 text-sm`}> 
                      {isUnassigned ? (
                        <span className="font-semibold">•</span>
                      ) : (
                        <Avatar className="w-8 h-8">
                          <AvatarImage src="/placeholder-user.jpg" />
                          <AvatarFallback>{(name || 'U').split(' ').map(s => s[0]).join('').slice(0,2).toUpperCase()}</AvatarFallback>
                        </Avatar>
                      )}
                    </div>
                    <div className="truncate text-sm capitalize">{name}</div>
                  </div>
                  <div className="flex-1 bg-gray-200 h-8 rounded relative overflow-hidden">
                    <div className="absolute inset-y-0 left-0 bg-gray-600" style={{ width: `${pct}%` }} />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="px-2 py-0.5 rounded bg-white/90 text-gray-900 text-xs font-semibold shadow-sm">
                        {pct}%
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
              {/* Epic progress - last, bottom-right */}
              <Card className="p-4 col-span-1 lg:col-span-2">
                  <div className="text-lg font-semibold mb-2">Epic progress</div>
                  <div className="text-sm text-gray-600 mb-3">See how your epics are progressing at a glance.</div>
                  <div className="flex items-center gap-6 mb-4 text-sm">
                      <div className="flex items-center gap-2"><span className="inline-block w-3 h-3 rounded bg-green-500" /> <span>Done</span></div>
                      <div className="flex items-center gap-2"><span className="inline-block w-3 h-3 rounded bg-blue-500" /> <span>In progress</span></div>
                      <div className="flex items-center gap-2"><span className="inline-block w-3 h-3 rounded bg-gray-500" /> <span>To do</span></div>
                  </div>
                  <div className="space-y-4">
                      {epicProgress.length === 0 && (
                          <div className="text-sm text-gray-500">No epics yet. Create an epic to track its progress.</div>
                      )}
                      {epicProgress.map((e) => {
                          const total = Math.max(1, e.total);
                          const donePct = Math.round((100 * e.done) / total);
                          const inProgPct = Math.round((100 * e.inProgress) / total);
                          const todoPct = Math.max(0, 100 - donePct - inProgPct);
                          const hover = `Done: ${e.done} • In progress: ${e.inProgress} • To do: ${e.todo}`;
                          return (
                              <div key={e.name} className="space-y-2">
                                  <div className="flex items-center gap-2 text-sm">
                                      <span className="w-4 h-4 rounded-sm bg-purple-400 inline-flex items-center justify-center text-white">⚡</span>
                                      <span className="font-medium">{e.name}</span>
                                  </div>
                                  <div className="h-8 bg-gray-200 rounded overflow-hidden" title={hover}>
                                      <div className="h-full bg-green-500 inline-block" style={{ width: `${donePct}%` }} />
                                      <div className="h-full bg-blue-500 inline-block" style={{ width: `${inProgPct}%` }} />
                                      <div className="h-full bg-gray-500 inline-block" style={{ width: `${todoPct}%` }} />
                                  </div>
                                  <div className="flex justify-between text-xs text-gray-600">
                                      <span>{donePct}%</span>
                                      <span>{todoPct > 0 ? `${todoPct}%` : ''}</span>
                                  </div>
                              </div>
                          );
                      })}
                  </div>
              </Card>
      </div>
    </div>
  );
}


