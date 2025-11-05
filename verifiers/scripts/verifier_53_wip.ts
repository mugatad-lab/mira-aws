import { Ticket, Team } from '../../hooks/types';
import { AppState } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompare } from '../compare';

/**
 * Verifier 53: Click on "Design Session Management for Login" task, add comment with mention "@Backend" team and save
 * This verifier demonstrates the comment creation workflow with team mentions
 */
export async function verifier_53(
  initialState: AppState,
  currentState: AppState
): Promise<{ success: boolean; differenceReport?: string; state?: AppState }> {
  // Find the ticket "Design Session Management for Login" in the initial state
  const sessionManagementTicket = initialState.jiraState.tickets.find(
    (ticket: Ticket) => ticket.title === 'Design Session Management for Login'
  );

  if (!sessionManagementTicket) {
    console.error('❌ Ticket "Design Session Management for Login" not found in initial state');
    return {
      success: false,
      differenceReport: 'Ticket "Design Session Management for Login" not found in initial state',
    };
  }

  // Find Backend team for the mention
  const backendTeam = initialState.jiraState.teams.find(
    (team: Team) => team.name === 'Backend'
  );

  if (!backendTeam) {
    console.error('❌ Team "Backend Team" not found in initial state');
    return {
      success: false,
      differenceReport: 'Team "Backend Team" not found in initial state',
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
    ticket: sessionManagementTicket.title,
    mentionedTeam: backendTeam.name,
    author: currentUser.name,
  });

  // Simulate the sequence of actions using reducer actions
  let state = { ...initialState };

  // Step 1: Click on the "Design Session Management for Login" task (open ticket modal)
  state = appReducer(state, {
    type: 'SET_MODAL_OPEN',
    payload: { modal: 'editTicket', isOpen: true },
  });

  // Step 2: Under the "Comments" section, mention team "@Backend" and click the "Save" button
  state = appReducer(state, {
    type: 'CREATE_COMMENT',
    payload: {
      content: '@Backend',
      author: currentUser,
      ticket: sessionManagementTicket,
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
  'Click on "Design Session Management for Login" task, add comment with mention "@Backend" team and save';
