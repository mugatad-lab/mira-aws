import { AppState } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompare } from '../compare';

/**
 * Verifier 28: verifies deletion of a ticket with cleanup of related data
 */
export async function verifier_28(initialState: AppState, currentState: AppState): Promise<{ success: boolean; differenceReport?: string }> {
  let expected = { ...initialState };
  let actual = { ...currentState };

  // Find the "Design OTP Screen" ticket
  const targetTicket = expected.jiraState.tickets.find(ticket => ticket.title === 'Design OTP Screen');
  if (!targetTicket) {
    return { success: false, differenceReport: 'Target ticket "Design OTP Screen" not found in initial state' };
  }

  // Ensure both states have the same structure by normalizing them
  // This prevents issues with missing properties that should be undefined
  const normalizeTicket = (ticket: any) => ({
    ...ticket,
    parent: ticket.parent || undefined,
    linkedWorkItems: ticket.linkedWorkItems || undefined,
    color: ticket.color || undefined,
    subtasks: ticket.subtasks || [],
    teams: ticket.teams || [],
    labels: ticket.labels || [],
    attachments: ticket.attachments || [],
    comments: ticket.comments || [],
    restrictsTo: ticket.restrictsTo || []
  });

  // Normalize all tickets in both states
  expected.jiraState.tickets = expected.jiraState.tickets.map(normalizeTicket);
  actual.jiraState.tickets = actual.jiraState.tickets.map(normalizeTicket);

  // Check if the ticket still exists in the current state
  const ticketStillExists = actual.jiraState.tickets.some(ticket => ticket.title === 'Design OTP Screen');

  if (ticketStillExists) {
    // Ticket still exists - user hasn't deleted it yet
    return {
      success: false,
      differenceReport: 'The "Design OTP Screen" ticket still exists. Please delete it first by following the golden path: 1. Click on the "Design OTP Screen" task 2. Click on the three dots, then click on delete 3. Type "Delete" in the input and then press "Delete"'
    };
  }

  // Ticket was deleted - now simulate what the expected state should look like
  // Simulate the cleanup actions that happen during deletion

  // 1. Clean up related data first
  expected = appReducer(expected, {
    type: 'DELETE_COMMENTS_BY_TICKET',
    payload: targetTicket.id,
  });

  expected = appReducer(expected, {
    type: 'DELETE_ATTACHMENTS_BY_TICKET',
    payload: targetTicket.id,
  });

  expected = appReducer(expected, {
    type: 'DELETE_HISTORY_BY_TICKET',
    payload: targetTicket.id,
  });

  // 2. Finally delete the ticket itself
  expected = appReducer(expected, {
    type: 'DELETE_TICKET',
    payload: targetTicket.id,
  });

  // Remove history from both states before comparison to avoid ID/timing issues
  const expectedWithoutHistory = { ...expected };
  const actualWithoutHistory = { ...actual };
  expectedWithoutHistory.jiraState.history = [];
  actualWithoutHistory.jiraState.history = [];

  // Compare the expected state (with ticket deleted) to the actual state (with ticket deleted)
  const [matching, report] = deepCompare(expectedWithoutHistory, actualWithoutHistory);
  return { success: matching, differenceReport: matching ? undefined : report };
}

export const description = 'Permanently delete the task "Design OTP Screen"'; 