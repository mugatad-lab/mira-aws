import { Ticket, User } from '../../hooks/types';
import { AppState } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompare } from '../compare';

/**
 * Verifier 27: Click on "Login page design" task, scroll to comments, click three dots, and delete comment
 * This verifier demonstrates the comment deletion workflow using the three-dot dropdown menu
 */
export async function verifier_27(
  initialState: AppState,
  currentState: AppState
): Promise<{ success: boolean; differenceReport?: string; state?: AppState }> {
  // Find the ticket "Login page design" in the initial state
  const loginPageTicket = initialState.jiraState.tickets.find(
    (ticket: Ticket) => ticket.title === 'Design OTP Screen'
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
    commenter: currentUser.name,
  });

  // Simulate the sequence of actions using reducer actions
  let state = { ...initialState };

  // Step 1: Click on the "Login page design" task (simulate opening ticket modal)
  state = appReducer(state, {
    type: 'SET_MODAL_OPEN',
    payload: { modal: 'editTicket', isOpen: true },
  });

  // Step 2: Find the latest existing comment for this ticket based on timestamps
  const ticketComments = state.jiraState.comments.filter(
    comment => comment.ticketId === loginPageTicket.id
  );

  if (ticketComments.length === 0) {
    console.error('❌ No comments found for the "Login page design" ticket');
    return {
      success: false,
      differenceReport: 'No comments found for the "Login page design" ticket',
    };
  }

  // Find the latest comment by comparing timestamps
  const latestComment = ticketComments.reduce((latest, current) => {
    const latestTime = new Date(latest.createdAt).getTime();
    const currentTime = new Date(current.createdAt).getTime();
    return currentTime > latestTime ? current : latest;
  });

  console.log('📝 Found latest comment to delete:', {
    content: latestComment.content,
    createdAt: latestComment.createdAt,
    author: latestComment.author.name,
  });

  // Step 3: Scroll down to comment section (no state change needed for UI scroll)
  // Step 4: Click on the three dots of the comment (no state change for dropdown open)
  // Step 5: Press the delete button - this triggers the DELETE_COMMENT action
  state = appReducer(state, {
    type: 'DELETE_COMMENT',
    payload: latestComment.id,
  });

  // Simulate closing the ticket modal
  state = appReducer(state, {
    type: 'SET_MODAL_OPEN',
    payload: { modal: 'editTicket', isOpen: false },
  });

  // Compare the resulting state with the current state
  const [matching, report] = deepCompare(state, currentState);

  return {
    success: matching,
    state: state,
    differenceReport: report
  };
}

export const description =
  'Click on "Login page design" task, scroll to comments, click three dots, and delete comment';
