'use client';

import { ReactNode, use, useEffect, useState, createContext, useContext } from 'react';
import { usePathname } from 'next/navigation';
import ProjectHeader from '@/components/dashboard/project-header';
import BoardControls from '@/components/dashboard/board-controls';
import TimelineBoardControls from '@/components/dashboard/timeline-board-controls';
import { useAppState } from '@/hooks/use-app-state';
import { useAccessControl } from '@/hooks/use-access-control';
import { FilterState } from '@/components/dashboard/filter-modal';
import { TicketType, StatusCategory, TicketPriority } from '@/hooks/types';
import { ClientOnly } from '@/components/ui/client-only';

interface TimelineFilters {
  types: TicketType[]
  statuses: StatusCategory[]
  labels: string[]
  epics: string[]
  users: string[]
}

// Context for timeline filters
const TimelineFiltersContext = createContext<TimelineFilters | null>(null);

export const useTimelineFilters = () => {
  const context = useContext(TimelineFiltersContext);
  return context || { types: [], statuses: [], labels: [], epics: [], users: [] };
};

interface BoardLayoutProps {
  children: ReactNode;
  params: { id: string };
}

export default function BoardLayout({ children, params }: BoardLayoutProps) {
  // Get project ID from URL params
  const resolvedParams = use(params as any) as { id: string };
  const projectId = resolvedParams.id;
  const pathname = usePathname();
  
  // Get project information from context
  const { state, dispatch } = useAppState();

  // // Check project access with real-time monitoring
  // const {
  //   isLoading: isAccessLoading,
  //   hasAccess,
  //   reason,
  //   project: accessProject
  // } = useAccessControl({
  //   projectId,
  //   redirectOnNoAccess: false // We'll handle the redirect ourselves
  // });

  // Clear search and filters when navigating to board tab from other tabs
  useEffect(() => {
    if (pathname?.includes('/board')) {
      dispatch({ type: 'SET_SEARCH_QUERY', payload: '' });
      dispatch({ type: 'SET_SELECTED_PRIORITIES', payload: [] });
      dispatch({ type: 'SET_SELECTED_ASSIGNEES', payload: [] });
      dispatch({ type: 'SET_SELECTED_STATUSES', payload: [] });
      dispatch({ type: 'SET_SELECTED_TYPES', payload: [] });
      dispatch({ type: 'SET_SELECTED_TICKET', payload: null });
    }
  }, [pathname]);
  
  // Use global search state
  const boardSearchTerm = state.uiState.search.searchQuery;
  const setBoardSearchTerm = (term: string) => {
    dispatch({ type: 'SET_SEARCH_QUERY', payload: term });
  };
  const project = state.jiraState.projects.find(p => p.id === projectId) || state.uiState.currentProject;
  
  // Find the board for this project
  const projectBoard = state.jiraState.boards.find(board => board.projectId === projectId);
  
  // Use global filter state
  const activeFilters: FilterState = {
    priorities: state.uiState.filters.selectedPriorities as TicketPriority[],
    assignees: state.uiState.filters.selectedAssignees,
    statuses: state.uiState.filters.selectedStatuses,
    types: state.uiState.filters.selectedTypes,
    labels: [], // Not in global state yet
    sprints: [], // Not in global state yet
    parent: [] // Not in global state yet
  };

  // Handle filter changes by dispatching to global state
  const handleFiltersChange = (filters: FilterState) => {
    dispatch({ type: 'SET_SELECTED_PRIORITIES', payload: filters.priorities });
    dispatch({ type: 'SET_SELECTED_ASSIGNEES', payload: filters.assignees });
    dispatch({ type: 'SET_SELECTED_STATUSES', payload: filters.statuses });
    dispatch({ type: 'SET_SELECTED_TYPES', payload: filters.types as TicketType[] });
    // TODO: Add support for labels, sprints, parent filters in global state
  };
  
  // Determine active tab based on current path
  const getActiveTab = () => {
    if (pathname?.includes('/timeline')) {
      return 'timeline';
    }
    return 'board';
  };

  // Check if we're on timeline route
  const isTimelineRoute = pathname?.includes('/timeline');

  // Timeline-specific filter state
  const [timelineFilters, setTimelineFilters] = useState<TimelineFilters>({
    types: [],
    statuses: [],
    labels: [],
    epics: [],
    users: []
  });

  // Clear timeline filters when leaving timeline route
  useEffect(() => {
    if (!isTimelineRoute) {
      setTimelineFilters({
        types: [],
        statuses: [],
        labels: [],
        epics: [],
        users: []
      });
    }
  }, [isTimelineRoute]);


  // // Show loading state while checking access
  // if (isAccessLoading) {
  //   return (
  //     <ClientOnly fallback={<div className="flex h-screen items-center justify-center">Loading...</div>}>
  //       <div className="flex h-screen items-center justify-center">
  //         <div className="text-center">
  //           <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
  //           <p className="text-gray-600">Checking project access...</p>
  //         </div>
  //       </div>
  //     </ClientOnly>
  //   );
  // }

  
  return (
    <>
      {/* Project Header */}
      <ProjectHeader 
        activeTab={getActiveTab()} 
        projectName={project?.name} 
      />

      {/* Board Controls or Timeline Controls */}
      {isTimelineRoute ? (
        <TimelineBoardControls
          searchQuery={boardSearchTerm}
          onSearchChange={setBoardSearchTerm}
          boardId={projectBoard?.id}
          filters={timelineFilters}
          onFiltersChange={setTimelineFilters}
        />
      ) : (
        <BoardControls
          boardSearchTerm={boardSearchTerm}
          onBoardSearchChange={setBoardSearchTerm}
          onFiltersChange={handleFiltersChange}
          activeFilters={activeFilters}
        />
      )}
      
      {/* Board Content (children) */}
      <TimelineFiltersContext.Provider value={timelineFilters}>
        {children}
      </TimelineFiltersContext.Provider>
    </>
  );
}