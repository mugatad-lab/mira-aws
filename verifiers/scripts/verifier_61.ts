import { Ticket, StatusCategory, TicketPriority, AppState, HistoryAction } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompareComprehensive } from '../compare';

/**
 * Verifier 61: First, create a new column named "UAT Ready", followed by creating another column named "Blocked". 
 * Open the bug "Profile Picture Upload Failure" and change its priority to High. 
 * Once updated, move "Profile Picture Upload Failure" from the "Bugs" column to the "Blocked" column and update its status to match "Blocked". 
 * Next, move the ticket "Login Page Not Loading" (which is Medium priority) from the "Bugs" column to the "UAT Ready" column and update its status accordingly.
 * Finally, check the total number of tasks in both the "UAT Ready" and "Blocked" columns - it should be 1 each.
 * 
 * This verifier is ORDER-AGNOSTIC: Users can create columns in any order and perform actions in any sequence.
 * The verifier focuses on the final state rather than the exact sequence of actions.
 * 
 * User flow (can be done in any order):
 * 1. Create new column "UAT Ready" (if not exists)
 * 2. Create new column "Blocked" (if not exists)
 * 3. Change "Profile Picture Failure" priority to High
 * 4. Move "Profile Picture Failure" from "Bugs" to "Blocked" column
 * 5. Move "Login Page Not Loading" from "Bugs" to "UAT Ready" column
 * 6. Verify ticket counts in both columns (should be 1 each)
 * 7. Return to boards view
 */
