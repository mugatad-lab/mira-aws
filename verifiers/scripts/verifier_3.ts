import { Ticket, TicketPriority, AppState, HistoryAction } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompareIdsOnly } from '../compare';

/**
 * Verifier 3: Update bug "Login Page Not Loading" priority to High
 * 1. Click on bug "Login Page Not Loading"
 * 2. Select priority "High"
 * 3. Record history for the priority change
 * 4. Close the modal
 */
export async function verifier_3(
  initialState: AppState,
  currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
  // Find the bug ticket "Login Page Not Loading" in the initial state
  const loginBugTicket = initialState.jiraState.tickets.find(
    (ticket: Ticket) => ticket.title === 'Login Page Not Loading'
  );

  if (!loginBugTicket) {
    console.error(
      '❌ Bug ticket "Login Page Not Loading" not found in initial state'
    );
    return {
      success: false,
      differenceReport:
        'Bug ticket "Login Page Not Loading" not found in initial state',
    };
  }

  console.log('📋 Found bug ticket to update:', {
    id: loginBugTicket.id,
    title: loginBugTicket.title,
    currentPriority: loginBugTicket.priority,
    type: loginBugTicket.type,
  });

  // Simulate the sequence of actions using reducer actions
  let state = { ...initialState };

  // Step 1: Simulate clicking on the "Login Page Not Loading" bug ticket (opening edit modal)
  console.log('🔄 Step 1: Opening edit ticket modal for bug ticket...');
  state = appReducer(state, {
    type: 'SET_MODAL_OPEN',
    payload: { modal: 'editTicket', isOpen: true },
  });

  // Step 2: Update the priority to "High"
  console.log('🔄 Step 2: Updating priority to High...');
  console.log('📝 Original priority:', loginBugTicket.priority);
  console.log('📝 New priority: High');

  const updatedTicket = {
    ...loginBugTicket,
    priority: TicketPriority.High,
    updatedAt: new Date().toISOString(),
  };

  state = appReducer(state, {
    type: 'UPDATE_TICKET',
    payload: updatedTicket,
  });

  // Step 2.5: Add history item for the priority change action
  // Recent changes to the original feature now record history for every change in tickets
  console.log('🔄 Step 2.5: Adding history item for priority change action...');

  // Check if the ticket has an assignee, otherwise use the first user as fallback
  const historyAuthor = loginBugTicket.reporter || initialState.jiraState.users[0];

  state = appReducer(state, {
    type: 'ADD_HISTORY_ITEM',
    payload: {
      action: HistoryAction.CHANGE_PRIORITY,
      field: 'priority',
      oldValue: 'Medium', // Match the app state exactly
      newValue: 'High',   // Match the app state exactly
      ticket: loginBugTicket,
      author: historyAuthor, // History author is the assignee of the ticket, or first user as fallback
    },
  });

  // Step 3: Simulate closing the modal after the update
  console.log('🔄 Step 3: Closing edit ticket modal...');
  state = appReducer(state, {
    type: 'SET_MODAL_OPEN',
    payload: { modal: 'editTicket', isOpen: false },
  });

  console.log('📊 Final ticket state:', {
    id: updatedTicket.id,
    title: updatedTicket.title,
    priority: updatedTicket.priority,
    type: updatedTicket.type,
  });

  // Compare the resulting state with the current state
  // Compare the states using deepCompare with ID-only normalization
  // This preserves business values and timestamps while normalizing dynamic IDs
  const [matching, report] = deepCompareIdsOnly(state, currentState);

  return {
    success: matching,
    differenceReport: report,
  };
}

export const description =
  'Update bug "Login Page Not Loading" priority from Medium to High';
