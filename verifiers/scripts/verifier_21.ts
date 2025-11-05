import { Ticket, User, HistoryAction } from '../../hooks/types';
import { AppState } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompareComprehensive } from '../compare';

/**
 * Verifier 21: Unassign task "Login page design" from Jack Watson and assign it to John Doe
 * This verifier demonstrates using UPDATE_TICKET action (same as UI) for state changes
 */
export async function verifier_21(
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

  // Find Jack Watson and John Doe users
  const jackWatson = initialState.jiraState.users.find(
    (user: User) => user.name === 'Jack Watson'
  );
  const johnDoe = initialState.jiraState.users.find(
    (user: User) => user.name === 'John Doe'
  );

  if (!jackWatson) {
    console.error('❌ Jack Watson not found in initial state');
    return {
      success: false,
      differenceReport: 'Jack Watson not found in initial state',
    };
  }

  if (!johnDoe) {
    console.error('❌ John Doe not found in initial state');
    return {
      success: false,
      differenceReport: 'John Doe not found in initial state',
    };
  }

  // Verify the ticket is currently assigned to Jack Watson
  if (loginPageTicket.assignee?.id !== jackWatson.id) {
    console.error('❌ Ticket is not assigned to Jack Watson in initial state');
    return {
      success: false,
      differenceReport:
        'Ticket is not assigned to Jack Watson in initial state',
    };
  }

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

  // Simulate opening the edit ticket modal
  state = appReducer(state, {
    type: 'SET_MODAL_OPEN',
    payload: { modal: 'editTicket', isOpen: true },
  });

  // Create the updated ticket object with new assignee (same approach as UI)
  const updatedTicket = {
    ...loginPageTicket,
    assignee: johnDoe,
    updatedAt: new Date().toISOString(),
  };

  state = appReducer(state, {
    type: 'UPDATE_TICKET',
    payload: updatedTicket,
  });

  // Add history item for the assignee change (like the app does)
  console.log('🔄 Adding history item for assignee change...');
  state = appReducer(state, {
    type: 'ADD_HISTORY_ITEM',
    payload: {
      action: HistoryAction.ASSIGN,
      field: 'assignee',
      oldValue: jackWatson.name,
      newValue: johnDoe.name,
      ticket: loginPageTicket, // Use original ticket state (before assignment change)
      author: johnDoe, // Current user performing the action
    }
  });

  // Simulate closing the modal
  state = appReducer(state, {
    type: 'SET_MODAL_OPEN',
    payload: { modal: 'editTicket', isOpen: false },
  });

  console.log('🔍 Starting state comparison...');

  

  // Compare the resulting state with the current state using comprehensive comparison
  const [matching, report] = deepCompareComprehensive(state, currentState);

  return {
    success: matching,
    differenceReport: report
  };
}

export const description =
  'Unassign task "Login page design" from Jack Watson and assign it to John Doe';