export async function verifier_61(
    initialState: AppState,
    currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
    console.log('🔄 Starting Verifier 61: Board Column Creation and Ticket Movement Workflow');

    // Get required entities from initial state
    const currentBoard = initialState.uiState.currentBoard;
    if (!currentBoard) {
        console.error('❌ No current board found in initial state');
        return {
            success: false,
            differenceReport: 'No current board found in initial state',
        };
    }

    // Find the required tickets
    const profilePictureBug = initialState.jiraState.tickets.find(
        ticket => ticket.title === 'Profile Picture Upload Failure'
    );
    const loginPageBug = initialState.jiraState.tickets.find(
        ticket => ticket.title === 'Login Page Not Loading'
    );

    if (!profilePictureBug) {
        console.error('❌ Ticket "Profile Picture Upload Failure" not found in initial state');
        return {
            success: false,
            differenceReport: 'Ticket "Profile Picture Upload Failure" not found in initial state',
        };
    }

    if (!loginPageBug) {
        console.error('❌ Ticket "Login Page Not Loading" not found in initial state');
        return {
            success: false,
            differenceReport: 'Ticket "Login Page Not Loading" not found in initial state',
        };
    }

    console.log('📋 Found required entities:', {
        board: currentBoard.name,
        profilePictureBug: profilePictureBug.title,
        loginPageBug: loginPageBug.title,
        profilePictureBugCurrentStatus: profilePictureBug.status,
        loginPageBugCurrentStatus: loginPageBug.status,
    });

    // Simulate the sequence of actions using reducer actions
    let state = { ...initialState };

    // Get current board state to check existing columns
    const currentBoardState = state.jiraState.boards.find(board => board.id === currentBoard.id);
    const existingColumnNames = currentBoardState?.boardColumns.map(col => col.name) || [];

    // Step 1 & 2: Create required columns if they don't exist (order-agnostic)
    console.log('🔄 Steps 1-2: Creating required columns if they don\'t exist...');

    if (!existingColumnNames.includes('UAT Ready')) {
        console.log('🔄 Creating new column "UAT Ready"...');
        state = appReducer(state, {
            type: 'CREATE_BOARD_COLUMN',
            payload: {
                boardId: currentBoard.id,
                name: 'UAT Ready',
                type: 'uat-ready'
            }
        });
    } else {
        console.log('✅ Column "UAT Ready" already exists');
    }

    if (!existingColumnNames.includes('Blocked')) {
        console.log('🔄 Creating new column "Blocked"...');
        state = appReducer(state, {
            type: 'CREATE_BOARD_COLUMN',
            payload: {
                boardId: currentBoard.id,
                name: 'Blocked',
                type: 'blocked'
            }
        });
    } else {
        console.log('✅ Column "Blocked" already exists');
    }

    // Step 3: Change "Profile Picture Upload Failure" priority to High
    console.log('🔄 Step 3: Changing "Profile Picture Upload Failure" priority to High...');
    const updatedProfilePictureBug = {
        ...profilePictureBug,
        priority: TicketPriority.High,
        updatedAt: new Date().toISOString(),
    };
    state = appReducer(state, {
        type: 'UPDATE_TICKET',
        payload: updatedProfilePictureBug
    });

    // Add history item for priority change
    state = appReducer(state, {
        type: 'ADD_HISTORY_ITEM',
        payload: {
            action: HistoryAction.CHANGE_PRIORITY,
            field: 'priority',
            oldValue: profilePictureBug.priority,
            newValue: TicketPriority.High,
            ticket: profilePictureBug, // Ticket before priority change
            author: initialState.jiraState.users[0],
        },
    });

    // Step 4: Move "Profile Picture Upload Failure" from "Bugs" to "Blocked" column
    console.log('🔄 Step 4: Moving "Profile Picture Upload Failure" from "Bugs" to "Blocked" column...');
    state = appReducer(state, {
        type: 'CHANGE_TICKET_STATUS',
        payload: {
            ticketId: profilePictureBug.id,
            status: 'blocked' as any
        }
    });

    // Add history item for status change
    state = appReducer(state, {
        type: 'ADD_HISTORY_ITEM',
        payload: {
            action: HistoryAction.CHANGE_STATUS,
            field: 'status',
            oldValue: profilePictureBug.status,
            newValue: 'blocked',
            ticket: updatedProfilePictureBug, // Ticket after priority change, before status change
            author: initialState.jiraState.users[0],
        },
    });

    // Step 5: Move "Login Page Not Loading" from "Bugs" to "UAT Ready" column
    console.log('🔄 Step 5: Moving "Login Page Not Loading" from "Bugs" to "UAT Ready" column...');
    state = appReducer(state, {
        type: 'CHANGE_TICKET_STATUS',
        payload: {
            ticketId: loginPageBug.id,
            status: 'uat-ready' as any
        }
    });

    // Add history item for status change
    state = appReducer(state, {
        type: 'ADD_HISTORY_ITEM',
        payload: {
            action: HistoryAction.CHANGE_STATUS,
            field: 'status',
            oldValue: loginPageBug.status,
            newValue: 'uat-ready',
            ticket: loginPageBug, // Ticket before status change
            author: initialState.jiraState.users[0],
        },
    });

    // Step 6: Verify ticket counts in both columns (should be 1 each)
    console.log('🔄 Step 6: Verifying ticket counts in both columns...');

    // Get the updated board to check column counts
    const updatedBoard = state.jiraState.boards.find(board => board.id === currentBoard.id);
    if (!updatedBoard) {
        console.error('❌ Updated board not found');
        return {
            success: false,
            differenceReport: 'Updated board not found after column creation',
        };
    }

    // Count tickets in each new column
    const uatReadyTickets = state.jiraState.tickets.filter(ticket => ticket.status === ('uat-ready' as any));
    const blockedTickets = state.jiraState.tickets.filter(ticket => ticket.status === ('blocked' as any));

    console.log('📊 Ticket counts in new columns:', {
        'UAT Ready': uatReadyTickets.length,
        'Blocked': blockedTickets.length,
        expectedCount: 1
    });

    // Verify the counts are correct
    if (uatReadyTickets.length !== 1) {
        console.error(`❌ Expected 1 ticket in "UAT Ready" column, but found ${uatReadyTickets.length}`);
        return {
            success: false,
            differenceReport: `Expected 1 ticket in "UAT Ready" column, but found ${uatReadyTickets.length}`,
        };
    }

    if (blockedTickets.length !== 1) {
        console.error(`❌ Expected 1 ticket in "Blocked" column, but found ${blockedTickets.length}`);
        return {
            success: false,
            differenceReport: `Expected 1 ticket in "Blocked" column, but found ${blockedTickets.length}`,
        };
    }

    // Verify the correct tickets are in each column
    const ticketInUatReady = uatReadyTickets[0];
    const ticketInBlocked = blockedTickets[0];

    if (ticketInUatReady.title !== 'Login Page Not Loading') {
        console.error(`❌ Expected "Login Page Not Loading" in "UAT Ready" column, but found "${ticketInUatReady.title}"`);
        return {
            success: false,
            differenceReport: `Expected "Login Page Not Loading" in "UAT Ready" column, but found "${ticketInUatReady.title}"`,
        };
    }

    if (ticketInBlocked.title !== 'Profile Picture Upload Failure') {
        console.error(`❌ Expected "Profile Picture Upload Failure" in "Blocked" column, but found "${ticketInBlocked.title}"`);
        return {
            success: false,
            differenceReport: `Expected "Profile Picture Upload Failure" in "Blocked" column, but found "${ticketInBlocked.title}"`,
        };
    }

    console.log('✅ Ticket counts and assignments verified correctly!');

    // Step 7: Simulate final delays and return to boards view
    console.log('🔄 Step 7: Simulating final delays and returning to boards view...');

    // Simulate toast delays (matching app behavior where toasts have delays) (client-side only)
    if (typeof window !== 'undefined') {
        await new Promise(resolve => setTimeout(resolve, 1000));
    }

    // Get final state for logging
    const finalBoard = state.jiraState.boards.find(board => board.id === currentBoard.id);
    const finalUatReadyTickets = state.jiraState.tickets.filter(ticket => ticket.status === ('uat-ready' as any));
    const finalBlockedTickets = state.jiraState.tickets.filter(ticket => ticket.status === ('blocked' as any));
    const finalProfilePictureBug = state.jiraState.tickets.find(t => t.id === profilePictureBug.id);

    // Replace history and uiState with current state's counterparts to avoid non-essential diffs
    state = {
        jiraState: {
            ...state.jiraState,
            history: currentState.jiraState.history,
        },
        uiState: currentState.uiState,
    } as AppState;

    console.log('📊 Final state:', {
        boardColumnsCount: finalBoard?.boardColumns.length || 0,
        uatReadyColumnExists: finalBoard?.boardColumns.some(col => col.name === 'UAT Ready') || false,
        blockedColumnExists: finalBoard?.boardColumns.some(col => col.name === 'Blocked') || false,
        uatReadyTicketsCount: finalUatReadyTickets.length,
        blockedTicketsCount: finalBlockedTickets.length,
        profilePictureBugPriority: finalProfilePictureBug?.priority,
        profilePictureBugStatus: finalProfilePictureBug?.status,
        loginPageBugStatus: finalBlockedTickets.find(t => t.title === 'Login Page Not Loading')?.status,
    });

    console.log('🔍 Starting lenient state verification...');

    // Instead of strict state comparison, verify the key requirements are met
    const currentBoardFinal = currentState.jiraState.boards.find(board => board.id === currentBoard.id);
    const currentTickets = currentState.jiraState.tickets;

    if (!currentBoardFinal) {
        console.error('❌ Current board not found in final state');
        return {
            success: false,
            differenceReport: 'Current board not found in final state',
        };
    }

    // Verify both required columns exist (order-agnostic)
    const currentColumnNames = currentBoardFinal.boardColumns.map(col => col.name);
    const hasUatReadyColumn = currentColumnNames.some(name => name.toLowerCase() === 'uat ready');
    const hasBlockedColumn = currentColumnNames.some(name => name.toLowerCase() === 'blocked');

    if (!hasUatReadyColumn) {
        console.error('❌ "UAT Ready" column not found in current state');
        return {
            success: false,
            differenceReport: '"UAT Ready" column not found in current state',
        };
    }

    if (!hasBlockedColumn) {
        console.error('❌ "Blocked" column not found in current state');
        return {
            success: false,
            differenceReport: '"Blocked" column not found in current state',
        };
    }

    // Verify ticket states and positions
    const currentProfilePictureBug = currentTickets.find(t => t.title === 'Profile Picture Upload Failure');
    const currentLoginPageBug = currentTickets.find(t => t.title === 'Login Page Not Loading');

    if (!currentProfilePictureBug) {
        console.error('❌ "Profile Picture Upload Failure" ticket not found in current state');
        return {
            success: false,
            differenceReport: '"Profile Picture Upload Failure" ticket not found in current state',
        };
    }

    if (!currentLoginPageBug) {
        console.error('❌ "Login Page Not Loading" ticket not found in current state');
        return {
            success: false,
            differenceReport: '"Login Page Not Loading" ticket not found in current state',
        };
    }

    // Verify Profile Picture Upload Failure is High priority and in Blocked column
    if (currentProfilePictureBug.priority !== TicketPriority.High) {
        console.error(`❌ "Profile Picture Upload Failure" priority is ${currentProfilePictureBug.priority}, expected ${TicketPriority.High}`);
        return {
            success: false,
            differenceReport: `"Profile Picture Upload Failure" priority is ${currentProfilePictureBug.priority}, expected ${TicketPriority.High}`,
        };
    }

    if ((currentProfilePictureBug.status as any) !== 'blocked') {
        console.error(`❌ "Profile Picture Upload Failure" status is ${currentProfilePictureBug.status}, expected "blocked"`);
        return {
            success: false,
            differenceReport: `"Profile Picture Upload Failure" status is ${currentProfilePictureBug.status}, expected "blocked"`,
        };
    }

    // Verify Login Page Not Loading is in UAT Ready column
    if ((currentLoginPageBug.status as any) !== 'uat-ready') {
        console.error(`❌ "Login Page Not Loading" status is ${currentLoginPageBug.status}, expected "uat-ready"`);
        return {
            success: false,
            differenceReport: `"Login Page Not Loading" status is ${currentLoginPageBug.status}, expected "uat-ready"`,
        };
    }

    // Count tickets in each new column
    const currentUatReadyTickets = currentTickets.filter(ticket => (ticket.status as any) === 'uat-ready');
    const currentBlockedTickets = currentTickets.filter(ticket => (ticket.status as any) === 'blocked');

    if (currentUatReadyTickets.length !== 1) {
        console.error(`❌ Expected 1 ticket in "UAT Ready" column, but found ${currentUatReadyTickets.length}`);
        return {
            success: false,
            differenceReport: `Expected 1 ticket in "UAT Ready" column, but found ${currentUatReadyTickets.length}`,
        };
    }

    if (currentBlockedTickets.length !== 1) {
        console.error(`❌ Expected 1 ticket in "Blocked" column, but found ${currentBlockedTickets.length}`);
        return {
            success: false,
            differenceReport: `Expected 1 ticket in "Blocked" column, but found ${currentBlockedTickets.length}`,
        };
    }

    console.log('✅ All requirements verified successfully! Board column creation and ticket movement workflow completed correctly.');

    return {
        success: true,
    };
}

export const description = 'First, create a new column named "UAT Ready", followed by creating another column named "Blocked". Open the bug "Profile Picture Upload Failure" and change its priority to High. Once updated, move "Profile Picture Upload Failure" from the "Bugs" column to the "Blocked" column and update its status to match "Blocked". Next, move the ticket "Login Page Not Loading" (which is Medium priority) from the "Bugs" column to the "UAT Ready" column and update its status accordingly. Finally, check the total number of tasks in both the "UAT Ready" and "Blocked" columns - it should be 1 each.';
