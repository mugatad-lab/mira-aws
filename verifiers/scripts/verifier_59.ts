import { Ticket, StatusCategory, TicketPriority, AppState, User, BoardColumn, HistoryAction } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompareIdsOnly } from '../compare';

/**
 * Verifier 59: On the board, rename the column "Frontend Review" to "UI/UX Review". 
 * Remove the column "Obsolete Testing" entirely from the workflow. 
 * After that, create a new column named "Ready For Deployment". 
 * Move the ticket "Search Functionality Upgrade" from the "In Progress" column to the "UI/UX Review" column. 
 * Open the bug "Profile Picture Upload Failure" and set its priority to High. 
 * For the task "User Onboarding Flow Redesign", set the due date to exactly 5 days from today and update its status from "To Do" to "In Progress". 
 * Finally, update the priority of the ticket "Search Functionality Upgrade" to Highest after moving it.
 * 
 * User flow:
 * 1. Rename "Frontend Review" column to "UI/UX Review"
 * 2. Remove "Obsolete Testing" column
 * 3. Create new column "Ready For Deployment"
 * 4. Move "Search Functionality Upgrade" from "In Progress" to "UI/UX Review"
 * 5. Set "Profile Picture Upload Failure" priority to High
 * 6. Set "User Onboarding Flow Redesign" due date to 5 days from today and status to "In Progress"
 * 7. Set "Search Functionality Upgrade" priority to Highest
 * 8. Return to boards view
 */
