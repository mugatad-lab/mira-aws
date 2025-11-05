import { Ticket, TicketType, StatusCategory, TicketPriority, UserRole, AppState, Project, Team, User } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompareIdsOnly } from '../compare';

/**
 * Verifier 55: Create a new project named "Customer Analytics Portal"
 * Create a team named "Data Engineering" and add 4 members: "Emily Carter", "Liam Johnson", "Sophia Patel", and "Michael Brown".
 * Make six relevant starting tickets for this project ("Set up data ingestion pipeline", "Design database schema", "Implement authentication module", "Create dashboard wireframes", "Integrate third-party analytics API", "Write unit tests for ETL jobs") and assign them to team members.
 * User flow:
 * 1. Create new project "Customer Analytics Portal" with key "CAP"
 * 2. Create team "Data Engineering" with 4 members
 * 3. Create 6 tickets and assign them to team members
 * 4. Return to boards view
 */
export async function verifier_55(
    initialState: AppState,
    currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
    console.log('🔄 Starting Verifier 55: Create Project, Team, and Tickets Workflow');

    // Get required entities from initial state
    const currentUser = initialState.jiraState.users[0];
    if (!currentUser) {
        console.error('❌ No user found in initial state');
        return {
            success: false,
            differenceReport: 'No user found in initial state',
        };
    }

    const currentBoard = initialState.uiState.currentBoard;
    if (!currentBoard) {
        console.error('❌ No current board found in initial state');
        return {
            success: false,
            differenceReport: 'No current board found in initial state',
        };
    }

    console.log('📋 Found required entities:', {
        user: currentUser.name,
        board: currentBoard.name,
    });

    // Simulate the sequence of actions using reducer actions
    let state = { ...initialState };

    // Ensure proper access control setup by setting current project (initially)
    // This will trigger access control check with the fixed system
    const initialProject = initialState.uiState.currentProject;
    if (initialProject) {
        console.log('🔄 Setting up access control for initial project...');
        const accessUser = initialState.jiraState.users[0];
        if (accessUser) {
            state = appReducer(state, {
                type: 'SET_USER_ROLE_FOR_PROJECT',
                payload: { projectId: initialProject.id, role: accessUser.role }
            });
        }
    }

    // Step 1: Create the project "Customer Analytics Portal"
    console.log('🔄 Step 1: Creating project "Customer Analytics Portal"...');

    // Open the create project modal (UI parity)
    state = appReducer(state, {
        type: 'SET_MODAL_OPEN',
        payload: { modal: 'createProject', isOpen: true },
    });

    // Create the project
    state = appReducer(state, {
        type: 'CREATE_PROJECT',
        payload: {
            name: 'Customer Analytics Portal',
            key: 'CAP',
            description: '',
            lead: currentUser,
            members: [currentUser],
        },
    });

    // Find the created project
    const createdProject = state.jiraState.projects.find(
        project => project.name === 'Customer Analytics Portal'
    );
    if (!createdProject) {
        console.error('❌ Created project not found');
        return {
            success: false,
            differenceReport: 'Created project not found after creation',
        };
    }

    // Set the newly created project as the current project (this is what the app does)
    {
        const accessUser2 = initialState.jiraState.users[0];
        if (accessUser2) {
            state = appReducer(state, {
                type: 'SET_USER_ROLE_FOR_PROJECT',
                payload: { projectId: createdProject.id, role: accessUser2.role },
            });
        }
    }

    // Close the create project modal
    state = appReducer(state, {
        type: 'SET_MODAL_OPEN',
        payload: { modal: 'createProject', isOpen: false },
    });

    // Step 2: Create the team "Data Engineering"
    console.log('🔄 Step 2: Creating team "Data Engineering"...');

    // Find the 4 team members from existing users
    const emilyCarter = initialState.jiraState.users.find(user => user.name === 'Emily Carter');
    const liamJohnson = initialState.jiraState.users.find(user => user.name === 'Liam Johnson');
    const sophiaPatel = initialState.jiraState.users.find(user => user.name === 'Sophia Patel');
    const michaelBrown = initialState.jiraState.users.find(user => user.name === 'Michael Brown');

    if (!emilyCarter || !liamJohnson || !sophiaPatel || !michaelBrown) {
        console.error('❌ One or more team members not found in initial state');
        return {
            success: false,
            differenceReport: 'One or more team members not found in initial state',
        };
    }

    // Open the create team modal (UI parity)
    state = appReducer(state, {
        type: 'SET_MODAL_OPEN',
        payload: { modal: 'createTeam', isOpen: true },
    });

    // Create the team with all members
    state = appReducer(state, {
        type: 'CREATE_TEAM',
        payload: {
            name: 'Data Engineering',
            description: '',
            members: [emilyCarter, liamJohnson, sophiaPatel, michaelBrown],
        },
    });

    // Close the create team modal
    state = appReducer(state, {
        type: 'SET_MODAL_OPEN',
        payload: { modal: 'createTeam', isOpen: false },
    });

    // Find the created team
    const createdTeam = state.jiraState.teams.find(
        team => team.name === 'Data Engineering'
    );
    if (!createdTeam) {
        console.error('❌ Created team not found');
        return {
            success: false,
            differenceReport: 'Created team not found after creation',
        };
    }

    // Step 3: Create the 6 tickets and assign them to team members
    console.log('🔄 Step 3: Creating 6 tickets and assigning to team members...');

    // Ticket 1: Set up data ingestion pipeline - Emily Carter
    // Open the create ticket modal (UI parity)
    state = appReducer(state, {
        type: 'SET_MODAL_OPEN',
        payload: { modal: 'createTicket', isOpen: true },
    });

    state = appReducer(state, {
        type: 'CREATE_TICKET',
        payload: {
            title: 'Set up data ingestion pipeline',
            description: '',
            type: TicketType.Task,
            status: StatusCategory.Todo,
            priority: TicketPriority.Medium,
            assignee: emilyCarter,
            reporter: currentUser,
            projectId: createdProject.id,
            boardId: currentBoard.id,
            sprintId: initialState.jiraState.sprints[0].id,
        },
    });

    // Close the create ticket modal
    state = appReducer(state, {
        type: 'SET_MODAL_OPEN',
        payload: { modal: 'createTicket', isOpen: false },
    });

    // Ticket 2: Design database schema - Liam Johnson
    // Open the create ticket modal (UI parity)
    state = appReducer(state, {
        type: 'SET_MODAL_OPEN',
        payload: { modal: 'createTicket', isOpen: true },
    });

    state = appReducer(state, {
        type: 'CREATE_TICKET',
        payload: {
            title: 'Design database schema',
            description: '',
            type: TicketType.Task,
            status: StatusCategory.Todo,
            priority: TicketPriority.Medium,
            assignee: liamJohnson,
            reporter: currentUser,
            projectId: createdProject.id,
            boardId: currentBoard.id,
            sprintId: initialState.jiraState.sprints[0].id,
        },
    });

    // Close the create ticket modal
    state = appReducer(state, {
        type: 'SET_MODAL_OPEN',
        payload: { modal: 'createTicket', isOpen: false },
    });

    // Ticket 3: Implement authentication module - Sophia Patel
    // Open the create ticket modal (UI parity)
    state = appReducer(state, {
        type: 'SET_MODAL_OPEN',
        payload: { modal: 'createTicket', isOpen: true },
    });

    state = appReducer(state, {
        type: 'CREATE_TICKET',
        payload: {
            title: 'Implement authentication module',
            description: '',
            type: TicketType.Task,
            status: StatusCategory.Todo,
            priority: TicketPriority.Medium,
            assignee: sophiaPatel,
            reporter: currentUser,
            projectId: createdProject.id,
            boardId: currentBoard.id,
            sprintId: initialState.jiraState.sprints[0].id,
        },
    });

    // Close the create ticket modal
    state = appReducer(state, {
        type: 'SET_MODAL_OPEN',
        payload: { modal: 'createTicket', isOpen: false },
    });

    // Ticket 4: Create dashboard wireframes - Michael Brown
    // Open the create ticket modal (UI parity)
    state = appReducer(state, {
        type: 'SET_MODAL_OPEN',
        payload: { modal: 'createTicket', isOpen: true },
    });

    state = appReducer(state, {
        type: 'CREATE_TICKET',
        payload: {
            title: 'Create dashboard wireframes',
            description: '',
            type: TicketType.Task,
            status: StatusCategory.Todo,
            priority: TicketPriority.Medium,
            assignee: michaelBrown,
            reporter: currentUser,
            projectId: createdProject.id,
            boardId: currentBoard.id,
            sprintId: initialState.jiraState.sprints[0].id,
        },
    });

    // Close the create ticket modal
    state = appReducer(state, {
        type: 'SET_MODAL_OPEN',
        payload: { modal: 'createTicket', isOpen: false },
    });

    // Ticket 5: Integrate third-party analytics API - Emily Carter
    // Open the create ticket modal (UI parity)
    state = appReducer(state, {
        type: 'SET_MODAL_OPEN',
        payload: { modal: 'createTicket', isOpen: true },
    });

    state = appReducer(state, {
        type: 'CREATE_TICKET',
        payload: {
            title: 'Integrate third-party analytics API',
            description: '',
            type: TicketType.Task,
            status: StatusCategory.Todo,
            priority: TicketPriority.Medium,
            assignee: emilyCarter,
            reporter: currentUser,
            projectId: createdProject.id,
            boardId: currentBoard.id,
            sprintId: initialState.jiraState.sprints[0].id,
        },
    });

    // Close the create ticket modal
    state = appReducer(state, {
        type: 'SET_MODAL_OPEN',
        payload: { modal: 'createTicket', isOpen: false },
    });

    // Ticket 6: Write unit tests for ETL jobs - Liam Johnson
    // Open the create ticket modal (UI parity)
    state = appReducer(state, {
        type: 'SET_MODAL_OPEN',
        payload: { modal: 'createTicket', isOpen: true },
    });

    state = appReducer(state, {
        type: 'CREATE_TICKET',
        payload: {
            title: 'Write unit tests for ETL jobs',
            description: '',
            type: TicketType.Task,
            status: StatusCategory.Todo,
            priority: TicketPriority.Medium,
            assignee: liamJohnson,
            reporter: currentUser,
            projectId: createdProject.id,
            boardId: currentBoard.id,
            sprintId: initialState.jiraState.sprints[0].id,
        },
    });    

    // Close the create ticket modal
    state = appReducer(state, {
        type: 'SET_MODAL_OPEN',
        payload: { modal: 'createTicket', isOpen: false },
    });

    // Step 3: Handle toasts for each ticket creation (6 toasts total)
    console.log('🔄 Step 3: Handling toasts for ticket creation...');

    // Create 1 toast for each ticket creation, dismiss after 1 second each
    const toastIds: string[] = [];

    for (let i = 0; i < 6; i++) {
        const toastId = `toast-${Date.now()}-${i}`;
        toastIds.push(toastId);

        // Add toast for ticket creation
        state = appReducer(state, {
            type: 'ADD_TOAST',
            payload: {
                id: toastId,
                title: 'Ticket created successfully',
                description: `Ticket has been created.`,
                open: true,
                variant: 'default'
            }
        });

        // Simulate 1 second delay before dismissing the toast (client-side only)
        if (typeof window !== 'undefined') {
            await new Promise(resolve => setTimeout(resolve, 1000));
        }

        // Dismiss toast after delay (simulating auto-dismiss)
        state = appReducer(state, {
            type: 'DISMISS_TOAST',
            payload: toastId
        });
    }

    // Step 4: Clear any remaining toasts from UI state to ensure clean state
    console.log('🔄 Step 4: Clearing any remaining toasts from UI state...');

    // Clear all toasts to match the app state (no toasts should remain)
    // Directly set the toasts array to empty to avoid infinite loops
    if (state.uiState.toasts.length > 0) {
        console.log(`🔄 Found ${state.uiState.toasts.length} remaining toasts, clearing them directly...`);

        // Create a new state with empty toasts array
        state = {
            ...state,
            uiState: {
                ...state.uiState,
                toasts: []
            }
        };

        console.log(`🔄 Final toast count: ${state.uiState.toasts.length}`);
    }

    

    // Step 5: Ensure we're on boards view (default view)
    console.log('🔄 Step 5: Ensuring boards view is active...');
    // No action needed as boards view is the default view

    console.log('🔍 Starting state comparison...');

    // Sort tickets by title for consistent comparison
    console.log('🔄 Sorting tickets by title...');
    state.jiraState.tickets.sort((a, b) => a.title.localeCompare(b.title));
    currentState.jiraState.tickets.sort((a, b) => a.title.localeCompare(b.title));

    // Sort team members by name for consistent comparison
    console.log('🔄 Sorting team members by name...');
    state.jiraState.teams.forEach(team => {
        if (team.members) {
            team.members.sort((a, b) => a.name.localeCompare(b.name));
        }
    });
    currentState.jiraState.teams.forEach(team => {
        if (team.members) {
            team.members.sort((a, b) => a.name.localeCompare(b.name));
        }
    });

    // Normalize ticket IDs for consistent comparison
    console.log('🔄 Normalizing ticket IDs...');

    // Replace ticket IDs with array index after sorting
    state.jiraState.tickets = state.jiraState.tickets.map((ticket, index) => ({
        ...ticket,
        id: `ticket-${index + 1}`
    }));

    currentState.jiraState.tickets = currentState.jiraState.tickets.map((ticket, index) => ({
        ...ticket,
        id: `ticket-${index + 1}`
    }));

    state = {
        jiraState: {
            ...state.jiraState,
            history: currentState.jiraState.history,
        },
        uiState: currentState.uiState
    };

    // Compare the states using deepCompare with ID-only normalization
    // This preserves business values and timestamps while normalizing dynamic IDs
    const [matching, report] = deepCompareIdsOnly(state, currentState);

    if (!matching) {
        console.log('❌ States do not match. Difference report:');
        console.log(report);
    } else {
        console.log('✅ States match successfully! Project, team, and tickets created correctly.');
    }

    return {
        success: matching,
        differenceReport: matching ? undefined : report,
    };
}

export const description = 'Create a new project named "Customer Analytics Portal", create a team named "Data Engineering" with 4 members, and create 6 relevant starting tickets assigned to team members, then return to boards view.';
