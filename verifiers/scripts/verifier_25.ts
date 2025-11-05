import { HistoryAction, Ticket, User } from '../../hooks/types';
import { AppState } from '../../hooks/types';
import { appReducer } from '../../hooks/use-app-state';
import { deepCompareComprehensive } from '../compare';

/**
 * Verifier 25: Click on the "Login page design" task and set due date to 5 days from today
 * This verifier demonstrates using UPDATE_TICKET action to set a due date
 */
export async function verifier_25(
  initialState: AppState,
  currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
  // Find the ticket "Login page design" in the initial state
  const loginPageTicket = initialState.jiraState.tickets.find(
    (ticket: Ticket) => ticket.title === 'Login page design'
  );

  if (!loginPageTicket) {
    console.error('❌ Ticket "Login page design" not found in initial state');
    return {
      success: false,
      differenceReport: 'Ticket "Login page design" not found in initial state',
    };
  }

  // Calculate the due date (5 days from the current context)
  // Use a relative date calculation that works in the current environment
  const today = new Date();
  const dueDate = new Date(today);
  dueDate.setDate(today.getDate() + 5);

  // Format as UTC midnight to match UI behavior (same as ticket modal)
  const dueDateISO = new Date(Date.UTC(dueDate.getFullYear(), dueDate.getMonth(), dueDate.getDate())).toISOString();

  // Format date for history display (same as ticket modal component)
  const formatDateForHistory = (dateString: string): string => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    } catch {
      return dateString;
    }
  };

  console.log('📋 Found required entities:', {
    ticket: loginPageTicket.title,
    currentDueDate: loginPageTicket.dueDate || 'None',
    newDueDate: dueDateISO,
    dateCalculation: `Today (${today.toISOString().split('T')[0]}) + 5 days = ${dueDate.toISOString().split('T')[0]}`,
  });

  // Simulate the sequence of actions using reducer actions
  let state = { ...initialState };
  
  // Ensure proper access control setup by setting current project
  // This will trigger access control check with the fixed system
  const currentProject = initialState.uiState.currentProject || loginPageTicket.project;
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

  console.log('🔄 Adding history item for ...');
  state = appReducer(state, {
    type: 'ADD_HISTORY_ITEM',
    payload: {
      action: HistoryAction.SET_DUE_DATE,// replace with actual
      field: 'dueDate',// replace with actual
      oldValue: loginPageTicket.dueDate ? formatDateForHistory(loginPageTicket.dueDate) : 'None',// replace with actual
      newValue: formatDateForHistory(dueDateISO),// replace with actual
      ticket: loginPageTicket,// replace with actual
      author: loginPageTicket.reporter as User, // John Doe is the current user performing the action
    }
  });

  // Simulate setting the due date (5 days from today)
  console.log('📅 Setting due date to 5 days from today...');
  const updatedTicket = {
    ...loginPageTicket,
    dueDate: dueDateISO,
    updatedAt: new Date().toISOString(),
  };

  state = appReducer(state, {
    type: 'UPDATE_TICKET',
    payload: updatedTicket,
  });

  console.log(`📊 After UPDATE_TICKET: due date set to ${dueDateISO}`);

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
  'Click on the "Login page design" task and set due date to 5 days from today'; 