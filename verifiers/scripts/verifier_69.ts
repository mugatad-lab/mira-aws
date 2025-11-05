import { AppState, Ticket, TicketType, TicketPriority, StatusCategory, User, Project, Board } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompareComprehensive } from '../compare';

/**
 * Verifier 69: On the Calendar tab create a ticket "Design Dashboard UI" type task on the 10 Jan 2024 and assign it to Jane Smith
 * 
 * Golden Path:
 * 1. Navigate to Calendar tab
 * 2. Create ticket "Design Dashboard UI" with type "task" on 10 Jan 2024
 * 3. Assign the ticket to Jane Smith
 * 4. Return to boards view
 */
export async function verifier_69(
    initialState: AppState,
    currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
    console.log('🔄 Starting Verifier 69: Create Calendar Ticket "Design Dashboard UI" and Assign to Jane Smith');

    // Get required entities from initial state
    const currentUser = initialState.jiraState.users[0];
    if (!currentUser) {
        console.error('❌ No user found in initial state');
        return {
            success: false,
            differenceReport: 'No user found in initial state',
        };
    }

    // Find Jane Smith user for assignment
    const janeSmith = initialState.jiraState.users.find(
        user => user.name === 'Jane Smith'
    );

    if (!janeSmith) {
        console.error('❌ User "Jane Smith" not found in initial state');
        return {
            success: false,
            differenceReport: 'User "Jane Smith" not found in initial state',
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

    // Set the target date for ticket creation (10 Jan 2024)
    const targetDate = new Date('2024-01-10');
    const targetDateISO = targetDate.toISOString().replace('.000Z', 'Z'); // Remove milliseconds to match app format

    console.log('📋 Found required entities:', {
        currentUser: currentUser.name,
        currentUserEmail: currentUser.email,
        project: currentProject.name,
        board: currentBoard.name,
        assignee: janeSmith.name,
        assigneeId: janeSmith.id,
        targetDate: targetDate.toDateString(),
        targetDateISO: targetDateISO,
        totalTicketsBefore: initialState.jiraState.tickets.length,
    });

    // Simulate the sequence of actions using reducer actions
    let state = { ...initialState };

    // Step 1: Navigate to Calendar tab (this is typically handled by UI routing)
    console.log('🔄 Step 1: Navigating to Calendar tab...');
    // No action needed as this is handled by UI navigation

    // Step 2: Create ticket "Design Dashboard UI" with type "task" on 10 Jan 2024
    console.log('🔄 Step 2: Creating ticket "Design Dashboard UI"...');
    // Note: CREATE_TICKET automatically creates a history item with the reporter as the author
    state = appReducer(state, {
        type: 'CREATE_TICKET',
        payload: {
            title: 'Design Dashboard UI',
            description: '',
            type: 'task' as TicketType,
            status: 'todo' as StatusCategory,
            priority: 'Medium' as TicketPriority,
            assignee: janeSmith,        // Jane Smith will be assigned to the ticket
            reporter: janeSmith,
            projectId: currentProject.id,
            boardId: currentBoard.id,
            dueDate: targetDateISO,
        },
    });

    // Get the newly created ticket
    const newTicket = state.jiraState.tickets.find(
        ticket => ticket.title === 'Design Dashboard UI'
    );

    if (!newTicket) {
        console.error('❌ Failed to create ticket "Design Dashboard UI"');
        return {
            success: false,
            differenceReport: 'Failed to create ticket "Design Dashboard UI"',
        };
    }

    console.log('✅ Created ticket:', {
        id: newTicket.id,
        title: newTicket.title,
        type: newTicket.type,
        status: newTicket.status,
        assignee: newTicket.assignee?.name,
        reporter: newTicket.reporter?.name,
        startDate: newTicket.startDate,
        dueDate: newTicket.dueDate,
    });

    // Step 3: Assign the ticket to Jane Smith (if not already assigned during creation)
    if (newTicket.assignee?.id !== janeSmith.id) {
        console.log('🔄 Step 3: Assigning ticket to Jane Smith...');
        state = appReducer(state, {
            type: 'ASSIGN_TICKET',
            payload: {
                ticketId: newTicket.id,
                assignee: janeSmith,
            },
        });
    } else {
        console.log('✅ Ticket already assigned to Jane Smith during creation');
    }

    // Step 4: Return to boards view (default view)
    console.log('🔄 Step 4: Returning to boards view...');
    // No action needed as boards view is the default view

    // Get final state for logging
    const finalTicket = state.jiraState.tickets.find(t => t.id === newTicket.id);
    const totalTicketsAfter = state.jiraState.tickets.length;
    const newHistoryItem = state.jiraState.history.find(h => h.ticket?.id === newTicket.id);

    console.log('📊 Final state:', {
        ticketCreated: !!finalTicket,
        ticketTitle: finalTicket?.title,
        ticketType: finalTicket?.type,
        ticketStatus: finalTicket?.status,
        ticketAssignee: finalTicket?.assignee?.name,
        ticketReporter: finalTicket?.reporter?.name,
        ticketStartDate: finalTicket?.startDate,
        ticketDueDate: finalTicket?.dueDate,
        totalTicketsAfter: totalTicketsAfter,
        historyItemsCount: state.jiraState.history.length,
        newHistoryAuthor: newHistoryItem?.author.name,
        newHistoryAuthorEmail: newHistoryItem?.author.email,
        toastsCount: state.uiState.toasts.length,
    });

    console.log('🔍 Starting state comparison...');

    // Compare the resulting state with the current state
    const [matching, report] = deepCompareComprehensive(state, currentState);

    if (!matching) {
        console.log('❌ States do not match. Difference report:');
        console.log(report);
    } else {
        console.log('✅ States match successfully! Calendar ticket creation and assignment completed correctly.');
    }

    return {
        success: matching,
        differenceReport: matching ? undefined : report,
    };
}

export const description = 'On the Calendar tab create a ticket "Design Dashboard UI" type task on the 10 Jan 2024 and assign it to Jane Smith, then return to boards view.';
