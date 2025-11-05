import { AppState } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompare } from '../compare';

/**
 * Verifier 15: Calendar Filter Functionality
 * Description: Filter calendar work items based on the "John Doe", a type of 'Epic', and a status of 'Done'.
 * 
 * Test flow:
 * 1. Set calendar filter for assignee to "John Doe" (USR-1)
 * 2. Set calendar filter for type to "Epic"
 * 3. Set calendar filter for status to "Done"
 * 4. Verify that the filtered tickets match the criteria
 */
export async function verifier_15(initialState: AppState, currentState: AppState): Promise<{ success: boolean; differenceReport?: string }> {
  console.log('🔍 Starting Verifier 15: Calendar Filter Functionality');

  // Get the first project to work with
  const firstProject = initialState.jiraState.projects[0];
  if (!firstProject) {
    console.error('❌ No projects found in initial state');
    return { success: false, differenceReport: 'No projects found in initial state' };
  }

  // Get John Doe user
  const johnDoe = initialState.jiraState.users.find(user => user.name === 'John Doe');
  if (!johnDoe) {
    console.error('❌ John Doe user not found in initial state');
    return { success: false, differenceReport: 'John Doe user not found in initial state' };
  }

  console.log('📋 Found project:', firstProject.name);
  console.log('👤 Found John Doe user:', johnDoe.name, 'ID:', johnDoe.id);

  // Simulate the sequence of actions to set calendar filters
  let state = { ...initialState };

  // Step 1: Set calendar filter for assignee to "John Doe"
  console.log('🔄 Setting calendar assignee filter to John Doe...');
  state = appReducer(state, {
    type: 'SET_CALENDAR_ASSIGNEE',
    payload: johnDoe.id
  });

  // Step 2: Set calendar filter for type to "Epic"
  console.log('🔄 Setting calendar type filter to Epic...');
  state = appReducer(state, {
    type: 'SET_CALENDAR_TYPE',
    payload: 'epic'
  });

  // Step 3: Set calendar filter for status to "Done"
  console.log('🔄 Setting calendar status filter to Done...');
  state = appReducer(state, {
    type: 'SET_CALENDAR_STATUS',
    payload: 'done'
  });

  // Verify the calendar filters are set correctly
  const calendarFilters = state.uiState.calendarFilters;
  console.log('📊 Calendar filters after setting:', {
    selectedAssignee: calendarFilters.selectedAssignee,
    selectedType: calendarFilters.selectedType,
    selectedStatus: calendarFilters.selectedStatus,
    searchTerm: calendarFilters.searchTerm
  });

  // Verify that the filters match our expected values
  const filtersCorrect =
    calendarFilters.selectedAssignee === johnDoe.id &&
    calendarFilters.selectedType === 'epic' &&
    calendarFilters.selectedStatus === 'done';

  if (!filtersCorrect) {
    console.error('❌ Calendar filters not set correctly');
    return {
      success: false,
      differenceReport: `Calendar filters not set correctly. Expected: assignee=${johnDoe.id}, type=epic, status=done. Got: assignee=${calendarFilters.selectedAssignee}, type=${calendarFilters.selectedType}, status=${calendarFilters.selectedStatus}`
    };
  }

  console.log('✅ Calendar filters set correctly');

  // Get project tickets and apply the same filtering logic as the calendar page
  const projectTickets = state.jiraState.tickets.filter(t => t.projectId === firstProject.id);
  console.log('📊 Total project tickets:', projectTickets.length);

  // Apply the same filtering logic as in the calendar page
  const filteredTickets = projectTickets.filter(ticket => {
    // Filter by assignee
    if (calendarFilters.selectedAssignee !== 'all' && ticket.assignee?.id !== calendarFilters.selectedAssignee) {
      return false;
    }
    // Filter by type
    if (calendarFilters.selectedType !== 'all' && ticket.type !== calendarFilters.selectedType) {
      return false;
    }
    // Filter by status
    if (calendarFilters.selectedStatus !== 'all' && ticket.status !== calendarFilters.selectedStatus) {
      return false;
    }
    // Filter by search term (empty in our case)
    if (calendarFilters.searchTerm && !ticket.title.toLowerCase().includes(calendarFilters.searchTerm.toLowerCase())) {
      return false;
    }
    return true;
  });

  console.log('📊 Filtered tickets count:', filteredTickets.length);
  console.log('📋 Filtered tickets:', filteredTickets.map(t => ({
    id: t.id,
    title: t.title,
    assignee: t.assignee?.name,
    type: t.type,
    status: t.status
  })));

  // Verify that all filtered tickets match our criteria
  const allTicketsMatchCriteria = filteredTickets.every(ticket =>
    ticket.assignee?.id === johnDoe.id &&
    ticket.type === 'epic' &&
    ticket.status === 'done'
  );

  if (!allTicketsMatchCriteria) {
    console.error('❌ Not all filtered tickets match the criteria');
    const mismatchedTickets = filteredTickets.filter(ticket =>
      !(ticket.assignee?.id === johnDoe.id &&
        ticket.type === 'epic' &&
        ticket.status === 'done')
    );
    return {
      success: false,
      differenceReport: `Some filtered tickets don't match criteria. Mismatched tickets: ${JSON.stringify(mismatchedTickets.map(t => ({ id: t.id, assignee: t.assignee?.name, type: t.type, status: t.status })))}`
    };
  }

  console.log('✅ All filtered tickets match the criteria');

  console.log('🔍 Starting calendar filter functionality verification...');

  // Instead of comparing entire states, we'll verify that the calendar filter actions work correctly
  // by checking if the current state has the expected calendar filters applied

  // Check if the current state has the expected calendar filters
  const currentCalendarFilters = currentState.uiState.calendarFilters;
  const expectedFilters = {
    selectedAssignee: johnDoe.id,
    selectedType: 'epic',
    selectedStatus: 'done',
    searchTerm: ''
  };

  console.log('📊 Current calendar filters:', currentCalendarFilters);
  console.log('📊 Expected calendar filters:', expectedFilters);

  // Compare calendar filters
  const filtersMatch =
    currentCalendarFilters.selectedAssignee === expectedFilters.selectedAssignee &&
    currentCalendarFilters.selectedType === expectedFilters.selectedType &&
    currentCalendarFilters.selectedStatus === expectedFilters.selectedStatus &&
    currentCalendarFilters.searchTerm === expectedFilters.searchTerm;

  if (!filtersMatch) {
    console.error('❌ Calendar filters in current state do not match expected values');
    return {
      success: false,
      differenceReport: `Calendar filters mismatch. Expected: ${JSON.stringify(expectedFilters)}. Got: ${JSON.stringify(currentCalendarFilters)}`
    };
  }

  console.log('✅ Calendar filters in current state match expected values');

  // Verify that the filtering logic works correctly with the current state
  const currentProjectTickets = currentState.jiraState.tickets.filter(t => t.projectId === firstProject.id);
  console.log('📊 Current state project tickets:', currentProjectTickets.length);

  // Apply the same filtering logic to current state tickets
  const currentFilteredTickets = currentProjectTickets.filter(ticket => {
    // Filter by assignee
    if (currentCalendarFilters.selectedAssignee !== 'all' && ticket.assignee?.id !== currentCalendarFilters.selectedAssignee) {
      return false;
    }
    // Filter by type
    if (currentCalendarFilters.selectedType !== 'all' && ticket.type !== currentCalendarFilters.selectedType) {
      return false;
    }
    // Filter by status
    if (currentCalendarFilters.selectedStatus !== 'all' && ticket.status !== currentCalendarFilters.selectedStatus) {
      return false;
    }
    // Filter by search term
    if (currentCalendarFilters.searchTerm && !ticket.title.toLowerCase().includes(currentCalendarFilters.searchTerm.toLowerCase())) {
      return false;
    }
    return true;
  });

  console.log('📊 Current state filtered tickets count:', currentFilteredTickets.length);
  console.log('📋 Current state filtered tickets:', currentFilteredTickets.map(t => ({
    id: t.id,
    title: t.title,
    assignee: t.assignee?.name,
    type: t.type,
    status: t.status
  })));

  // Verify that all current filtered tickets match our criteria
  const allCurrentTicketsMatchCriteria = currentFilteredTickets.every(ticket =>
    ticket.assignee?.id === johnDoe.id &&
    ticket.type === 'epic' &&
    ticket.status === 'done'
  );

  if (!allCurrentTicketsMatchCriteria) {
    console.error('❌ Not all current filtered tickets match the criteria');
    const mismatchedTickets = currentFilteredTickets.filter(ticket =>
      !(ticket.assignee?.id === johnDoe.id &&
        ticket.type === 'epic' &&
        ticket.status === 'done')
    );
    return {
      success: false,
      differenceReport: `Current state: Some filtered tickets don't match criteria. Mismatched tickets: ${JSON.stringify(mismatchedTickets.map(t => ({ id: t.id, assignee: t.assignee?.name, type: t.type, status: t.status })))}`
    };
  }

  console.log('✅ All current filtered tickets match the criteria');
  console.log('✅ Verifier 15 passed: Calendar filter functionality working correctly');

  return {
    success: true,
    differenceReport: 'Calendar filter functionality verified successfully'
  };
}

export default verifier_15;
