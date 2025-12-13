"use client";

import { ReactNode, useEffect, use } from "react";
import { ClientOnly } from "@/components/ui/client-only";
import Header from "@/components/dashboard/header";
import Sidebar from "@/components/dashboard/sidebar";
import CreateTicketModal from "@/components/ticket/create-ticket-modal";
import TicketModalRTK from "@/components/ticket/ticket-modal-rtk";
import CloneTicketModal from "@/components/ticket/clone-ticket-modal";
import { type Ticket, type Project } from "@/hooks/types";
import { type SearchResult } from "@/components/search/search-dropdown";
import AccessDenied from "@/components/access-control/access-denied";
import { useState } from "react";
import { useAppState } from "@/hooks/use-app-state";
import { useAccessControl } from "@/hooks/use-access-control";
import { usePathname } from "next/navigation";
import { TicketPriority, TicketType } from "@/hooks/types";
import AddPeopleModal from "@/components/ticket/add-people-modal";
import { useGetProjectQuery } from "@/hooks/apis/projects";

interface ProjectLayoutProps {
  children: ReactNode;
  params: { id: string };
}

export default function ProjectLayout({
  children,
  params,
}: ProjectLayoutProps) {
  // Get project ID from URL params
  const resolvedParams = use(params as any) as { id: string };
  const projectId = resolvedParams.id;
  const { dispatch, state } = useAppState();
  const pathname = usePathname();

  // Fetch project from API
  const {
    data: apiProject,
    isLoading: isProjectLoading,
    error: projectError,
  } = useGetProjectQuery(projectId);

  // Check if we're on the settings page
  const isSettingsPage = pathname?.includes(`/projects/${projectId}/settings`);

  // Access control check
  const {
    isLoading: isAccessLoading,
    hasAccess: localHasAccess,
    userRole,
    reason,
    project,
    canPerformAction,
  } = useAccessControl({ projectId });

  // Grant access if API returned a valid project (handles newly created projects)
  // The API will handle authorization - if user can fetch the project, they have access
  const hasAccess = apiProject ? true : localHasAccess;

  const isLoading = isProjectLoading || (isAccessLoading && !apiProject);

  // Layout state management
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [globalSearchTerm, setGlobalSearchTerm] = useState("");
  const [searchDropdownOpen, setSearchDropdownOpen] = useState(false);
  const createModalOpen = state.uiState.modals.createTicket;
  const editModalOpen = state.uiState.modals.editTicket;
  const cloneModalOpen = state.uiState.modals.cloneTicket;

  // Local state for clone modal
  const [ticketToClone, setTicketToClone] = useState<Ticket | null>(null);

  const handleTicketSelect = (ticket: any) => {
    // Set the selected ticket
    dispatch({ type: "SET_SELECTED_TICKET", payload: ticket });
    // If we're on the backlog route, do not open edit modal
    const isBacklogRoute = pathname?.includes(`/projects/${projectId}/backlog`);
    if (!isBacklogRoute) {
      dispatch({
        type: "SET_MODAL_OPEN",
        payload: { modal: "editTicket", isOpen: true },
      });
    }
    setSearchDropdownOpen(false);
    setGlobalSearchTerm("");
  };

  // Generate prefilled values from current filters (only when single values are selected)
  const getPrefilledValues = () => {
    const filters = state.uiState.filters;
    const currentProject = state.uiState.currentProject;

    return {
      status:
        filters.selectedStatuses.length === 1
          ? filters.selectedStatuses[0]
          : undefined,
      priority:
        filters.selectedPriorities.length === 1
          ? (filters.selectedPriorities[0] as TicketPriority)
          : undefined,
      workType:
        filters.selectedTypes.length === 1
          ? (filters.selectedTypes[0] as TicketType)
          : undefined,
      assignee:
        filters.selectedAssignees.length === 1
          ? filters.selectedAssignees[0]
          : undefined,
      project: currentProject?.id || undefined,
    };
  };

  // Set current project when API data arrives
  useEffect(() => {
    if (apiProject && projectId === apiProject.id) {
      // Only update if this is a new project or data changed
      if (state.uiState.currentProject?.id !== apiProject.id) {
        dispatch({
          type: "SET_CURRENT_PROJECT",
          payload: apiProject,
        });
        dispatch({ type: "ADD_TO_RECENT_PROJECTS", payload: apiProject });
      }
    }
  }, [apiProject, projectId, dispatch, state.uiState.currentProject?.id]);

  // Fallback: Set current project from local state if API hasn't loaded yet
  useEffect(() => {
    if (
      !apiProject &&
      projectId &&
      projectId !== state.uiState.currentProject?.id
    ) {
      const localProject = state.jiraState.projects.find(
        (p) => p.id === projectId
      );
      if (localProject) {
        dispatch({
          type: "SET_CURRENT_PROJECT",
          payload: localProject,
        });
        dispatch({ type: "ADD_TO_RECENT_PROJECTS", payload: localProject });
      }
    }
    // Only run when projectId changes or apiProject becomes available
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, apiProject]);

  // Handle loading state
  if (isLoading) {
    return (
      <ClientOnly>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Checking project access...</p>
          </div>
        </div>
      </ClientOnly>
    );
  }

  // Handle access denied
  if (!hasAccess) {
    return (
      <ClientOnly>
        <AccessDenied
          reason={reason}
          projectName={project?.name}
          accessLevel={project?.access || "limited"}
          showBackButton={true}
        />
      </ClientOnly>
    );
  }

  return (
    <ClientOnly>
      {isSettingsPage ? (
        // For settings pages, render children without the main layout
        children
      ) : (
        // For all other project pages, use the standard layout
        <div className="flex flex-col h-screen bg-jira-primary relative">
          {/* Top Navbar */}
          <Header
            sidebarCollapsed={sidebarCollapsed}
            onSidebarToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
            globalSearchTerm={globalSearchTerm}
            onGlobalSearchChange={setGlobalSearchTerm}
            searchDropdownOpen={searchDropdownOpen}
            onSearchDropdownToggle={setSearchDropdownOpen}
            onTicketSelect={(ticket) => {
              // Add to recently viewed
              const searchResult = {
                id: ticket.id,
                type: "ticket" as const,
                title: `${ticket.id} ${ticket.title}`,
                subtitle: ticket.assignee?.name,
                description: ticket.description,
                entity: ticket,
                matchedFields: ["title"],
              };
              dispatch({
                type: "ADD_TO_RECENTLY_VIEWED",
                payload: searchResult,
              });

              // Open ticket edit modal when a ticket is selected from global search
              dispatch({ type: "SET_SELECTED_TICKET", payload: ticket });
              dispatch({
                type: "SET_MODAL_OPEN",
                payload: { modal: "editTicket", isOpen: true },
              });
            }}
            onEntitySelect={(result) => {
              // Add to recently viewed
              dispatch({ type: "ADD_TO_RECENTLY_VIEWED", payload: result });

              // Handle different entity types in project layout
              switch (result.type) {
                case "project":
                  // Add to recent projects when navigating
                  dispatch({
                    type: "ADD_TO_RECENT_PROJECTS",
                    payload: result.entity as Project,
                  });
                  // Navigate to project page
                  window.location.href = `/projects/${result.entity.id}`;
                  break;
                case "user":
                  // Show user profile
                  console.log("Show user:", result.entity);
                  break;
                case "comment":
                  // Navigate to the ticket that contains this comment
                  const comment = result.entity as any;
                  console.log(
                    "Navigate to ticket with comment:",
                    comment.ticketId
                  );
                  break;
                case "team":
                  // Navigate to team page
                  window.location.href = `/teams/${result.entity.id}`;
                  break;
                case "epic":
                  // Show epic details
                  console.log("Show epic:", result.entity);
                  break;
                default:
                  console.log("Unknown entity type:", result.type);
              }
            }}
            onCreateClick={() =>
              dispatch({
                type: "SET_MODAL_OPEN",
                payload: { modal: "createTicket", isOpen: true },
              })
            }
          />

          {/* Main Content Area with Sidebar */}
          <div className="flex flex-1 overflow-hidden relative">
            {/* Left Sidebar */}
            <Sidebar collapsed={sidebarCollapsed} />

            {/* Main Content */}
            <div className="flex-1 flex flex-col overflow-hidden">
              {children}
            </div>
          </div>

          {/* Create Ticket Modal */}
          <CreateTicketModal
            isOpen={createModalOpen}
            onClose={() => {
              dispatch({
                type: "SET_MODAL_OPEN",
                payload: { modal: "createTicket", isOpen: false },
              });
              // Clear the initial due date when closing
              dispatch({
                type: "SET_CREATE_TICKET_INITIAL_DUE_DATE",
                payload: null,
              });
            }}
            prefilledValues={getPrefilledValues()}
            initialDueDate={state.uiState.createTicketInitialDueDate}
          />

          {/* Add People Modal */}
          {state.uiState.selectedProjectForAddPeople && (
            <AddPeopleModal
              isOpen={state.uiState.modals.addPeople}
              onClose={() =>
                dispatch({
                  type: "SET_MODAL_OPEN",
                  payload: { modal: "addPeople", isOpen: false },
                })
              }
              project={state.uiState.selectedProjectForAddPeople}
            />
          )}

          {/* Edit Ticket Modal */}
          <TicketModalRTK
            ticket={state.uiState.selectedTicket}
            isOpen={editModalOpen}
            onClose={() =>
              dispatch({
                type: "SET_MODAL_OPEN",
                payload: { modal: "editTicket", isOpen: false },
              })
            }
            onStatusChange={(ticketId: string, newStatus: string) => {
              dispatch({
                type: "CHANGE_TICKET_STATUS",
                payload: { ticketId, status: newStatus as any },
              });
            }}
          />

          {/* Clone Ticket Modal */}
          <CloneTicketModal
            isOpen={cloneModalOpen}
            onClose={() => {
              dispatch({
                type: "SET_MODAL_OPEN",
                payload: { modal: "cloneTicket", isOpen: false },
              });
              setTicketToClone(null);
            }}
            ticket={ticketToClone || state.uiState.selectedTicket}
          />
        </div>
      )}
    </ClientOnly>
  );
}
