"use client";

import { use, useEffect } from "react";
import { usePathname } from "next/navigation";
import ProjectHeader from "@/components/dashboard/project-header";
import AllWorkTable from "@/components/dashboard/all-work-table";
import TicketDetailsPane from "@/components/dashboard/ticket-details-pane";
import { useAppState } from "@/hooks/use-app-state";
import type { Ticket } from "@/hooks/types";

interface PageProps {
  params: { id: string };
}

export default function AllWorkPage({ params }: PageProps) {
  const resolved = use(params as any) as { id: string };
  const projectId = resolved.id;
  const { state, dispatch } = useAppState();
  const project =
    state.jiraState.projects.find((p) => p.id === projectId) ||
    state.uiState.currentProject;
  const pathname = usePathname();

  const tickets = (state.jiraState.tickets || []).filter(
    (t) => t.projectId === projectId
  );
  const selectedTicket = state.uiState.selectedTicket;

  // Clear selected ticket when navigating to this page
  useEffect(() => {
    dispatch({ type: "SET_SELECTED_TICKET", payload: null });
  }, [pathname]);

  // Handle ticket updates from details pane
  const handleTicketUpdate = (updates: Partial<Ticket>) => {
    if (!selectedTicket) return;

    const updatedTicket = {
      ...selectedTicket,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    dispatch({
      type: "UPDATE_TICKET",
      payload: updatedTicket,
    });
  };

  return (
    <div className="flex flex-col h-full">
      {/* <ProjectHeader activeTab="allwork" projectName={project?.name} /> */}
      <div className="flex flex-1 overflow-hidden">
        {/* Table Section */}
        <div className="flex-1 overflow-auto p-6">
          <AllWorkTable tickets={tickets} />
        </div>

        {/* Details Pane */}
        {selectedTicket && (
          <TicketDetailsPane
            key={pathname}
            ticket={selectedTicket}
            onClose={() => {
              dispatch({ type: "SET_SELECTED_TICKET", payload: null });
            }}
            onUpdate={handleTicketUpdate}
          />
        )}
      </div>
    </div>
  );
}
