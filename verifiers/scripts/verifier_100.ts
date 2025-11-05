import { AppState, Ticket, StatusCategory, TicketPriority, SprintStatus, Sprint, HistoryAction, User } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompareComprehensive } from '../compare';


/**
 * Verifier 100: Edit the description of TICKET-12 to 'This is a major bug'. 
 * Change priority to high, change its status to 'In Progress', create a new sprint, 
 * move the ticket to the sprint, start the sprint.
 * 
 * Golden Path:
 * 1. In the 'Backlog' board, click on 'TICKET-12'.
 * 2. In the 'Description' field, change the description to 'This is a major bug'.
 * 3. Click on the 'Priority' input field and choose 'High'.
 * 4. Click on the 'Status' input field and choose 'In Progress'
 * 5. Click on 'Create sprint' on the Backlog accordion.
 * 6. Drag and drop 'TICKET-12' into newly created sprint.
 * 7. Click on 'Start sprint'
 * 8. From the popup modal, click on 'Start' button.
 */
export async function verifier_100(
    initialState: AppState,
    currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
    console.log('🔄 Starting Verifier 100: Edit Ticket, Create Sprint, and Start Sprint Workflow');

    // Get required entities from initial state
    const currentUser = initialState.jiraState.users[0];
    if (!currentUser) {
        console.error('❌ No user found in initial state');
        return {
            success: false,
            differenceReport: 'No user found in initial state',
        };
    }

    // Find TICKET-12
    const ticket12 = initialState.jiraState.tickets.find(
        ticket => ticket.id === 'TICKET-12'
    );

    if (!ticket12) {
        console.error('❌ TICKET-12 not found in initial state');
        return {
            success: false,
            differenceReport: 'TICKET-12 not found in initial state',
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

    console.log('📋 Found required entities:', {
        currentUser: currentUser.name,
        project: currentProject.name,
        board: currentBoard.name,
        ticket12: ticket12.title,
        ticket12Status: ticket12.status,
        ticket12Priority: ticket12.priority,
    });

    // Simulate the sequence of actions using reducer actions
    let state = { ...initialState };

    // Ensure proper access control setup by setting current project
    // This will trigger access control check with the fixed system
    if (currentProject) {
        console.log('🔄 Setting up access control for current project...');
        const currentUser = initialState.jiraState.users[0];
        if (currentUser) {
            state = appReducer(state, {
                type: 'SET_USER_ROLE_FOR_PROJECT',
                payload: { projectId: currentProject.id, role: currentUser.role }
            });
        }
    }

    // Step 1: Edit TICKET-12 description to 'This is a major bug'
    console.log('🔄 Step 1: Editing TICKET-12 description...');

    const ticketWithNewDescription = {
        ...ticket12,
        description: 'This is a major bug',
        updatedAt: new Date().toISOString(),
    };
    state = appReducer(state, {
        type: 'UPDATE_TICKET',
        payload: ticketWithNewDescription,
    });

    state = appReducer(state, {
        type: 'ADD_HISTORY_ITEM',
        payload: {
            author: currentUser,
            action: HistoryAction.UPDATE,
            field: 'description',
            oldValue: ticket12.description || '',
            newValue: 'This is a major bug',
            ticket: ticketWithNewDescription,
        },
    });

    // Step 2: Change TICKET-12 priority to 'High'
    console.log('🔄 Step 2: Changing TICKET-12 priority to High...');

    const ticketWithHighPriority = {
        ...ticketWithNewDescription,
        priority: TicketPriority.High,
        updatedAt: new Date().toISOString(),
    };
    state = appReducer(state, {
        type: 'UPDATE_TICKET',
        payload: ticketWithHighPriority,
    });

    state = appReducer(state, {
        type: 'ADD_HISTORY_ITEM',
        payload: {
            author: currentUser,
            action: HistoryAction.CHANGE_PRIORITY,
            field: 'priority',
            oldValue: ticket12.priority || 'Medium',
            newValue: 'High',
            ticket: ticketWithHighPriority,
        },
    });

    // Step 3: Change TICKET-12 status to 'In Progress'
    console.log('🔄 Step 3: Changing TICKET-12 status to In Progress...');

    const ticketWithInProgressStatus = {
        ...ticketWithHighPriority,
        status: StatusCategory.InProgress,
        updatedAt: new Date().toISOString(),
    };
    state = appReducer(state, {
        type: 'UPDATE_TICKET',
        payload: ticketWithInProgressStatus,
    });

    state = appReducer(state, {
        type: 'ADD_HISTORY_ITEM',
        payload: {
            author: currentUser,
            action: HistoryAction.CHANGE_STATUS,
            field: 'status',
            oldValue: ticket12.status || 'todo',
            newValue: 'in-progress',
            ticket: ticketWithInProgressStatus,
        },
    });

    // Step 4: Create a new sprint (default: "SCRUM Sprint 5", 2 weeks duration, start date: today)
    console.log('🔄 Step 4: Creating new sprint...');

    // Calculate sprint dates (2 weeks duration from today)
    const startDate = new Date();
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + 14); // 2 weeks

    // Generate sprint name based on existing sprints (SCRUM Sprint 5)
    const existingSprints = (state.jiraState.sprints || []).filter(sprint =>
        sprint.boardId === currentBoard.id
    );
    const sprintNumber = existingSprints.length + 1;
    const sprintName = `SCRUM Sprint ${sprintNumber}`;

    state = appReducer(state, {
        type: 'CREATE_SPRINT',
        payload: {
            name: sprintName,
            goal: '',
            startDate: startDate.toISOString(),
            endDate: endDate.toISOString(),
            board: currentBoard,
        },
    });

    // Find the created sprint
    const createdSprint = (state.jiraState.sprints || []).find(sprint => sprint.name === sprintName);
    if (!createdSprint) {
        console.error('❌ Created sprint not found');
        return {
            success: false,
            differenceReport: 'Created sprint not found after creation',
        };
    }

    // Step 5: Move TICKET-12 to the new sprint
    console.log('🔄 Step 5: Moving TICKET-12 to the new sprint...');

    state = appReducer(state, {
        type: 'MOVE_TICKET_TO_SPRINT',
        payload: {
            ticketId: 'TICKET-12',
            sprintId: createdSprint.id,
        },
    });

    const updatedTicketWithSprint = state.jiraState.tickets.find(t => t.id === 'TICKET-12');
    if (updatedTicketWithSprint) {
        state = appReducer(state, {
            type: 'ADD_HISTORY_ITEM',
            payload: {
                author: currentUser,
                action: HistoryAction.ADD_TO_SPRINT,
                field: 'sprint',
                oldValue: 'None',
                newValue: sprintName,
                ticket: updatedTicketWithSprint, // Use the actual ticket as it is in state
            },
        });
    }

    // Step 6: Start the sprint
    console.log('🔄 Step 6: Starting the sprint...');

    state = appReducer(state, {
        type: 'START_SPRINT',
        payload: createdSprint.id,
    });

    // Update the sprint with the actual start and end dates from the modal
    const updatedSprint: Sprint = {
        ...createdSprint,
        name: sprintName,
        goal: '',
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        status: SprintStatus.InProgress,
        updatedAt: new Date().toISOString(),
    };

    state = appReducer(state, {
        type: 'UPDATE_SPRINT',
        payload: updatedSprint,
    });

    // Update the board to include the active sprint
    const updatedBoard = {
        ...currentBoard,
        activeSprints: [...(currentBoard.activeSprints || []), updatedSprint],
        updatedAt: new Date().toISOString(),
    };

    state = appReducer(state, {
        type: 'UPDATE_BOARD',
        payload: updatedBoard,
    });

    // Update all tickets that are assigned to this sprint
    // This is necessary because MOVE_TICKET_TO_SPRINT copies the sprint object to tickets,
    // so when we update the sprint, we need to update the tickets' sprint data too
    console.log('🔄 Updating tickets with new sprint data...');
    const ticketsInSprint = state.jiraState.tickets.filter(ticket =>
        ticket.sprintId === updatedSprint.id
    );

    for (const ticket of ticketsInSprint) {
        const updatedTicket = {
            ...ticket,
            sprint: updatedSprint, // Update with the new sprint data
            updatedAt: new Date().toISOString(),
        };

        state = appReducer(state, {
            type: 'UPDATE_TICKET',
            payload: updatedTicket,
        });
    }

    // Update history items that reference tickets with the old sprint data
    // This is crucial to ensure history items have the correct sprint status
    console.log('🔄 Updating history items with new sprint data...');
    const updatedHistory = state.jiraState.history.map(historyItem => {
        if (historyItem.ticket && historyItem.ticket.sprint && historyItem.ticket.sprint.id === updatedSprint.id) {
            return {
                ...historyItem,
                ticket: {
                    ...historyItem.ticket,
                    sprint: updatedSprint, // Update sprint data in history item
                },
            };
        }
        return historyItem;
    });

    // Update the state with the corrected history
    state = {
        ...state,
        jiraState: {
            ...state.jiraState,
            history: updatedHistory,
        },
    };



    // Step 7: Ensure we're on boards view (default view)
    console.log('🔄 Step 7: Ensuring boards view is active...');
    // No action needed as boards view is the default view

    // Get final state for logging
    const finalTicket12 = state.jiraState.tickets.find(t => t.id === 'TICKET-12');
    const finalSprint = (state.jiraState.sprints || []).find(s => s.name === sprintName);
    const finalBoard = state.jiraState.boards.find(b => b.id === currentBoard.id);

    console.log('📊 Final state:', {
        // ticket23Description: finalTicket23?.description,
        // ticket23Priority: finalTicket23?.priority,
        // ticket23Status: finalTicket23?.status,
        // ticket23Sprint: finalTicket23?.sprint?.name,
        sprintName: finalSprint?.name,
        sprintStatus: finalSprint?.status,
        sprintStartDate: finalSprint?.startDate,
        sprintEndDate: finalSprint?.endDate,
        boardActiveSprints: finalBoard?.activeSprints?.length,
        toastsCount: state.uiState.toasts.length,
    });

    

    console.log('🔍 Starting state comparison...');

    // Compare the resulting state with the current state
    const [matching, report] = deepCompareComprehensive(state, currentState);

    if (!matching) {
        console.log('❌ States do not match. Difference report:');
        console.log(report);
    } else {
        console.log('✅ States match successfully! Edit Ticket, Create Sprint, and Start Sprint workflow completed correctly.');
    }

    return {
        success: matching,
        differenceReport: matching ? undefined : report,
    };
}

export const description = 'Edit the description of TICKET-12 to \'This is a major bug\'. Change priority to high, change its status to \'In Progress\', create a new sprint, move the ticket to the sprint, start the sprint.';