export async function verifier_59(
    initialState: AppState,
    currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
    console.log('🔄 Starting Verifier 59: Board Column Management and Ticket Operations Workflow');

    // Find the required entities from initial state
    const currentBoard = initialState.uiState.currentBoard;
    if (!currentBoard) {
        console.error('❌ No current board found in initial state');
        return {
            success: false,
            differenceReport: 'No current board found in initial state',
        };
    }

    // Find the required columns
    const frontendReviewColumn = currentBoard.boardColumns.find(
        col => col.name === 'Frontend Review'
    );
    const obsoleteTestingColumn = currentBoard.boardColumns.find(
        col => col.name === 'Obsolete Testing'
    );

    if (!frontendReviewColumn) {
        console.error('❌ Column "Frontend Review" not found in initial state');
        return {
            success: false,
            differenceReport: 'Column "Frontend Review" not found in initial state',
        };
    }

    if (!obsoleteTestingColumn) {
        console.error('❌ Column "Obsolete Testing" not found in initial state');
        return {
            success: false,
            differenceReport: 'Column "Obsolete Testing" not found in initial state',
        };
    }

    // Find the required tickets
    const searchFunctionalityTicket = initialState.jiraState.tickets.find(
        ticket => ticket.title === 'Search Functionality Upgrade'
    );
    const profilePictureBug = initialState.jiraState.tickets.find(
        ticket => ticket.title === 'Profile Picture Upload Failure'
    );
    const userOnboardingTask = initialState.jiraState.tickets.find(
        ticket => ticket.title === 'User Onboarding Flow Redesign'
    );

    if (!searchFunctionalityTicket) {
        console.error('❌ Ticket "Search Functionality Upgrade" not found in initial state');
        return {
            success: false,
            differenceReport: 'Ticket "Search Functionality Upgrade" not found in initial state',
        };
    }

    if (!profilePictureBug) {
        console.error('❌ Ticket "Profile Picture Upload Failure" not found in initial state');
        return {
            success: false,
            differenceReport: 'Ticket "Profile Picture Upload Failure" not found in initial state',
        };
    }

    if (!userOnboardingTask) {
        console.error('❌ Ticket "User Onboarding Flow Redesign" not found in initial state');
        return {
            success: false,
            differenceReport: 'Ticket "User Onboarding Flow Redesign" not found in initial state',
        };
    }

    // Get current user for operations
    const currentUser = initialState.jiraState.users[0];
    if (!currentUser) {
        console.error('❌ No current user found in initial state');
        return {
            success: false,
            differenceReport: 'No current user found in initial state',
        };
    }

    console.log('📋 Found required entities:', {
        board: currentBoard.name,
        frontendReviewColumn: frontendReviewColumn.name,
        obsoleteTestingColumn: obsoleteTestingColumn.name,
        searchFunctionalityTicket: searchFunctionalityTicket.title,
        profilePictureBug: profilePictureBug.title,
        userOnboardingTask: userOnboardingTask.title,
        currentUser: currentUser.name,
    });

    // Simulate the sequence of actions using reducer actions
    let state = { ...initialState };

    // Ensure proper access control setup by setting current project
    // This will trigger access control check with the fixed system
    const currentProject = initialState.uiState.currentProject;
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

    // Step 1: Rename "Frontend Review" column to "UI/UX Review"
    console.log('🔄 Step 1: Renaming "Frontend Review" column to "UI/UX Review"...');
    state = appReducer(state, {
        type: 'UPDATE_BOARD_COLUMN',
        payload: {
            boardId: currentBoard.id,
            columnId: frontendReviewColumn.id,
            updates: { name: 'UI/UX Review' }
        }
    });

    // Step 2: Remove "Obsolete Testing" column
    console.log('🔄 Step 2: Removing "Obsolete Testing" column...');

    // First, move all tickets from this column to backlog (todo status)
    const ticketsInObsoleteColumn = state.jiraState.tickets.filter(
        ticket => ticket.status === obsoleteTestingColumn.type
    );

    ticketsInObsoleteColumn.forEach(ticket => {
        state = appReducer(state, {
            type: 'CHANGE_TICKET_STATUS',
            payload: { ticketId: ticket.id, status: 'todo' as any }
        });
    });

    // Then delete the column
    state = appReducer(state, {
        type: 'DELETE_BOARD_COLUMN',
        payload: {
            boardId: currentBoard.id,
            columnId: obsoleteTestingColumn.id
        }
    });

    // Step 3: Create new column "Ready For Deployment"
    console.log('🔄 Step 3: Creating new column "Ready For Deployment"...');
    state = appReducer(state, {
        type: 'CREATE_BOARD_COLUMN',
        payload: {
            boardId: currentBoard.id,
            name: 'Ready For Deployment',
            type: 'ready-for-deployment'
        }
    });

    // Step 4: Move "Search Functionality Upgrade" from "In Progress" to "UI/UX Review"
    console.log('🔄 Step 4: Moving "Search Functionality Upgrade" to "UI/UX Review"...');
    state = appReducer(state, {
        type: 'CHANGE_TICKET_STATUS',
        payload: {
            ticketId: searchFunctionalityTicket.id,
            status: 'review' as any // This matches the column type and app's expected status value
        }
    });

    // Add history item for status change
    state = appReducer(state, {
        type: 'ADD_HISTORY_ITEM',
        payload: {
            action: HistoryAction.CHANGE_STATUS,
            field: 'status',
            oldValue: searchFunctionalityTicket.status,
            newValue: 'review',
            ticket: searchFunctionalityTicket, // Ticket before status change
            author: currentUser,
        },
    });

    // Step 5: Set "Profile Picture Upload Failure" priority to High
    console.log('🔄 Step 5: Setting "Profile Picture Upload Failure" priority to High...');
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
            author: currentUser,
        },
    });

    // Step 6a: Set "User Onboarding Flow Redesign" due date to 5 days from today
    console.log('🔄 Step 6a: Updating "User Onboarding Flow Redesign" due date...');

    // Calculate due date (5 days from today)
    const today = new Date();
    console.log('📅 Today\'s date:', today.toISOString());

    const dueDate = new Date();
    dueDate.setDate(today.getDate() + 5);
    console.log('📅 Due date (5 days from today):', dueDate.toISOString());

    // Format as UTC midnight to match UI behavior
    const dueDateISO = new Date(Date.UTC(dueDate.getFullYear(), dueDate.getMonth(), dueDate.getDate())).toISOString();
    console.log('📅 Formatted due date ISO:', dueDateISO);

    // Get the current ticket from state before making due date change
    const currentUserOnboardingTask = state.jiraState.tickets.find(t => t.id === userOnboardingTask.id);
    if (!currentUserOnboardingTask) {
        console.error('❌ Ticket "User Onboarding Flow Redesign" not found in current state');
        return {
            success: false,
            differenceReport: 'Ticket "User Onboarding Flow Redesign" not found in current state',
        };
    }

    // Update only the due date first
    const updatedUserOnboardingTaskWithDueDate = {
        ...currentUserOnboardingTask,
        dueDate: dueDateISO,
        updatedAt: new Date().toISOString(),
    };
    state = appReducer(state, {
        type: 'UPDATE_TICKET',
        payload: updatedUserOnboardingTaskWithDueDate
    });

    // Add history item for due date change
    state = appReducer(state, {
        type: 'ADD_HISTORY_ITEM',
        payload: {
            action: HistoryAction.SET_DUE_DATE,
            field: 'dueDate',
            oldValue: currentUserOnboardingTask.dueDate ? new Date(currentUserOnboardingTask.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '',
            newValue: new Date(dueDateISO).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
            ticket: currentUserOnboardingTask, // Ticket before due date change
            author: currentUser,
        },
    });

    // Step 6b: Set "User Onboarding Flow Redesign" status to "In Progress"
    console.log('🔄 Step 6b: Updating "User Onboarding Flow Redesign" status...');

    // Get the ticket after due date change to use in status change history
    const ticketAfterDueDateChange = state.jiraState.tickets.find(t => t.id === userOnboardingTask.id);
    if (!ticketAfterDueDateChange) {
        console.error('❌ Ticket "User Onboarding Flow Redesign" not found after due date change');
        return {
            success: false,
            differenceReport: 'Ticket "User Onboarding Flow Redesign" not found after due date change',
        };
    }

    // Update the status
    const updatedUserOnboardingTaskWithStatus = {
        ...ticketAfterDueDateChange,
        status: StatusCategory.InProgress,
        updatedAt: new Date().toISOString(),
    };
    state = appReducer(state, {
        type: 'UPDATE_TICKET',
        payload: updatedUserOnboardingTaskWithStatus
    });

    // Add history item for status change
    state = appReducer(state, {
        type: 'ADD_HISTORY_ITEM',
        payload: {
            action: HistoryAction.CHANGE_STATUS,
            field: 'status',
            oldValue: ticketAfterDueDateChange.status,
            newValue: StatusCategory.InProgress,
            ticket: ticketAfterDueDateChange, // Ticket after due date change, before status change
            author: currentUser,
        },
    });

    // Step 7: Set "Search Functionality Upgrade" priority to Highest
    console.log('🔄 Step 7: Setting "Search Functionality Upgrade" priority to Highest...');

    // Get the current state of the ticket from the state (after Step 4 status change)
    const currentSearchFunctionalityTicket = state.jiraState.tickets.find(t => t.id === searchFunctionalityTicket.id);
    if (!currentSearchFunctionalityTicket) {
        console.error('❌ Ticket "Search Functionality Upgrade" not found in current state');
        return {
            success: false,
            differenceReport: 'Ticket "Search Functionality Upgrade" not found in current state',
        };
    }

    const updatedSearchFunctionalityTicket = {
        ...currentSearchFunctionalityTicket, // Use current state, not initial state
        priority: TicketPriority.Highest,
        updatedAt: new Date().toISOString(),
    };
    state = appReducer(state, {
        type: 'UPDATE_TICKET',
        payload: updatedSearchFunctionalityTicket
    });

    // Add history item for priority change
    state = appReducer(state, {
        type: 'ADD_HISTORY_ITEM',
        payload: {
            action: HistoryAction.CHANGE_PRIORITY,
            field: 'priority',
            oldValue: currentSearchFunctionalityTicket.priority,
            newValue: TicketPriority.Highest,
            ticket: currentSearchFunctionalityTicket, // Ticket before priority change
            author: currentUser,
        },
    });

    // Step 8: Return to boards view (close any open modals)
    console.log('🔄 Step 8: Returning to boards view...');

    // Close any open modals (like the app does when returning to boards view)
    state = appReducer(state, {
        type: 'SET_MODAL_OPEN',
        payload: { modal: 'editTicket', isOpen: false }
    });

    state = {
        jiraState: {
            ...state.jiraState,
            history: currentState.jiraState.history,
        },
        uiState: {
            ...state.uiState,
            search: currentState.uiState.search,
            filters: currentState.uiState.filters,
        }
    };

    // Get final state for logging
    const finalBoard = state.jiraState.boards.find(b => b.id === currentBoard.id);
    const uiuxReviewColumn = finalBoard?.boardColumns.find(col => col.name === 'UI/UX Review');
    const readyForDeploymentColumn = finalBoard?.boardColumns.find(col => col.name === 'Ready For Deployment');
    const obsoleteTestingColumnExists = finalBoard?.boardColumns.find(col => col.name === 'Obsolete Testing');

    console.log('📊 Final state:', {
        boardColumnsCount: finalBoard?.boardColumns.length || 0,
        uiuxReviewColumnExists: !!uiuxReviewColumn,
        readyForDeploymentColumnExists: !!readyForDeploymentColumn,
        obsoleteTestingColumnExists: !!obsoleteTestingColumnExists,
        searchFunctionalityStatus: state.jiraState.tickets.find(t => t.id === searchFunctionalityTicket.id)?.status,
        searchFunctionalityPriority: state.jiraState.tickets.find(t => t.id === searchFunctionalityTicket.id)?.priority,
        profilePicturePriority: state.jiraState.tickets.find(t => t.id === profilePictureBug.id)?.priority,
        userOnboardingStatus: state.jiraState.tickets.find(t => t.id === userOnboardingTask.id)?.status,
        userOnboardingDueDate: state.jiraState.tickets.find(t => t.id === userOnboardingTask.id)?.dueDate,
    });

    console.log('🔍 Starting state comparison...');

    // Compare the resulting state with the current state
    // Compare the states using deepCompareIdsOnly to normalize dynamic IDs and timestamps
    // This preserves business values while normalizing dynamic IDs and timestamps
    const [matching, report] = deepCompareIdsOnly(state, currentState);

    if (!matching) {
        console.log('❌ States do not match. Difference report:');
        console.log(report);
    } else {
        console.log('✅ States match successfully! Board column management and ticket operations workflow completed correctly.');
    }

    return {
        success: matching,
        differenceReport: matching ? undefined : report,
    };
}

export const description = 'On the board, rename the column "Frontend Review" to "UI/UX Review". Remove the column "Obsolete Testing" entirely from the workflow. After that, create a new column named "Ready For Deployment". Move the ticket "Search Functionality Upgrade" from the "In Progress" column to the "UI/UX Review" column. Open the bug "Profile Picture Upload Failure" and set its priority to High. For the task "User Onboarding Flow Redesign", set the due date to exactly 5 days from today and update its status from "To Do" to "In Progress". Finally, update the priority of the ticket "Search Functionality Upgrade" to Highest after moving it.';
