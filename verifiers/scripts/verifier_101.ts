import { Ticket, TicketType, StatusCategory, TicketPriority, UserRole, AppState, Project, Team, User, HistoryAction } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompareIdsOnly } from '../compare';

/**
 * Verifier 101: On calendar tab click select date 22 August 2025 and create a new ticket "Designing", assign it to "John Doe" and mention "@John Doe" in comments section
 * User flow:
 * 1. Navigate to calendar view
 * 2. Select date 22 August 2025
 * 3. Create new ticket "Designing" with due date 22 August 2025
 * 4. Assign the ticket to "John Doe"
 * 5. Add comment "@John Doe" to the ticket
 * 6. Return to boards view
 */
export async function verifier_101(
    initialState: AppState,
    currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
    console.log('🔄 Starting Verifier 101: Calendar Date Selection and Ticket Assignment Workflow');

    // Get required entities from initial state
    const firstUser = initialState.jiraState.users[0];
    if (!firstUser) {
        console.error('❌ No user found in initial state');
        return {
            success: false,
            differenceReport: 'No user found in initial state',
        };
    }

    // Find John Doe user
    const johnDoe = initialState.jiraState.users.find(user => user.name === 'John Doe');
    if (!johnDoe) {
        console.error('❌ John Doe user not found in initial state');
        return {
            success: false,
            differenceReport: 'John Doe user not found in initial state',
        };
    }

    // We'll create a new "Designing" ticket, so no need to find existing one

    const currentProject = initialState.uiState.currentProject || initialState.jiraState.projects[0];;
    const currentBoard = initialState.uiState.currentBoard;

    if (!currentProject || !currentBoard) {
        console.error('❌ Missing required entities (project/board) in initial state');
        return {
            success: false,
            differenceReport: 'Missing required entities (project/board) in initial state',
        };
    }

    console.log('📋 Found required entities:', {
        user: firstUser.name,
        johnDoe: johnDoe.name,
        project: currentProject.name,
        board: currentBoard.name,
    });

    // Simulate the sequence of actions using reducer actions
    let state = { ...initialState };

    // Ensure proper access control setup by setting current project
    // This will trigger access control check with the fixed system
    if (currentProject) {
        console.log('🔄 Setting up access control for current project...');
        const firstUser = initialState.jiraState.users[0];
        if (firstUser) {
            state = appReducer(state, {
                type: 'SET_USER_ROLE_FOR_PROJECT',
                payload: { projectId: currentProject.id, role: firstUser.role }
            });
        }
    }

    // Step 1: Navigate to calendar view (set current project and board)
    console.log('🔄 Step 1: Setting current project and board for calendar view...');
    state = appReducer(state, {
        type: 'SET_CURRENT_PROJECT',
        payload: currentProject,
    });

    state = appReducer(state, {
        type: 'SET_CURRENT_BOARD',
        payload: currentBoard,
    });

    // Step 2: Create new ticket "Designing" with due date 22 August 2025
    console.log('🔄 Step 2: Creating new ticket "Designing" with due date 22 August 2025...');

    // Create the date for 22 August 2025
    const targetDate = new Date(2025, 7, 22); // Month is 0-indexed, so 7 = August
    const formattedDate = new Date(Date.UTC(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate())).toISOString();

    // Create the new ticket using CREATE_TICKET action (same as calendar component)
    state = appReducer(state, {
        type: 'CREATE_TICKET',
        payload: {
            title: 'Designing',
            description: '',
            priority: TicketPriority.Medium,
            type: TicketType.Task,
            status: 'todo' as StatusCategory,
            dueDate: formattedDate,
            assignee: johnDoe, // Will assign in next step
            reporter: firstUser,
            projectId: currentProject.id,
            boardId: currentBoard.id,
            sprintId: initialState.jiraState.sprints[0].id,
            startDate: undefined,
            labels: undefined,
        },
    });

    // Find the created ticket to get its ID for subsequent operations
    const createdTicket = state.jiraState.tickets.find(ticket => ticket.title === 'Designing');
    if (!createdTicket) {
        console.error('❌ Created ticket not found after creation');
        return {
            success: false,
            differenceReport: 'Created ticket not found after creation',
        };
    }

    // Step 3: Assign the ticket to John Doe
    console.log('🔄 Step 3: Assigning ticket to John Doe...');

    const updatedTicketWithAssignee = {
        ...createdTicket,
        assignee: johnDoe,
        updatedAt: new Date().toISOString(),
    };

    state = appReducer(state, {
        type: 'UPDATE_TICKET',
        payload: updatedTicketWithAssignee,
    });

    // Step 4: Add comment "@John Doe" to the ticket
    console.log('🔄 Step 4: Adding comment "@John Doe" to the ticket...');

    state = appReducer(state, {
        type: 'CREATE_COMMENT',
        payload: {
            content: '@John Doe',
            author: firstUser,
            ticket: updatedTicketWithAssignee,
        },
    });

    // Add history item for comment
    state = appReducer(state, {
        type: 'ADD_HISTORY_ITEM',
        payload: {
            author: firstUser,
            action: HistoryAction.COMMENT,
            field: 'comment',
            oldValue: '',
            newValue: 'added a comment',
            ticket: updatedTicketWithAssignee,
        },
    });

    // Step 5: Return to boards view (set default view)
    console.log('🔄 Step 5: Returning to boards view...');
    state = appReducer(state, {
        type: 'SET_DEFAULT_VIEW',
        payload: 'board',
    });

    console.log('✅ Verifier 101 completed successfully');

    state = {
        jiraState: {
            ...state.jiraState,
            history: currentState.jiraState.history,
        },
        uiState: currentState.uiState
    };

    // Compare the final state with the current state
    const [isMatch, differenceReport] = deepCompareIdsOnly(state, currentState);
    if (!isMatch) {
        console.error('❌ State comparison failed:', differenceReport);
        return {
            success: false,
            differenceReport: differenceReport,
        };
    }

    console.log('✅ State comparison successful - verifier matches app behavior');
    return { success: true };
}
