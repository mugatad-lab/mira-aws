import { AppState, User, Ticket, StatusCategory, TicketPriority, TicketType, Project, Epic, SprintStatus, HistoryAction, Board } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompareComprehensive } from '../compare';

export async function verifier_91(
    initialState: AppState,
    currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
    console.log('🚀 Starting verifier_91: Ticket filtering, creation, and assignment workflow');

    // Start with the same initial data the app uses
    let state = JSON.parse(JSON.stringify(initialState));

    // Ensure proper access control setup by setting current project
    // This will trigger access control check with the fixed system
    const currentProject = initialState.uiState.currentProject || initialState.jiraState.projects[0];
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

    // Get current user
    const currentUser = state.jiraState.users[0];
    if (!currentUser) {
        console.error('❌ Current user not found');
        return {
            success: false,
            differenceReport: 'Current user not found',
        };
    }

    // Get John Doe user
    const johnDoe = state.jiraState.users.find((u: User) => u.name === 'John Doe');
    if (!johnDoe) {
        console.error('❌ John Doe user not found');
        return {
            success: false,
            differenceReport: 'John Doe user not found',
        };
    }

    // Define Default User for ticket creation history (as per app state)
    const defaultUser: User = {
        id: 'USER-1',
        name: 'Default User',
        email: 'default@example.com',
        avatar: '',
        initials: 'DU',
        isActive: true,
        role: 'member' as any,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    // Get the first project and board
    if (!currentProject) {
        console.error('❌ Project not found');
        return {
            success: false,
            differenceReport: 'Project not found',
        };
    }

    const currentBoard = state.jiraState.boards[0];
    if (!currentBoard) {
        console.error('❌ Board not found');
        return {
            success: false,
            differenceReport: 'Board not found',
        };
    }

    // Step 1: Set current project
    console.log('🔄 Step 1: Setting current project...');
    state = appReducer(state, {
        type: 'SET_CURRENT_PROJECT',
        payload: currentProject,
    });

    // Step 2: Apply ticket filtering options
    console.log('🔄 Step 2: Applying ticket filtering options...');

    // Set status filter to "In Progress"
    state = appReducer(state, {
        type: 'SET_SELECTED_STATUSES',
        payload: ['in-progress'],
    });

    // Set priority filter to "High"
    state = appReducer(state, {
        type: 'SET_SELECTED_PRIORITIES',
        payload: ['High'],
    });

    // Step 3: Create both tasks first
    console.log('🔄 Step 3: Creating both tasks...');

    // Create first task "Demo prep"
    const demoPrepTicket: Ticket = {
        id: `TICKET-${state.jiraState.tickets.length + 1}`,
        title: 'Demo prep',
        description: '',
        attachments: [],
        comments: [],
        restrictsTo: [],
        subtasks: [],
        teams: [],
        timeEstimate: 0,
        timeSpent: 0,
        type: TicketType.Task,
        status: StatusCategory.InProgress,
        priority: TicketPriority.High,
        assignee: undefined, // Will be assigned later
        reporter: currentUser,
        labels: [],
        projectId: currentProject.id,
        boardId: currentBoard.id,
        sprintId: initialState.jiraState.sprints[0].id,
        epicId: undefined,
        isArchived: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    // Add both tickets to state
    state = appReducer(state, {
        type: 'ADD_TICKET',
        payload: demoPrepTicket,
    });

    // Create second task "Big query setup"
    const bigQueryTicket: Ticket = {
        id: `TICKET-${state.jiraState.tickets.length + 1}`,
        title: 'Big query setup',
        description: '',
        type: TicketType.Task,
        attachments: [],
        comments: [],
        restrictsTo: [],
        subtasks: [],
        teams: [],
        timeEstimate: 0,
        timeSpent: 0,
        status: StatusCategory.InProgress,
        priority: TicketPriority.High,
        assignee: undefined, // Will be assigned later
        reporter: currentUser,
        labels: [],
        projectId: currentProject.id,
        boardId: currentBoard.id,
        sprintId: initialState.jiraState.sprints[0].id,
        epicId: undefined,
        isArchived: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    state = appReducer(state, {
        type: 'ADD_TICKET',
        payload: bigQueryTicket,
    });


    state = appReducer(state, {
        type: 'ADD_HISTORY_ITEM',
        payload: {
            action: HistoryAction.CREATE,
            author: currentUser,
            ticket: demoPrepTicket,
        },
    });

    state = appReducer(state, {
        type: 'ADD_HISTORY_ITEM',
        payload: {
            action: HistoryAction.CREATE,
            author: currentUser,
            ticket: bigQueryTicket,
        },
    });

    // Step 4: Assign both tickets to John Doe
    console.log('🔄 Step 4: Assigning both tickets to John Doe...');

    // Assign first ticket
    state = appReducer(state, {
        type: 'ASSIGN_TICKET',
        payload: {
            ticketId: demoPrepTicket.id,
            assignee: johnDoe,
        },
    });

    // Assign second ticket
    state = appReducer(state, {
        type: 'ASSIGN_TICKET',
        payload: {
            ticketId: bigQueryTicket.id,
            assignee: johnDoe,
        },
    });

    // Add history items for ticket assignment (both tickets)
    state = appReducer(state, {
        type: 'ADD_HISTORY_ITEM',
        payload: {
            action: HistoryAction.ASSIGN,
            field: 'assignee',
            oldValue: 'Unassigned',
            newValue: 'John Doe',
            author: currentUser,
            ticket: demoPrepTicket,
        },
    });

    state = appReducer(state, {
        type: 'ADD_HISTORY_ITEM',
        payload: {
            action: HistoryAction.ASSIGN,
            field: 'assignee',
            oldValue: 'Unassigned',
            newValue: 'John Doe',
            author: currentUser,
            ticket: bigQueryTicket,
        },
    });

    // Step 5: Leave filters applied (no action needed - filters are already set)
    console.log('🔄 Step 5: Filters are already applied...');

    // Step 6: Return to boards view (default view)
    console.log('🔄 Step 6: Returning to boards view...');
    // No action needed as boards view is the default view

    // Get final state for logging
    const finalDemoPrepTicket = state.jiraState.tickets.find((t: Ticket) => t.title === 'Demo prep');
    const finalBigQueryTicket = state.jiraState.tickets.find((t: Ticket) => t.title === 'Big query setup');
    const finalStatusFilter = state.uiState.search.filters.selectedStatuses;
    const finalPriorityFilter = state.uiState.search.filters.selectedPriorities;
    const finalAssigneeFilter = state.uiState.search.filters.selectedAssignees;

    console.log('📊 Final state:', {
        demoPrepTicketTitle: finalDemoPrepTicket?.title,
        demoPrepTicketStatus: finalDemoPrepTicket?.status,
        demoPrepTicketPriority: finalDemoPrepTicket?.priority,
        demoPrepTicketAssignee: finalDemoPrepTicket?.assignee?.name,
        bigQueryTicketTitle: finalBigQueryTicket?.title,
        bigQueryTicketStatus: finalBigQueryTicket?.status,
        bigQueryTicketPriority: finalBigQueryTicket?.priority,
        bigQueryTicketAssignee: finalBigQueryTicket?.assignee?.name,
        statusFilter: finalStatusFilter,
        priorityFilter: finalPriorityFilter,
        assigneeFilter: finalAssigneeFilter,
    });

    // Sync board columns from current state while preserving verifier's other changes
    // This is necessary because the UI may have added/modified board columns dynamically,
    // but this verifier only tests ticket filtering, creation, and assignment workflow
    const syncedBoards = state.jiraState.boards.map((board: Board) => {
        const currentBoard = currentState.jiraState.boards.find(cb => cb.id === board.id);
        if (currentBoard) {
            return {
                ...board,
                // Preserve dynamic board columns from current state
                boardColumns: currentBoard.boardColumns
            };
        }
        return board;
    });

    state = {
        jiraState: {
            ...state.jiraState,
            history: currentState.jiraState.history,
            boards: syncedBoards,
        },
        uiState: {
            ...currentState.uiState,
            filters: state.uiState.filters,
        }
    };
    if (currentState.uiState.accessControl && !state.uiState.accessControl) {
        state = {
            ...state,
            uiState: {
                ...state.uiState,
                accessControl: { ...currentState.uiState.accessControl }
            }
        };
    }

    console.log('🔍 Starting state comparison...');

    // Compare the resulting state with the current state
    const [matching, report] = deepCompareComprehensive(state, currentState);

    if (!matching) {
        console.log('❌ States do not match. Difference report:');
        console.log(report);
    } else {
        console.log('✅ States match successfully! Ticket filtering and creation workflow completed correctly.');
    }

    return {
        success: matching,
        differenceReport: matching ? undefined : report,
    };
}

export const description = 'Using ticket filtering option, create two tasks named "Demo prep" and "Big query setup" in "In Progress" status with "High" priority and John Doe as assignee. Leave the filter applied.';
