import { Ticket, User } from '../../hooks/types';
import { AppState } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompare } from '../compare';

/**
 * Verifier 24: Click on "Login page design" task, add comment with mention "@John Doe" and save
 * This verifier demonstrates the comment creation workflow with mentions
 */
export async function verifier_24(
  initialState: AppState,
  currentState: AppState
): Promise<{ success: boolean; differenceReport?: string; state?: AppState }> {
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

  // Find John Doe user for the mention
  const johnDoe = initialState.jiraState.users.find(
    (user: User) => user.name === 'John Doe'
  );

  if (!johnDoe) {
    console.error('❌ User "John Doe" not found in initial state');
    return {
      success: false,
      differenceReport: 'User "John Doe" not found in initial state',
    };
  }

  // Get current user (first user as author)
  const currentUser = initialState.jiraState.users[0];
  if (!currentUser) {
    console.error('❌ No current user found in initial state');
    return {
      success: false,
      differenceReport: 'No current user found in initial state',
    };
  }

  console.log('📋 Found required entities:', {
    ticket: loginPageTicket.title,
    mentionedUser: johnDoe.name,
    author: currentUser.name,
  });

  // Simulate the sequence of actions using reducer actions
  let state = { ...initialState };

  // Step 1: Click on the "Login page design" task (open ticket modal)
  state = appReducer(state, {
    type: 'SET_MODAL_OPEN',
    payload: { modal: 'editTicket', isOpen: true },
  });

  // Step 2: Click on comment section, mention "@John Doe" in comment and click save button
  state = appReducer(state, {
    type: 'CREATE_COMMENT',
    payload: {
      content: '@John Doe',
      author: currentUser,
      ticket: loginPageTicket,
    },
  });

  // Simulate closing the ticket modal (after saving comment)
  state = appReducer(state, {
    type: 'SET_MODAL_OPEN',
    payload: { modal: 'editTicket', isOpen: false },
  });

  // Compare the resulting state with the current state
  const [matching, report] = deepCompare(state, currentState);

  return {
    success: matching,
    state: state,
    differenceReport: report,
  };
}

export const description =
  'Click on "Login page design" task, add comment with mention "@John Doe" and save';
