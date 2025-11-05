import { AppState } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompare } from '../compare';

/**
 * Verifier 40: Verifies removal of a task from a sprint (backlog) via reducer
 */
export async function verifier_40(initialState: AppState, currentState: AppState): Promise<{ success: boolean; differenceReport?: string }> {
  const targetTitle = 'Design Session Management for Login';

  // Resolve sprint "SCRUM Sprint 1" (seed uses name "Sprint 1")
  const targetSprint =
    initialState.jiraState.sprints.find(s => (s.name || '').toLowerCase() === 'scrum sprint 1') ||
    initialState.jiraState.sprints.find(s => (s.name || '').toLowerCase() === 'sprint 1') ||
    initialState.jiraState.sprints.find(s => s.id === 'SPR-1') ||
    null;

  if (!targetSprint) {
    return { success: false, differenceReport: '❌ Verifier 40: Target sprint not found in initial state' };
  }

  const initialTicket = initialState.jiraState.tickets.find(t => t.title === targetTitle);
  if (!initialTicket) {
    return { success: false, differenceReport: `❌ Verifier 40: Ticket "${targetTitle}" not found in initial state` };
  }

  if (!initialTicket.sprintId) {
    return { success: false, differenceReport: `❌ Verifier 40: Ticket "${targetTitle}" is not in a sprint initially` };
  }

  // Simulate edit modal -> remove from sprint -> close
  let simulated = { ...initialState };
  simulated = appReducer(simulated, { type: 'SET_MODAL_OPEN', payload: { modal: 'editTicket', isOpen: true } });
  simulated = appReducer(simulated, {
    type: 'REMOVE_TICKET_FROM_SPRINT',
    payload: { sprintId: initialTicket.sprintId, ticketId: initialTicket.id },
  });
  simulated = appReducer(simulated, { type: 'SET_MODAL_OPEN', payload: { modal: 'editTicket', isOpen: false } });

  // Compare only the target ticket's sprint assignment to avoid unrelated diffs
  const getSubset = (s: AppState) => {
    const t = s.jiraState.tickets.find(x => x.id === initialTicket.id) || null;
    return { ticket: { id: initialTicket.id, sprintId: t ? t.sprintId : null } };
  };

  const [matching, report] = deepCompare(getSubset(simulated), getSubset(currentState));
  return { success: matching, differenceReport: report };
}

export const description = 'Remove "Design Session Management for Login" from sprint "SCRUM Sprint 1"';


