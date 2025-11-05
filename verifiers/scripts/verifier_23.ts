import { Ticket, StatusCategory, HistoryAction } from '../../hooks/types';
import { AppState } from '../../hooks/types';
import { appReducer } from '../../hooks/use-app-state';
import { deepCompareComprehensive } from '../compare';

/**
 * Verifier 23: Click on the "Login page design" task and change status from "To Do" to "In Progress"
 * This verifier demonstrates using UPDATE_TICKET action to change ticket status
 */
export async function verifier_23(
  initialState: AppState,
  currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
  // Find the ticket "Login page design" in the initial state
  const loginPageTicket = initialState.jiraState.tickets.find(
    (ticket: Ticket) => ticket.title === 'Login page design'
  );

  const currentUser = initialState.jiraState.users[0]; // Get the first user as current user

  if (!loginPageTicket) {
    console.error('❌ Ticket "Login page design" not found in initial state');
    return {
      success: false,
      differenceReport: 'Ticket "Login page design" not found in initial state',
    };
  }

  // Verify the ticket is currently in "To Do" status
  if (loginPageTicket.status !== StatusCategory.Todo) {
    console.error('❌ Ticket "Login page design" is not in "To Do" status in initial state');
    console.log(`Current status: ${loginPageTicket.status}, expected: ${StatusCategory.Todo}`);
    return {
      success: false,
      differenceReport: `Ticket "Login page design" is not in "To Do" status. Current status: ${loginPageTicket.status}, expected: ${StatusCategory.Todo}`,
    };
  }

  console.log('📋 Found required entities:', {
    ticket: loginPageTicket.title,
    currentStatus: loginPageTicket.status,
    targetStatus: StatusCategory.InProgress,
  });

  // Simulate the sequence of actions using reducer actions
  let state = { ...initialState };

  // Ensure proper access control setup by setting current project
  // This will trigger access control check with the fixed system
  const currentProject = initialState.uiState.currentProject || initialState.jiraState.projects[0] || loginPageTicket.project;
  if (currentProject) {
    console.log('🔄 Setting up access control for current project...');
    const currentUser = initialState.jiraState.users[0];
    if (currentUser) {
      state = appReducer(state, {
        type: 'SET_USER_ROLE_FOR_PROJECT',
        payload: { projectId: currentProject.id, role: currentUser.role }
      });
    }
  }

  // Simulate clicking on the ticket (opening the ticket modal)
  console.log('🔄 Opening ticket modal...');
  state = appReducer(state, {
    type: 'SET_MODAL_OPEN',
    payload: { modal: 'editTicket', isOpen: true },
  });

  // Simulate changing the ticket status from "To Do" to "In Progress"
  console.log('🎫 Updating ticket status to "In Progress"...');
  const updatedTicket = {
    ...loginPageTicket,
    status: StatusCategory.InProgress,
    updatedAt: new Date().toISOString(),
  };

  state = appReducer(state, {
    type: 'UPDATE_TICKET',
    payload: updatedTicket,
  });

  // Add history item for the status change
  console.log('🔄 Adding history item for ...');
  state = appReducer(state, {
    type: 'ADD_HISTORY_ITEM',
    payload: {
      action: HistoryAction.CHANGE_STATUS,
      field: 'status',
      oldValue: 'todo',
      newValue: 'in-progress',
      ticket: loginPageTicket,
      author: currentUser, // John Doe is the current user performing the action
    }
  });

  console.log(`📊 After UPDATE_TICKET: ticket status changed to ${updatedTicket.status}`);

  // Simulate closing the modal
  console.log('🔄 Closing ticket modal...');
  state = appReducer(state, {
    type: 'SET_MODAL_OPEN',
    payload: { modal: 'editTicket', isOpen: false },
  });

  console.log('🔍 Starting state comparison...');

  

  // Compare the resulting state with the current state
  const [matching, report] = deepCompareComprehensive(state, currentState);

  return {
    success: matching,
    differenceReport: report
  };
}

export const description =
  'Click on the "Login page design" task and change status from "To Do" to "In Progress"'; 