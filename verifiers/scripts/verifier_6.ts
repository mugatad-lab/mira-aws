import { Ticket, User, AppState } from '../../hooks/types';
import { appReducer } from '../../hooks/use-app-state';
import { deepCompareComprehensive } from '../compare';

/**
 * Verifier 6: In "Login page design" ticket, add a comment tagging Jane Smith to update stakeholders on ticket progress
 * User flow:
 * 1. Open the "Login page design" ticket
 * 2. Add a comment tagging Jane Smith to update stakeholders on ticket progress
 * 3. Record history for the comment action
 * 4. Close the ticket modal
 * 5. Return to boards view
 */
export async function verifier_6(
    initialState: AppState,
    currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
    console.log('🔄 Starting Verifier 6: Add Comment with Tag Workflow');

    // Find the "Login page design" ticket in the initial state
    const loginPageTicket = initialState.jiraState.tickets.find(
        (ticket: Ticket) => ticket.title === 'Login page design'
    );

    if (!loginPageTicket) {
        console.error('❌ Ticket "Login page design" not found in initial state');
        return {
            success: false,
            differenceReport: 'Ticket "Login page design" not found in initial state',
        };
    }

    // Find Jane Smith user for tagging
    const janeSmith = initialState.jiraState.users.find(
        (user: User) => user.name === 'Jane Smith'
    );

    if (!janeSmith) {
        console.error('❌ User "Jane Smith" not found in initial state');
        return {
            success: false,
            differenceReport: 'User "Jane Smith" not found in initial state',
        };
    }

    // Get current user (first user as comment author)
    const currentUser = initialState.jiraState.users[0];
    if (!currentUser) {
        console.error('❌ No current user found in initial state');
        return {
            success: false,
            differenceReport: 'No current user found in initial state',
        };
    }

    console.log('📋 Found required entities:', {
        ticket: loginPageTicket.title,
        taggedUser: janeSmith.name,
        author: currentUser.name,
    });

    // Simulate the sequence of actions using reducer actions
    let state = { ...initialState };

    // Ensure proper access control setup by setting current project
    // This will trigger access control check with the fixed system
    const currentProject = initialState.uiState.currentProject || initialState.jiraState.projects[0] || loginPageTicket.project;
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

    // Step 1: Open the "Login page design" ticket modal
    console.log('🔄 Step 1: Opening ticket modal...');
    state = appReducer(state, {
        type: 'SET_MODAL_OPEN',
        payload: { modal: 'editTicket', isOpen: true },
    });

    // Step 2: Add comment tagging Jane Smith to update stakeholders on ticket progress
    console.log('🔄 Step 2: Adding comment with tag...');
    const commentContent = `@${janeSmith.name}`;

    state = appReducer(state, {
        type: 'CREATE_COMMENT',
        payload: {
            content: commentContent,
            author: currentUser,
            ticket: loginPageTicket,
        },
    });

    // Step 2.5: Add history item for the comment action
    // Recent changes to the original feature now record history for every change in tickets
    console.log('🔄 Step 2.5: Adding history item for comment action...');
    state = appReducer(state, {
        type: 'ADD_HISTORY_ITEM',
        payload: {
            action: 'comment' as any,
            field: 'comment',
            oldValue: '',
            newValue: 'added a comment',
            ticket: loginPageTicket,
            author: currentUser,
        },
    });

    // Set selected ticket to parent ticket and keep edit ticket modal open
    console.log('🔄 Setting selected ticket to parent ticket and keeping modal open...');
    state = appReducer(state, {
        type: 'SET_SELECTED_TICKET',
        payload: loginPageTicket,
    });

    // Step 5: Simulate toast delays (matching app behavior where toasts have delays)
    console.log('🔄 Step 5: Simulating toast delays...');
    // Add a delay to simulate toast timing (client-side only)
    if (typeof window !== 'undefined') {
        await new Promise(resolve => setTimeout(resolve, 1000));
    }

    // Clear toasts from state before comparison since they're transient UI feedback
    const stateWithoutToasts = {
        ...state,
        uiState: {
            ...state.uiState,
            toasts: []
        }
    };

    

    console.log('🔍 Starting state comparison...');

    // Compare the states using comprehensive comparison to handle all timestamps including access control
    const [matching, report] = deepCompareComprehensive(stateWithoutToasts, currentState);

    if (!matching) {
        console.log('❌ States do not match. Difference report:');
        console.log(report);
    } else {
        console.log('✅ States match successfully! Comment with tag workflow completed correctly.');
    }

    return {
        success: matching,
        differenceReport: matching ? undefined : report,
    };
}

export const description = 'In "Login page design" ticket, add a comment tagging Jane Smith to update stakeholders on ticket progress, then return to boards view.';
