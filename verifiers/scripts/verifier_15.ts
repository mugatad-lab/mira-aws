import { AppState, Ticket, TicketType, StatusCategory } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompareComprehensive } from '../compare';

/**
 * Verifier 15: Filter calendar work items based on the "John Doe", a type of 'Task', and a status of 'Done'
 * 
 * Golden Path:
 * 1. Click on the 'Calendar' tab
 * 2. Click on the 'Assignee' button and choose 'John Doe'
 * 3. Click on 'Type' and select 'Task' type
 * 4. Click on 'Status' and select 'Done'
 * 5. Return to boards view
 * 
 * Note: Calendar filtering should use global state actions (SET_CALENDAR_ASSIGNEE, 
 * SET_CALENDAR_TYPE, SET_CALENDAR_STATUS) as defined in the types and reducer.
 * The current calendar page implementation only uses local state, which is a bug.
 */
export async function verifier_15(
    initialState: AppState,
    currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
    console.log('🔄 Starting Verifier 15: Calendar Filter Functionality');

    // Get required entities from initial state
    const currentUser = initialState.jiraState.users[0];
    if (!currentUser) {
        console.error('❌ No user found in initial state');
        return {
            success: false,
            differenceReport: 'No user found in initial state',
        };
    }

    // Find John Doe user for assignee filter
    const johnDoe = initialState.jiraState.users.find(
        user => user.name === 'John Doe'
    );

    if (!johnDoe) {
        console.error('❌ User "John Doe" not found in initial state');
        return {
            success: false,
            differenceReport: 'User "John Doe" not found in initial state',
        };
    }

    // Get required entities
    const currentProject = initialState.uiState.currentProject || initialState.jiraState.projects[0];
    const currentBoard = initialState.uiState.currentBoard || initialState.jiraState.boards[0];

    if (!currentProject || !currentBoard) {
        console.error('❌ No project or board found in initial state');
        return {
            success: false,
            differenceReport: 'No project or board found in initial state',
        };
    }

    // Find tickets that match the filter criteria to verify filtering logic
    const projectTickets = initialState.jiraState.tickets.filter(t => t.projectId === currentProject.id);
    const filteredTickets = projectTickets.filter(ticket =>
        ticket.assignee?.id === johnDoe.id &&
        ticket.type === 'task' &&
        ticket.status === 'done'
    );

    console.log('📋 Found required entities:', {
        currentUser: currentUser.name,
        project: currentProject.name,
        board: currentBoard.name,
        johnDoe: johnDoe.name,
        johnDoeId: johnDoe.id,
        projectTicketsCount: projectTickets.length,
        filteredTicketsFound: filteredTickets.length,
        filteredTicketTitles: filteredTickets.map(t => t.title),
    });

    // Simulate the sequence of actions using the proper global state actions
    let state = { ...initialState };

    // Step 1: Navigate to calendar view (this is typically handled by UI routing)
    console.log('🔄 Step 1: Navigating to calendar view...');
    // No action needed as this is handled by UI navigation

    // Step 2: Click on the 'Assignee' button and choose 'John Doe'
    console.log('🔄 Step 2: Setting calendar assignee filter to John Doe...');
    state = appReducer(state, {
        type: 'SET_CALENDAR_ASSIGNEE',
        payload: johnDoe.id
    });

    // Step 3: Click on 'Type' and select 'Task' type
    console.log('🔄 Step 3: Setting calendar type filter to Task...');
    state = appReducer(state, {
        type: 'SET_CALENDAR_TYPE',
        payload: 'task'
    });

    // Step 4: Click on 'Status' and select 'Done'
    console.log('🔄 Step 4: Setting calendar status filter to Done...');
    state = appReducer(state, {
        type: 'SET_CALENDAR_STATUS',
        payload: 'done'
    });

    // Step 5: Return to boards view (default view)
    console.log('🔄 Step 5: Returning to boards view...');
    // No action needed as boards view is the default view

    // Get final state for logging
    const finalCalendarFilters = state.uiState.calendarFilters;

    console.log('📊 Final state:', {
        selectedAssignee: finalCalendarFilters.selectedAssignee,
        selectedType: finalCalendarFilters.selectedType,
        selectedStatus: finalCalendarFilters.selectedStatus,
        searchTerm: finalCalendarFilters.searchTerm,
        toastsCount: state.uiState.toasts.length,
    });

    console.log('🔍 Starting state comparison...');

    // Compare the resulting state with the current state
    const [matching, report] = deepCompareComprehensive(state, currentState);

    if (!matching) {
        console.log('❌ States do not match. Difference report:');
        console.log(report);
        console.log('   Note: Calendar filtering should modify global state via SET_CALENDAR actions');
    } else {
        console.log('✅ States match successfully! Calendar filter functionality completed correctly.');
        console.log('   Global state updated via SET_CALENDAR actions as expected');
    }

    return {
        success: matching,
        differenceReport: matching ? undefined : report,
    };
}

export const description = 'Filter calendar work items based on the "John Doe", a type of \'Task\', and a status of \'Done\', then return to boards view. Uses global state actions for calendar filtering.';
