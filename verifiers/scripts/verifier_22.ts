import { Ticket, FileSize, HistoryAction } from '../../hooks/types';
import { AppState } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompare, deepCompareComprehensive } from '../compare';

/**
 * Verifier 22: Attach a file "login_screen.png" to the task "Login page design" to provide additional context
 * This verifier demonstrates using CREATE_ATTACHMENT action for state changes with broadcast sync
 */
export async function verifier_22(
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

  // Find the current user
  const currentUser = initialState.jiraState.users[0]; // Get the first user as current user
  if (!currentUser) {
    console.error('❌ No current user found in state');
    return {
      success: false,
      differenceReport: 'No current user found in state',
    };
  }

  console.log('📋 Found required entities:', {
    ticket: loginPageTicket.title,
    uploader: currentUser.name,
    fileName: 'login_screen.png',
  });

  // Simulate the sequence of actions using reducer actions
  let state = { ...initialState };

  // Ensure proper access control setup by setting current project
  // This will trigger access control check with the fixed system
  const currentProject = initialState.uiState.currentProject ||initialState.jiraState.projects[0] || loginPageTicket.project;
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

  // Simulate opening the attachment modal (if there was one)
  state = appReducer(state, {
    type: 'SET_MODAL_OPEN',
    payload: { modal: 'editTicket', isOpen: true },
  });

  // Simulate adding the attachment using the CREATE_ATTACHMENT action
  state = appReducer(state, {
    type: 'CREATE_ATTACHMENT',
    payload: {
      name: 'login_screen.png',
      size: '926.7 KB' as FileSize,
      type: 'image/png',
      url: '/uploads/login_screen.png',
      uploader: currentUser,
      ticket: loginPageTicket,
      thumbnailUrl: '/uploads/login_screen_thumb.png',
    },
  });

  // Add history item for the attachment (like the app does)
  console.log('🔄 Adding history item for attachment...');
  state = appReducer(state, {
    type: 'ADD_HISTORY_ITEM',
    payload: {
      action: HistoryAction.ATTACH_FILE,
      field: 'attachment',
      oldValue: '',
      newValue: 'login_screen.png',
      ticket: loginPageTicket,
      author: currentUser, // John Doe is the current user performing the action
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
  'Attach a file "login_screen.png" to the task "Login page design" to provide additional context';