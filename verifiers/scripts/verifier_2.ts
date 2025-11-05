import { Ticket, StatusCategory } from '../../hooks/types';
import { AppState } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompareIdsOnly } from '../compare';

/**
 * Verifier: Move the "Login throws IP Banned Error" ticket from TODO to In Progress
 * User actions:
 * 1. Click on the ticket "Login throws IP Banned Error" in the To-Do column
 * 2. Change the status from TODO to In Progress
 */
export async function verifier_2(initialState: AppState, currentState: AppState): Promise<{ success: boolean; differenceReport?: string }> {
  // Find the "Login throws IP Banned Error" ticket in the initial state
  const targetTicket = initialState.jiraState.tickets.find(
    ticket => ticket.title === 'Login throws IP Banned Error'
  );

  if (!targetTicket) {
    console.error('❌ Ticket "Login throws IP Banned Error" not found in initial state');
    return { success: false, differenceReport: 'Ticket "Login throws IP Banned Error" not found in initial state' };
  }

  // Verify the ticket is currently in TODO status
  if (targetTicket.status !== StatusCategory.Todo) {
    console.error(`❌ Ticket is not in TODO status. Current status: ${targetTicket.status}`);
    return { success: false, differenceReport: `Ticket is not in TODO status. Current status: ${targetTicket.status}` };
  }

  console.log(`🎫 Found ticket: "${targetTicket.title}" (ID: ${targetTicket.id})`);
  console.log(`📊 Current status: ${targetTicket.status}`);

  // Simulate the sequence of actions using reducer actions
  let state = { ...initialState };

  // 1. Click on the ticket "Login throws IP Banned Error" in the To-Do column
  // (This would typically open the ticket modal, but for status change we go directly to step 2)
  console.log('🖱️ Step 1: Click on ticket "Login throws IP Banned Error"');

  // 2. Change the status from TODO to In Progress
  console.log('📝 Step 2: Change status from TODO to In Progress');
  state = appReducer(state, {
    type: 'CHANGE_TICKET_STATUS',
    payload: {
      ticketId: targetTicket.id,
      status: StatusCategory.InProgress
    }
  });

  // Verify the ticket status was changed
  const updatedTicket = state.jiraState.tickets.find(t => t.id === targetTicket.id);
  if (!updatedTicket) {
    console.error('❌ Ticket not found after status change');
    return { success: false, differenceReport: 'Ticket not found after status change' };
  }

  if (updatedTicket.status !== StatusCategory.InProgress) {
    console.error(`❌ Ticket status was not changed to In Progress. Current status: ${updatedTicket.status}`);
    return { success: false, differenceReport: `Ticket status was not changed to In Progress. Current status: ${updatedTicket.status}` };
  }

  console.log(`✅ Ticket status successfully changed from ${StatusCategory.Todo} to ${StatusCategory.InProgress}`);

  state = {
    jiraState: {
        ...state.jiraState,
        history: currentState.jiraState.history,
    },
    uiState: currentState.uiState
};
  
  // Clear toasts from both states before comparison since they're transient UI feedback
  // Also normalize history arrays to ignore length mismatches
  const stateWithoutToasts = {
    ...state,
    jiraState: {
      ...state.jiraState,
      history: [] // Ignore history entirely to avoid length mismatches
    },
    uiState: {
      ...state.uiState,
      toasts: []
    }
  };

  const currentStateWithoutToasts = {
    ...currentState,
    jiraState: {
      ...currentState.jiraState,
      history: [] // Ignore history entirely to avoid length mismatches
    },
    uiState: {
      ...currentState.uiState,
      toasts: []
    }
  };

  // Compare the resulting state with the current state using deepCompare (without toasts and history)
  // Compare the states using deepCompare with ID-only normalization
  // This preserves business values and timestamps while normalizing dynamic IDs
  const [isEqual, differenceReport] = deepCompareIdsOnly(stateWithoutToasts, currentStateWithoutToasts);

  // Log detailed differences if comparison fails
  if (!isEqual) {
    console.log('🔍 Verifier 2 differences:');
    console.log(differenceReport);
  }

  return {
    success: isEqual,
    differenceReport: isEqual ? undefined : differenceReport
  };
}

export const description = 'Move the "Login throws IP Banned Error" ticket from TODO to In Progress';
