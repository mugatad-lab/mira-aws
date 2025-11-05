import { AppState, Ticket, StatusCategory } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompareComprehensive } from '../compare';

/**
 * Verifier 63: Filter all TO DO tickets in Backlog with word "Login"
 * 
 * Golden Path:
 * 1. Click on Backlog in the dashboard
 * 2. Type "Login" in the search
 * 3. Click on the filter, and when the filter modal comes up, tick the TO DO
 * 4. Return to boards view
 */
export async function verifier_63(
    initialState: AppState,
    currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
    console.log('🔄 Starting Verifier 63: Filter TO DO tickets in Backlog with word "Login"');

    // Get required entities from initial state
    const currentUser = initialState.jiraState.users[0];
    if (!currentUser) {
        console.error('❌ No user found in initial state');
        return {
            success: false,
            differenceReport: 'No user found in initial state',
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

    // Find some TO DO tickets with "Login" in the title to verify filtering works
    const loginTickets = initialState.jiraState.tickets.filter(ticket =>
        ticket.title.toLowerCase().includes('login') &&
        ticket.status === 'todo'
    );

    console.log('📋 Found required entities:', {
        currentUser: currentUser.name,
        project: currentProject.name,
        board: currentBoard.name,
        loginTicketsFound: loginTickets.length,
        loginTicketTitles: loginTickets.map(t => t.title),
    });

    // Simulate the sequence of actions using reducer actions
    let state = { ...initialState };

    // Ensure proper access control setup by setting current project
    // This will trigger access control check with the fixed system
    if (currentProject) {
        console.log('🔄 Setting up access control for current project...');
        const accessUser = initialState.jiraState.users[0];
        if (accessUser) {
            state = appReducer(state, {
                type: 'SET_USER_ROLE_FOR_PROJECT',
                payload: { projectId: currentProject.id, role: accessUser.role }
            });
        }
    }

    // Step 1: Navigate to backlog view (this is typically handled by UI routing)
    console.log('🔄 Step 1: Navigating to backlog view...');
    // No action needed as this is handled by UI navigation

    // Step 2: Type "Login" in the search
    console.log('🔄 Step 2: Setting search query to "Login"...');
    state = appReducer(state, {
        type: 'SET_SEARCH_QUERY',
        payload: 'Login'
    });

    // Step 3: Click on the filter and tick the TO DO status
    console.log('🔄 Step 3: Setting status filter to TO DO...');
    state = appReducer(state, {
        type: 'SET_SELECTED_STATUSES',
        payload: ['todo']
    });

    // Step 4: Return to boards view (default view)
    console.log('🔄 Step 4: Returning to boards view...');
    // No action needed as boards view is the default view

    // Get final state for logging
    const finalSearchQuery = state.uiState.search.searchQuery;
    const finalSelectedStatuses = state.uiState.search.filters.selectedStatuses;

    console.log('📊 Final state:', {
        searchQuery: finalSearchQuery,
        selectedStatuses: finalSelectedStatuses,
        toastsCount: state.uiState.toasts.length,
    });

    

    console.log('🔍 Starting state comparison...');

    // Compare the resulting state with the current state
    const [matching, report] = deepCompareComprehensive(state, currentState);

    if (!matching) {
        console.log('❌ States do not match. Difference report:');
        console.log(report);
    } else {
        console.log('✅ States match successfully! Filter TO DO tickets in Backlog with word "Login" workflow completed correctly.');
    }

    return {
        success: matching,
        differenceReport: matching ? undefined : report,
    };
}

export const description = 'Filter all TO DO tickets in Backlog with word "Login", then return to boards view.';
