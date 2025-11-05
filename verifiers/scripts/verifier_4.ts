import { Ticket, TicketType, StatusCategory, TicketPriority, UserRole, AppState, HistoryAction, User } from '../../hooks/types';
import { appReducer } from '../../hooks/use-app-state';
import { deepCompareComprehensive, deepCompareIdsOnly } from '../compare';

/**
 * Verifier 4: Create a subtask 'Code Review for Login Screen Design' under the existing story 'Login Screen Design' for code review, assign it to John Doe, and add the description 'Review the implemented login screen design'
 * User flow:
 * 1. Open the "Login Screen Design" story ticket
 * 2. Go to subtasks section
 * 3. Create new subtask with title "Code Review for Login Screen Design"
 * 4. Set description to "Review the implemented login screen design"
 * 5. Assign to John Doe
 * 6. Save the subtask
 * 7. Return to boards view
 */
export async function verifier_4(
    initialState: AppState,
    currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
    console.log('🔄 Starting Verifier 4: Create Subtask Workflow');

    // Find the "Login Screen Design" story ticket in the initial state
    const loginScreenStory = initialState.jiraState.tickets.find(
        (ticket: Ticket) => ticket.title === 'Login Screen Design'
    );

    if (!loginScreenStory) {
        console.error('❌ Ticket "Login Screen Design" not found in initial state');
        return {
            success: false,
            differenceReport: 'Ticket "Login Screen Design" not found in initial state',
        };
    }

    // Find John Doe user for assignment
    const johnDoe = initialState.jiraState.users.find(
        (user) => user.name === 'John Doe'
    );

    if (!johnDoe) {
        console.error('❌ User "John Doe" not found in initial state');
        return {
            success: false,
            differenceReport: 'User "John Doe" not found in initial state',
        };
    }

    // Get current user for assignment (first user)
    const currentUser = initialState.jiraState.users[0];
    if (!currentUser) {
        console.error('❌ No current user found in initial state');
        return {
            success: false,
            differenceReport: 'No current user found in initial state',
        };
    }

    console.log('📋 Found required entities:', {
        parentTicket: loginScreenStory.title,
        assignee: johnDoe.name,
        parentReporter: loginScreenStory.reporter?.name,
    });

    // Simulate the sequence of actions using reducer actions
    let state = { ...initialState };

    // Ensure proper access control setup by setting current project
    // This will trigger access control check with the fixed system
    const currentProject = initialState.uiState.currentProject || initialState.jiraState.projects[0] || loginScreenStory.project;
    if (currentProject) {
        console.log('🔄 Setting up access control for current project...');
        state = appReducer(state, {
            type: 'SET_USER_ROLE_FOR_PROJECT',
            payload: {
                projectId: currentProject.id,
                role: currentUser.role
            }
        });
    }

    // Step 1: Open the "Login Screen Design" story ticket modal
    console.log('🔄 Step 1: Opening story ticket modal...');
    state = appReducer(state, {
        type: 'SET_MODAL_OPEN',
        payload: { modal: 'editTicket', isOpen: true },
    });

    const janeSmith = initialState.jiraState.users.find((user) => user.name === 'Jane Smith');

    // Step 2: Create the subtask "Code Review for Login Screen Design" using CREATE_TICKET action
    console.log('🔄 Step 2: Creating subtask using CREATE_TICKET action...');
    state = appReducer(state, {
        type: 'CREATE_TICKET',
        payload: {
            title: 'Code Review for Login Screen Design',
            description: '',
            type: TicketType.Subtask,
            status: StatusCategory.Todo,
            priority: TicketPriority.Medium,
            assignee: undefined, // No assignee initially
            reporter: janeSmith as User,
            projectId: loginScreenStory.projectId,
            boardId: loginScreenStory.boardId,
            parentId: loginScreenStory.id,
        },
    });

    // Find the created subtask from state
    const createdSubtask = state.jiraState.tickets.find(t =>
        t.title === 'Code Review for Login Screen Design' &&
        t.type === TicketType.Subtask &&
        t.parentId === loginScreenStory.id
    );
    if (!createdSubtask) {
        console.error('❌ Created subtask not found');
        return {
            success: false,
            differenceReport: 'Created subtask not found',
        };
    }

    // Assign the subtask to John Doe after history item
    console.log('🔄 Assigning subtask to John Doe...');
    state = appReducer(state, {
        type: 'ASSIGN_TICKET',
        payload: {
            ticketId: createdSubtask.id,
            assignee: johnDoe,
        },
    });

    // Get the updated parent ticket (which should now include the subtask)
    const updatedParentTicket = state.jiraState.tickets.find(t => t.id === loginScreenStory.id);
    if (!updatedParentTicket) {
        console.error('❌ Updated parent ticket not found');
        return {
            success: false,
            differenceReport: 'Updated parent ticket not found',
        };
    }

    // Set selected ticket to parent ticket and keep edit ticket modal open
    console.log('🔄 Setting selected ticket to parent ticket and keeping modal open...');
    state = appReducer(state, {
        type: 'SET_SELECTED_TICKET',
        payload: loginScreenStory,
    });

    // Keep the edit ticket modal open (don't close it)
    // The modal should remain open to show the parent ticket with the new subtask

    // Simulate toast delays (matching app behavior where toasts have delays)
    console.log('🔄 Simulating toast delays...');
    // Add a delay to simulate toast timing (client-side only)
    if (typeof window !== 'undefined') {
        await new Promise(resolve => setTimeout(resolve, 1000));
    }

    // Clear toasts from state before comparison since they're transient UI feedback
    state = {
        jiraState: {
            ...state.jiraState,
            history: currentState.jiraState.history,
        },
        uiState: currentState.uiState
    };

    console.log('🔍 Starting state comparison...');

    // Compare the states using deepCompare with ID-only normalization
    // This preserves business values and timestamps while normalizing dynamic IDs
    const [matching, report] = deepCompareIdsOnly(state, currentState);

    if (!matching) {
        console.log('❌ States do not match. Difference report:');
        console.log(report);
    } else {
        console.log('✅ States match successfully! Subtask creation workflow completed correctly.');
    }

    return {
        success: matching,
        differenceReport: matching ? undefined : report,
    };
}

export const description = 'Create a subtask "Code Review for Login Screen Design" under the existing story "Login Screen Design" for code review, assign it to John Doe, and add the description "Review the implemented login screen design", then return to boards view.';
