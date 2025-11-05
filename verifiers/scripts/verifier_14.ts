import { TicketPriority, AppState } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompareIdsOnly } from '../compare';

/**
 * Verifier 14: Filter tickets with priority "Medium"
 * 1. Click on the 'Filter' button to open the filter modal
 * 2. Click on the 'Priority' button in the filter modal
 * 3. Tick the priority "Medium" to see the tickets with the same
 */
export async function verifier_14(
  initialState: AppState,
  currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
  console.log('🔄 Starting Verifier 14: Priority Filter Workflow');

  // Check if there are any tickets with Medium priority in the initial state
  const mediumPriorityTickets = initialState.jiraState.tickets.filter(
    ticket => ticket.priority === TicketPriority.Medium && !ticket.isArchived
  );

  if (mediumPriorityTickets.length === 0) {
    console.warn('⚠️ No Medium priority tickets found in initial state');
  } else {
    console.log(`📋 Found ${mediumPriorityTickets.length} Medium priority tickets:`,
      mediumPriorityTickets.map(t => t.title));
  }

  // Simulate the sequence of actions using reducer actions
  let state = { ...initialState };

  // Step 1: Simulate clicking on the 'Filter' button (opening filter modal)
  console.log('🔄 Step 1: Opening filter modal...');
  // Note: The filter modal is opened through a Popover, which is handled by UI state
  // We don't need to explicitly set a modal state for this

  // Step 2: Simulate clicking on the 'Priority' button in the filter modal
  console.log('🔄 Step 2: Selecting Priority filter category...');
  // This is UI interaction that doesn't require state changes - it's handled by local component state

  // Step 3: Tick the priority "Medium" to filter tickets
  console.log('🔄 Step 3: Selecting Medium priority filter...');
  state = appReducer(state, {
    type: 'SET_SELECTED_PRIORITIES',
    payload: [TicketPriority.Medium],
  });

  console.log('🔍 Filter state after setting Medium priority:', {
    selectedPriorities: state.uiState.filters.selectedPriorities,
    allFilters: state.uiState.filters,
  });

  // Verify the filter was applied correctly
  const expectedPriorities = [TicketPriority.Medium];
  const actualPriorities = state.uiState.filters.selectedPriorities;

  console.log('📊 Filter verification:', {
    expected: expectedPriorities,
    actual: actualPriorities,
    matches: JSON.stringify(expectedPriorities) === JSON.stringify(actualPriorities),
  });

  // Count tickets that should be visible with this filter
  const filteredTickets = state.jiraState.tickets.filter(ticket =>
    !ticket.isArchived &&
    ticket.priority === TicketPriority.Medium
  );

  console.log(`📈 Tickets that should be visible with Medium priority filter: ${filteredTickets.length}`);
  filteredTickets.forEach(ticket => {
    console.log(`  - ${ticket.title} (${ticket.id}) - Priority: ${ticket.priority}`);
  });

  // Note: Board view is the default view, so no additional navigation action needed

  // Simulate toast delays (matching app behavior where toasts have delays)
  console.log('🔄 Simulating toast delays...');
  // Add a delay to simulate toast timing (client-side only)
  if (typeof window !== 'undefined') {
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  // Clear toasts from local state before comparison since they're transient UI feedback
  const stateWithoutToasts = {
    ...state,
    uiState: {
      ...state.uiState,
      toasts: []
    }
  };

  console.log('🔍 Starting state comparison...');

  // Compare the resulting state with the current state
  // Compare the states using deepCompare with ID-only normalization
  // This preserves business values and timestamps while normalizing dynamic IDs
  const [matching, report] = deepCompareIdsOnly(stateWithoutToasts, currentState);

  if (!matching) {
    console.log('❌ States do not match. Difference report:');
    console.log(report);

    // Additional debugging for filter state
    console.log('🔍 Detailed filter comparison:');
    console.log('Expected filter state:', state.uiState.filters);
    console.log('Actual filter state:', currentState.uiState.filters);
  } else {
    console.log('✅ States match successfully! Priority filter is working correctly.');
  }

  return {
    success: matching,
    differenceReport: report,
  };
}

export const description =
  'Filter tickets by Medium priority using the filter modal';
