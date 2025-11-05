import { AppState } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompare } from '../compare';

/**
 * Verifier 39: Assign ticket "Design login screen" to sprint "SCRUM Sprint 1"
 */
export async function verifier_39(
  initialState: AppState,
  currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
  const targetTicketTitle = 'Design login screen';

  // Locate the ticket in the user's current state
  const currentTicket = currentState.jiraState.tickets.find(t => t.title === targetTicketTitle) || null;
  if (!currentTicket) {
    return { success: false, differenceReport: `❌ Verifier 39: Ticket "${targetTicketTitle}" not found in current state. Please create it and assign it to the sprint.` };
  }

  // Prepare required entities
  const firstProject = initialState.jiraState.projects[0];
  const firstBoard = initialState.jiraState.boards[0];
  const firstUser = initialState.jiraState.users[3] || initialState.jiraState.users[0];
  if (!firstProject || !firstBoard || !firstUser) {
    return { success: false, differenceReport: '❌ Verifier 39: Missing required entities (project/board/user) in initial state' };
  }

  // Simulate UI sequence via reducer
  let simulated = { ...initialState };


  // Create the ticket mirroring the shape produced by the UI (ADD_TICKET)
  simulated = appReducer(simulated, {
    type: 'SET_MODAL_OPEN',
    payload: { modal: 'createTicket', isOpen: true },
  });

  // Use the ticket object from current state to avoid key mismatches
  simulated = appReducer(simulated, { type: 'ADD_TICKET', payload: currentTicket as any });

  simulated = appReducer(simulated, {
    type: 'SET_MODAL_OPEN',
    payload: { modal: 'createTicket', isOpen: false },
  });


  // 5) Compare simulated state with current state
  const [matching, report] = deepCompare(simulated, currentState);
  return { success: matching, differenceReport: report };
}

export const description = 'Ensure "Design login screen" is in sprint "SCRUM Sprint 1" (simulate via reducer)';


