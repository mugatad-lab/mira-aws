'use client';

import { useState, useEffect } from 'react';
import { StatusCategory, TicketPriority, TicketType, UserRole, SprintStatus, type Ticket } from '@/hooks/types';
import { useAppState } from '@/hooks/use-app-state';
import Header from './header';
import Sidebar from './sidebar';
import ProjectHeader from './project-header';
import BoardControls from './board-controls';
import BacklogView from './backlog-view';
import TicketDetailsPane from './ticket-details-pane';
import CreateTicketModal from '../ticket/create-ticket-modal';

export default function BacklogTab() {
  // Use the new appReducer directly
  const { state, dispatch } = useAppState();
  const { tickets } = state.jiraState;

  // Get board columns for dynamic status filtering
  const currentBoard = state.jiraState.boards[0]; // or get the current project's board
  const boardColumns = currentBoard?.boardColumns || [];

  // Filter tickets for backlog - use dynamic board columns for status filtering
  const backlogStatuses = boardColumns.length > 0 
    ? boardColumns.map(column => column.type)
    : ['todo', 'in-progress', 'testing'];

  const backlogTickets = tickets.filter(ticket => 
    backlogStatuses.includes(ticket.status as string)
  );


  // State management
  const [boardSearchTerm, setBoardSearchTerm] = useState('');
  const selectedTicket = state.uiState.selectedTicket;
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [globalSearchTerm, setGlobalSearchTerm] = useState('');
  const [searchDropdownOpen, setSearchDropdownOpen] = useState(false);
  // Get modal state from global state
  const createModalOpen = state.uiState.modals.createTicket;

  const handleTicketClick = (ticket: Ticket | null) => {
    if (ticket) {
      dispatch({ type: 'SET_SELECTED_TICKET', payload: ticket });
    }
  };

  const handleStatusChange = async (ticketId: string, newStatus: Ticket['status']) => {
    try {
      // Update via appReducer
      dispatch({ 
        type: 'CHANGE_TICKET_STATUS', 
        payload: { ticketId, status: newStatus } 
      });

      if (selectedTicket?.id === ticketId) {
        dispatch({ type: 'SET_SELECTED_TICKET', payload: selectedTicket ? { ...selectedTicket, status: newStatus } : null });
      }
    } catch (error) {
      console.error('Failed to update ticket status:', error);
    }
  };

  const handleTicketCreate = async (title: string, type: TicketType, containerId: string) => {
    try {
      const uiCurrentProject = state.uiState.currentProject;
      const currentProject = uiCurrentProject
        ? state.jiraState.projects.find(p => p.id === uiCurrentProject.id) || uiCurrentProject
        : state.jiraState.projects[0];
      
      const currentBoard = currentProject 
        ? state.jiraState.boards.find(b => b.projectId === currentProject.id)
        : state.jiraState.boards[0];

      // Find the most recently created active sprint to assign the ticket to
      const activeSprints = state.jiraState.sprints
        .filter(sprint => 
          sprint.status === SprintStatus.InProgress && 
          sprint.boardId === currentBoard?.id
        )
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      
      const activeSprint = activeSprints[0]; // Get the most recently created active sprint

      const newTicket = {
        title,
        description: '', // Ensure description is empty string by default
        status: StatusCategory.Todo,
        priority: TicketPriority.Medium,
        assignee: {
          id: 'unassigned',
          name: 'Unassigned',
          avatar: 'placeholder-user.jpg',
          initials: 'U',
          email: 'unassigned@example.com',
          role: UserRole.Member,
          isActive: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        type: type,
        reporter: state.jiraState.currentUser,
        projectId: currentProject?.id || 'default-project',
        boardId: currentBoard?.id || 'default-board',
        sprintId: activeSprint?.id, // Assign to active sprint if one exists
      };

      dispatch({ 
        type: 'CREATE_TICKET', 
        payload: newTicket 
      });
    } catch (error) {
      console.error('Failed to create ticket:', error);
    }
  };

  const handleTicketUpdate = async (updatedTicket: Partial<Ticket>) => {
    try {
      // Update via appReducer
      if (updatedTicket.id) {
        dispatch({ 
          type: 'UPDATE_TICKET', 
          payload: updatedTicket as Ticket 
        });
      }
      
      // Also update selectedTicket if it's the one being updated
      if (selectedTicket?.id === updatedTicket.id) {
        dispatch({ type: 'SET_SELECTED_TICKET', payload: selectedTicket ? { ...selectedTicket, ...updatedTicket } : null });
      }
    } catch (error) {
      console.error('Failed to update ticket:', error);
    }
  };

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
        onTicketSelect={handleTicketClick}
        onCreateClick={() => dispatch({ type: 'SET_MODAL_OPEN', payload: { modal: 'createTicket', isOpen: true } })}
      />

      {/* Main Content Area with Sidebar */}
      <div className="flex flex-1 overflow-hidden relative">
        {/* Left Sidebar */}
        <Sidebar collapsed={sidebarCollapsed} />

        {/* Main Content */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Project Header */}
          <ProjectHeader activeTab="backlog" />

          {/* Board Controls */}
          <BoardControls
            boardSearchTerm={boardSearchTerm}
            onBoardSearchChange={setBoardSearchTerm}
          />

          <div className="flex flex-1 overflow-hidden">
            {/* Backlog View */}
            <BacklogView
              backlogItems={backlogTickets}
              onTicketClick={handleTicketClick}
              selectedTicketId={selectedTicket?.id}
              onStatusChange={handleStatusChange}
              onTicketCreate={handleTicketCreate}
              onUpdateTicket={handleTicketUpdate}
            />
            {/* Details Pane */}
            {selectedTicket && (
              <TicketDetailsPane 
                ticket={selectedTicket}
                onClose={() => {
                  dispatch({ type: 'SET_SELECTED_TICKET', payload: null });
                }}
                onUpdate={handleTicketUpdate}
              />
            )}
          </div>
        </div>
      </div>

      {/* Create Ticket Modal */}
      <CreateTicketModal
        isOpen={createModalOpen}
        onClose={() => dispatch({ type: 'SET_MODAL_OPEN', payload: { modal: 'createTicket', isOpen: false } })}
        prefilledValues={{
          project: state.uiState.currentProject?.id || undefined,
        }}
      />
    </div>
  );
}