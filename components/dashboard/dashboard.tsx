"use client";

import { useState, useEffect } from "react";
import MainDashboard from "./main-dashboard";
import { useAppState } from "@/hooks/use-app-state";
import Header from "./header";
import { type SearchResult } from "../search/search-dropdown";
import { type Project } from "@/hooks/types";
import Sidebar from "./sidebar";
import CreateTicketModal from "../ticket/create-ticket-modal";
import AddPeopleModal from "../ticket/add-people-modal";
import { usePathname } from "next/navigation";

interface JiraReplicaProps {
  projectId?: string;
}

export default function JiraReplica({ projectId }: JiraReplicaProps) {
  const { dispatch, state } = useAppState();
  console.log({ state });
  const pathname = usePathname();

  // Check if this is the root/home page
  const isHomePage = pathname === "/";

  // Layout state management
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [globalSearchTerm, setGlobalSearchTerm] = useState("");
  const [searchDropdownOpen, setSearchDropdownOpen] = useState(false);

  // Get modal state from global state
  const createModalOpen = state.uiState.modals.createTicket;
  const addPeopleModalOpen = state.uiState.modals.addPeople;

  // Update selected project in context when projectId changes
  useEffect(() => {
    if (projectId) {
      const proj =
        state.jiraState.projects.find((p) => p.id === projectId) || null;
      dispatch({ type: "SET_CURRENT_PROJECT", payload: proj });
    } else if (pathname === "/") {
      // On home page after creating a new project and redirect, ensure current project by URL if present
      const parts = pathname.split("/");
      const idx = parts.findIndex((s) => s === "projects");
      const idFromPath = idx >= 0 ? parts[idx + 1] : undefined;
      if (idFromPath) {
        const proj =
          state.jiraState.projects.find((p) => p.id === idFromPath) || null;
        dispatch({ type: "SET_CURRENT_PROJECT", payload: proj });
      }
    }
  }, [projectId, dispatch, state.jiraState.projects]);

  // If this is the home page, render with the layout
  // Otherwise, just render the dashboard content (layout is provided by projects/[id]/layout.tsx)
  if (isHomePage) {
    return (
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
            dispatch({ type: "ADD_TO_RECENTLY_VIEWED", payload: searchResult });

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

            // Handle different entity types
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
                // Show user profile or assign functionality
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
            <MainDashboard />
          </div>
        </div>

        {/* Create Ticket Modal */}
        <CreateTicketModal
          isOpen={createModalOpen}
          onClose={() =>
            dispatch({
              type: "SET_MODAL_OPEN",
              payload: { modal: "createTicket", isOpen: false },
            })
          }
          prefilledValues={{
            project: state.uiState.currentProject?.id || undefined,
          }}
        />

        {/* Add People Modal */}
        {state.uiState.selectedProjectForAddPeople && (
          <AddPeopleModal
            isOpen={addPeopleModalOpen}
            onClose={() =>
              dispatch({
                type: "SET_MODAL_OPEN",
                payload: { modal: "addPeople", isOpen: false },
              })
            }
            project={state.uiState.selectedProjectForAddPeople}
          />
        )}
      </div>
    );
  }

  // For project pages, just return the dashboard content
  return <MainDashboard />;
}
