import { StatusCategory, AppState } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompare } from '../compare';

/**
 * Verifier 34: Filter tickets with status "TO DO"
 * User actions:
 * 1. Click on the 'Filter' button to open the filter modal
 * 2. Click on the 'Status' button in the filter modal 
 * 3. Tick the status "TO DO" to see the tickets with the same status
 */
export async function verifier_34(
  initialState: AppState,
  currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {

  // Find tickets with "TO DO" status in the initial state
  const todoTickets = initialState.jiraState.tickets.filter(
    ticket => ticket.status === StatusCategory.Todo
  );

  console.log(`📋 Found ${todoTickets.length} tickets with TO DO status:`,
    todoTickets.map(t => ({ id: t.id, title: t.title, status: t.status }))
  );

  if (todoTickets.length === 0) {
    console.error('❌ No tickets with TO DO status found in initial state');
    return {
      success: false,
      differenceReport: 'No tickets with TO DO status found in initial state'
    };
  }

  // Simulate the sequence of actions using reducer actions
  let state = { ...initialState };

  // Step 1: Click on the 'Filter' button to open the filter modal
  // (This is simulated by the UI state change - filter modal opening is typically handled by UI state)
  console.log('🔄 Step 1: Opening filter modal...');

  // Step 2: Click on the 'Status' button in the filter modal
  // (This is a UI selection, doesn't need reducer action)
  console.log('🔄 Step 2: Selecting Status category in filter modal...');

  // Step 3: Tick the status "TO DO" to filter tickets
  console.log('🔄 Step 3: Applying TO DO status filter...');
  console.log(`📝 Filtering by status: ${StatusCategory.Todo}`);

  // Apply the status filter using the SET_SELECTED_STATUSES action
  state = appReducer(state, {
    type: 'SET_SELECTED_STATUSES',
    payload: [StatusCategory.Todo] // Filter for 'todo' status
  });

  // Verify the filter was applied correctly
  const appliedStatusFilters = state.uiState.filters.selectedStatuses;
  if (!appliedStatusFilters.includes(StatusCategory.Todo)) {
    console.error('❌ TO DO status filter was not applied correctly');
    return {
      success: false,
      differenceReport: 'TO DO status filter was not applied correctly'
    };
  }

  console.log(`✅ Successfully applied filter for status: ${StatusCategory.Todo}`);
  console.log(`📊 Filter state: selectedStatuses = [${appliedStatusFilters.join(', ')}]`);

  // Verify that the filtering logic would show only TO DO tickets
  // (This simulates what the UI filtering logic does in components like main-dashboard.tsx)
  const expectedFilteredTickets = initialState.jiraState.tickets.filter(ticket => {
    return appliedStatusFilters.length === 0 || appliedStatusFilters.includes(ticket.status);
  });

  console.log(`📊 Expected filtered results: ${expectedFilteredTickets.length} tickets would be shown`);
  console.log('📋 Filtered tickets:',
    expectedFilteredTickets.map(t => ({ id: t.id, title: t.title, status: t.status }))
  );

  // Clear toasts from both states before comparison since they're transient UI feedback
  const stateWithoutToasts = {
    ...state,
    uiState: {
      ...state.uiState,
      toasts: []
    }
  };

  const currentStateWithoutToasts = {
    ...currentState,
    uiState: {
      ...currentState.uiState,
      toasts: []
    }
  };

  // Compare the resulting state with the current state
  const [isEqual, differenceReport] = deepCompare(stateWithoutToasts, currentStateWithoutToasts);

  // Log detailed differences if comparison fails
  if (!isEqual) {
    console.log('🔍 Verifier 34 differences:');
    console.log(differenceReport);
  } else {
    console.log('✅ State comparison successful - filter applied correctly');
  }

  return {
    success: isEqual,
    differenceReport: isEqual ? undefined : differenceReport
  };
}

export const description = 'Filter tickets with status "TO DO" using the filter modal';
