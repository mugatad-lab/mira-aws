import { AppState, Ticket, WorkLogItem, User } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompareComprehensive } from '../compare';

/**
 * Verifier 77: Add work log for the ticket "Internal Server Error in Vendor Pages" 
 * add Time Spent "4h" and Time Remaining "2h"
 * 
 * Golden Path:
 * 1. Find the ticket "Internal Server Error in Vendor Pages"
 * 2. Update the ticket with new time values (timeSpent, timeEstimate)
 * 3. Create history item for time tracking update
 * 4. Add work log with Time Spent "4h" and Time Remaining "2h"
 * 5. Return to boards view
 */
export async function verifier_77(
    initialState: AppState,
    currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
    console.log('🔄 Starting Verifier 77: Add Work Log for Internal Server Error in Vendor Pages Ticket');

    // Get required entities from initial state
    const currentUser = initialState.jiraState.users[0];
    if (!currentUser) {
        console.error('❌ No user found in initial state');
        return {
            success: false,
            differenceReport: 'No user found in initial state',
        };
    }

    // Find the ticket "Internal Server Error in Vendor Pages"
    const databasePortTicket = initialState.jiraState.tickets.find(
        ticket => ticket.title === 'Internal Server Error in Vendor Pages'
    );

    if (!databasePortTicket) {
        console.error('❌ Ticket "Internal Server Error in Vendor Pages" not found in initial state');
        return {
            success: false,
            differenceReport: 'Ticket "Internal Server Error in Vendor Pages" not found in initial state',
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

    // Set work log details
    const timeSpent = '4h';        // 240 minutes = 4 hours
    const timeRemaining = '2h';    // 120 minutes = 2 hours
    const workDescription = '';
    const dateStarted = new Date();

    console.log('📋 Found required entities:', {
        currentUser: currentUser.name,
        project: currentProject.name,
        board: currentBoard.name,
        ticket: databasePortTicket.title,
        ticketId: databasePortTicket.id,
        ticketStatus: databasePortTicket.status,
        ticketAssignee: databasePortTicket.assignee?.name,
        timeSpent: timeSpent,
        timeRemaining: timeRemaining,
        workDescription: workDescription,
        totalWorkLogsBefore: initialState.jiraState.workLogs.length,
    });

    // Simulate the sequence of actions using reducer actions
    let state = { ...initialState };

    // Step 1: Navigate to the ticket (this is typically handled by UI navigation)
    console.log('🔄 Step 1: Navigating to ticket details...');
    // No action needed as this is handled by UI navigation

    // Step 2: Update the ticket with new time values (like original feature does)
    console.log('🔄 Step 2: Updating ticket with new time values...');
    const timeSpentHours = 4; // 4 hours
    const timeRemainingHours = 2; // 2 hours
    const timeSpentMinutes = timeSpentHours * 60; // Convert to minutes for calculation
    const timeRemainingMinutes = timeRemainingHours * 60; // Convert to minutes for calculation

    const updatedTicket = {
        ...databasePortTicket,
        timeSpent: (databasePortTicket.timeSpent || 0) + timeSpentMinutes,
        timeEstimate: timeRemainingMinutes > 0 ? timeRemainingMinutes : databasePortTicket.timeEstimate,
        updatedAt: new Date().toISOString(),
    };

    state = appReducer(state, {
        type: 'UPDATE_TICKET',
        payload: updatedTicket,
    });

    // Step 3: Create history item with the updated ticket
    console.log('🔄 Step 3: Creating history item for time tracking update...');
    const historyAuthor = databasePortTicket.assignee || currentUser; // Use assignee if available, fallback to current user

    state = appReducer(state, {
        type: 'ADD_HISTORY_ITEM',
        payload: {
            author: currentUser,
            action: 'update' as any,
            field: 'time tracking',
            oldValue: `${databasePortTicket.timeSpent || 0}m`,
            newValue: `${timeSpentMinutes}m spent, ${timeRemainingMinutes}m remaining`,
            ticket: updatedTicket, // Use updatedTicket so history references the ticket with new time values
        },
    });

    // Step 4: Add work log with the updated ticket
    console.log('🔄 Step 4: Adding work log entry...');
    state = appReducer(state, {
        type: 'ADD_WORK_LOG',
        payload: {
            author: currentUser,
            timeSpent: timeSpent,
            timeRemaining: timeRemaining,
            dateStarted: dateStarted,
            workDescription: workDescription,
            ticket: updatedTicket, // Use the updated ticket
        },
    });

    // Get the newly created work log
    const newWorkLog = state.jiraState.workLogs.find(
        workLog => workLog.ticket.id === databasePortTicket.id &&
            workLog.timeSpent === timeSpent &&
            workLog.timeRemaining === timeRemaining
    );

    if (!newWorkLog) {
        console.error('❌ Failed to create work log entry');
        return {
            success: false,
            differenceReport: 'Failed to create work log entry',
        };
    }

    console.log('✅ Created work log:', {
        id: newWorkLog.id,
        author: newWorkLog.author.name,
        timeSpent: newWorkLog.timeSpent,
        timeRemaining: newWorkLog.timeRemaining,
        workDescription: newWorkLog.workDescription,
        ticketTitle: newWorkLog.ticket.description,
        createdAt: newWorkLog.createdAt,
    });

    // Step 5: Return to boards view (default view)
    console.log('🔄 Step 5: Returning to boards view...');
    // No action needed as boards view is the default view

    // Get final state for logging
    const finalWorkLogs = state.jiraState.workLogs;
    const totalWorkLogsAfter = finalWorkLogs.length;
    const ticketWorkLogs = finalWorkLogs.filter(wl => wl.ticket.id === databasePortTicket.id);

    console.log('📊 Final state:', {
        workLogCreated: !!newWorkLog,
        workLogId: newWorkLog.id,
        timeSpentLogged: newWorkLog.timeSpent,
        timeRemainingLogged: newWorkLog.timeRemaining,
        workDescriptionLogged: newWorkLog.workDescription,
        totalWorkLogsAfter: totalWorkLogsAfter,
        ticketWorkLogsCount: ticketWorkLogs.length,
        historyItemsCount: state.jiraState.history.length,
        toastsCount: state.uiState.toasts.length,
    });

    console.log('🔍 Starting state comparison...');

    // Compare the resulting state with the current state
    const [matching, report] = deepCompareComprehensive(state, currentState);

    if (!matching) {
        console.log('❌ States do not match. Difference report:');
        console.log(report);
    } else {
        console.log('✅ States match successfully! Work log creation completed correctly.');
    }

    return {
        success: matching,
        differenceReport: matching ? undefined : report,
    };
}

export const description = 'Add work log for the ticket "Update Database Port in Deployment Scripts" add Time Spent "4h" and Time Remaining "2h", then return to boards view.';
