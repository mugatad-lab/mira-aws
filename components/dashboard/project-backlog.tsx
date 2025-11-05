'use client';

import { useState } from 'react';
import { useAppState } from '@/hooks/use-app-state';
import Header from './header';
import Sidebar from './sidebar';
import ProjectHeader from './project-header';
import CreateTicketModal from '../ticket/create-ticket-modal';

interface ProjectBacklogProps {
  projectId?: string;
}

export default function ProjectBacklog({ projectId }: ProjectBacklogProps) {
  // State
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [globalSearchTerm, setGlobalSearchTerm] = useState('');
  const [searchDropdownOpen, setSearchDropdownOpen] = useState(false);
  // Context state
  const { state, dispatch } = useAppState();
  
  // Get modal state from global state
  const createModalOpen = state.uiState.modals.createTicket;
  const selectedProject = state.jiraState.projects.find(p => p.id === (projectId || state.uiState.currentProject?.id)) || state.uiState.currentProject;
  const apiTickets = state.jiraState.tickets;
  const isLoading = state.uiState.loading.tickets;
  
  // Show loading state
  if (isLoading) {
    return (
      <div className="flex flex-col h-screen bg-jira-primary">
        <div className="flex items-center justify-center h-full">
          <div className="text-lg">Loading tickets...</div>
        </div>
      </div>
    );
  }
  
  return (
    <div className="flex flex-col h-screen bg-jira-primary">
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
            type: 'ticket' as const,
            title: `${ticket.id} ${ticket.title}`,
            subtitle: ticket.assignee?.name,
            description: ticket.description,
            entity: ticket,
            matchedFields: ['title']
          };
          dispatch({ type: 'ADD_TO_RECENTLY_VIEWED', payload: searchResult });
          
          // Open ticket edit modal when a ticket is selected from global search
          dispatch({ type: 'SET_SELECTED_TICKET', payload: ticket });
          dispatch({ type: 'SET_MODAL_OPEN', payload: { modal: 'editTicket', isOpen: true } });
        }}
        onCreateClick={() => dispatch({ type: 'SET_MODAL_OPEN', payload: { modal: 'createTicket', isOpen: true } })}
      />
      
      {/* Main Content Area with Sidebar */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar */}
        <Sidebar collapsed={sidebarCollapsed} />
        
        {/* Main Content */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Project Header */}
          <ProjectHeader projectName={selectedProject?.name || 'TLC-Version 2'} activeTab="backlog" />
          
          <div className="flex-1 bg-neutral-50 p-4">
            <div className="bg-white border border-border-primary rounded-md p-4 h-full">
              <h2 className="text-lg font-semibold mb-4">Project Backlog for {selectedProject?.name || 'TLC-Version 2'}</h2>
              <div className="text-sm text-text-secondary">
                This is a simplified backlog view for the selected project. 
                Each project maintains its own separate backlog items.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Create Ticket Modal */}
      <CreateTicketModal
        isOpen={createModalOpen}
        onClose={() => dispatch({ type: 'SET_MODAL_OPEN', payload: { modal: 'createTicket', isOpen: false } })}
      />
    </div>
  );
}