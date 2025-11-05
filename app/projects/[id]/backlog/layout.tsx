'use client';

import { ReactNode, useState, use, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import ProjectHeader from '@/components/dashboard/project-header';
import BoardControls from '@/components/dashboard/board-controls';
import { useAppState } from '@/hooks/use-app-state';
import { useAccessControl } from '@/hooks/use-access-control';
import { FilterState } from '@/components/dashboard/filter-modal';
import { TicketType, TicketPriority } from '@/hooks/types';
import { ClientOnly } from '@/components/ui/client-only';
import AccessDenied from '@/components/access-control/access-denied';

interface BacklogLayoutProps {
  children: ReactNode;
  params: { id: string };
}

export default function BacklogLayout({ children, params }: BacklogLayoutProps) {
  // Get project ID from URL params
  const resolvedParams = use(params as any) as { id: string };
  const projectId = resolvedParams.id;
  const pathname = usePathname();
  
  // Get project information from context
  const { state, dispatch } = useAppState();

  // Check project access with real-time monitoring
  const {
    isLoading: isAccessLoading,
    hasAccess,
    reason,
    project: accessProject
  } = useAccessControl({
    projectId,
    redirectOnNoAccess: false 
  });
  
  // Clear search and filters when navigating to backlog tab from other tabs
  useEffect(() => {
    if (pathname?.includes('/backlog')) {
      dispatch({ type: 'SET_SEARCH_QUERY', payload: '' });
      dispatch({ type: 'SET_SELECTED_PRIORITIES', payload: [] });
      dispatch({ type: 'SET_SELECTED_ASSIGNEES', payload: [] });
      dispatch({ type: 'SET_SELECTED_STATUSES', payload: [] });
      dispatch({ type: 'SET_SELECTED_TYPES', payload: [] });
      dispatch({ type: 'SET_SELECTED_TICKET', payload: null });
    }
  }, [pathname, dispatch]);
  
  // Use global search state
  const boardSearchTerm = state.uiState.search.searchQuery;
  const setBoardSearchTerm = (term: string) => {
    dispatch({ type: 'SET_SEARCH_QUERY', payload: term });
  };
  const project = state.jiraState.projects.find(p => p.id === projectId) || state.uiState.currentProject;

  // Compute epic options from project's epics (not labels)
  const epicOptions = ['No epic', ...((state.jiraState.epics || []).filter(e => e.projectId === projectId).map(e => e.name))];  
  // Use global filter state - create new object on every render to ensure updates
  const activeFilters: FilterState = {
    priorities: [...state.uiState.filters.selectedPriorities] as TicketPriority[],
    assignees: [...state.uiState.filters.selectedAssignees],
    statuses: [...state.uiState.filters.selectedStatuses],
    types: [...state.uiState.filters.selectedTypes],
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

  // Epic selection/panel handlers
  const selectedEpics = state.uiState.filters.selectedEpics || [];
  const handleEpicsChange = (selected: string[]) => {
    dispatch({ type: 'SET_SELECTED_EPICS', payload: selected });
  };
  const handleEpicPanelToggle = (visible: boolean) => {
    dispatch({ type: 'SET_EPIC_PANEL_VISIBLE', payload: visible });
  };

  // Keyboard toggle: E
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === 'e' || e.key === 'E')) {
        const active = document.activeElement as HTMLElement | null;
        const isInput = !!active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.isContentEditable);
        if (!isInput) {
          handleEpicPanelToggle(!state.uiState.epicPanelVisible);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [state.uiState.epicPanelVisible]);

  // Show loading state while checking access
  if (isAccessLoading) {
    return (
      <ClientOnly fallback={<div className="flex h-screen items-center justify-center">Loading...</div>}>
        <div className="flex h-screen items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Checking project access...</p>
          </div>
        </div>
      </ClientOnly>
    );
  }

  // Show access denied if user doesn't have project access
  if (!hasAccess) {
    return (
      <ClientOnly fallback={<div className="flex h-screen items-center justify-center">Loading...</div>}>
        <AccessDenied
          reason={reason}
          projectName={accessProject?.name}
          accessLevel={accessProject?.access}
          showBackButton={true}
        />
      </ClientOnly>
    );
  }
  
  return (
    <>
      {/* Project Header */}
      <ProjectHeader activeTab="backlog" projectName={project?.name} />

      {/* Board Controls */}
      <BoardControls
        boardSearchTerm={boardSearchTerm}
        onBoardSearchChange={setBoardSearchTerm}
        onFiltersChange={handleFiltersChange}
        activeFilters={activeFilters}
        searchPlaceholder="Search tickets..."
        epicOptions={epicOptions}
        selectedEpics={selectedEpics}
        onEpicsChange={handleEpicsChange}
        epicPanelVisible={!!state.uiState.epicPanelVisible}
        onEpicPanelToggle={handleEpicPanelToggle}
      />
      
      {/* Backlog Content (children) */}
      {children}
    </>
  );
}