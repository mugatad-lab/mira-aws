import { Ticket, TicketType, StatusCategory, TicketPriority, AppState, SprintStatus } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompareIdsOnly } from '../compare';

/**
 * Verifier 5: Set up a Sprint named SCRUM Sprint Alpha, add 5 Tickets (Login Screen design, Signup screen design, Forget password design, dashboard homescreen design, and Update profile screen design) to it, and start the sprint
 * User flow:
 * 1. Create a new sprint named "SCRUM Sprint Alpha" with 2-week duration, start date 08-08-2025 at 12:00 AM
 * 2. Add the 5 specified tickets to the sprint
 * 3. Start the sprint
 * 4. Return to boards view
 */
export async function verifier_5(
    initialState: AppState,
    currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
    console.log('🔄 Starting Verifier 5: Create Sprint and Add Tickets Workflow');

    // Find the required tickets in the initial state
    const requiredTickets = [
        'Login Screen design',
        'Signup screen design',
        'Forget password design',
        'dashboard homescreen design',
        'Update profile screen design'
    ];

    const foundTickets = requiredTickets.map(title =>
        initialState.jiraState.tickets.find(ticket => ticket.title === title)
    );

    // Check if all required tickets exist
    const missingTickets = foundTickets.filter(ticket => !ticket);
    if (missingTickets.length > 0) {
        const missingTitles = requiredTickets.filter((_, index) => !foundTickets[index]);
        console.error('❌ Some required tickets not found in initial state:', missingTitles);
        return {
            success: false,
            differenceReport: `Required tickets not found in initial state: ${missingTitles.join(', ')}`,
        };
    }

    // Get required entities
    const currentProject = initialState.uiState.currentProject;
    const currentBoard = initialState.uiState.currentBoard;
    const firstUser = initialState.jiraState.users[0];

    if (!currentProject || !currentBoard || !firstUser) {
        console.error('❌ Missing required entities (project/board/user) in initial state');
        return {
            success: false,
            differenceReport: 'Missing required entities (project/board/user) in initial state',
        };
    }

    console.log('📋 Found required entities:', {
        tickets: foundTickets.map(t => t?.title),
        project: currentProject.name,
        board: currentBoard.name,
        user: firstUser.name,
    });

    // Simulate the sequence of actions using reducer actions
    let state = { ...initialState };

    // Ensure proper access control setup by setting current project
    // This will trigger access control check with the fixed system
    if (currentProject) {
        console.log('🔄 Setting up access control for current project...');
        state = appReducer(state, {
            type: 'SET_USER_ROLE_FOR_PROJECT',
            payload: {
                projectId: currentProject.id,
                role: firstUser.role
            }
        });
    }

    // Step 1: Create the sprint "SCRUM Sprint Alpha" with specific dates and duration
    console.log('🔄 Step 1: Creating sprint "SCRUM Sprint Alpha"...');

    // Create sprint with placeholder dates (will be replaced when starting)
    const now = new Date().toISOString();

    state = appReducer(state, {
        type: 'CREATE_SPRINT',
        payload: {
            name: 'SCRUM Sprint Alpha',
            goal: '',
            startDate: now,
            endDate: now,
            board: currentBoard,
        },
    });



    // Step 2: Add all 5 tickets to the sprint
    console.log('🔄 Step 2: Adding tickets to sprint...');

    // Find the sprint that was created to get its ID
    const createdSprint = state.jiraState.sprints.find(sprint => sprint.name === 'SCRUM Sprint Alpha');
    if (!createdSprint) {
        console.error('❌ Created sprint not found');
        return {
            success: false,
            differenceReport: 'Created sprint not found after creation',
        };
    }

    for (let i = 0; i < foundTickets.length; i++) {
        const ticket = foundTickets[i];
        if (ticket) {
            console.log(`🔄 Adding ticket ${i + 1}: ${ticket.title}`);
            state = appReducer(state, {
                type: 'MOVE_TICKET_TO_SPRINT',
                payload: {
                    ticketId: ticket.id,
                    sprintId: createdSprint.id,
                },
            });
        }
    }

    // Step 3: Start the sprint (following the app's complete workflow)
    console.log('🔄 Step 3: Starting the sprint...');

    // Use the sprint we already found in step 2
    if (createdSprint) {
        // Action 1: Start the sprint (sets status to InProgress)
        state = appReducer(state, {
            type: 'START_SPRINT',
            payload: createdSprint.id,
        });

        const startDateIST = new Date('2025-08-08T00:00:00+05:30');
        const endDateIST = new Date('2025-08-22T00:00:00+05:30');
        const startDateUTC = startDateIST.toISOString();
        const endDateUTC = endDateIST.toISOString();

        const updatedSprint = {
            ...createdSprint,
            name: 'SCRUM Sprint Alpha',
            goal: '',
            startDate: startDateUTC,
            endDate: endDateUTC,
            status: SprintStatus.InProgress,
            updatedAt: new Date().toISOString(),
        };

        state = appReducer(state, {
            type: 'UPDATE_SPRINT',
            payload: updatedSprint,
        });

        /*// Action 2.5: Update all tickets that are assigned to this sprint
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
        }*/

        // Action 3: Update the board to include this sprint in activeSprints
        const targetBoard = currentBoard;
        const alreadyActive = (targetBoard.activeSprints || []).some((s: any) => s.id === updatedSprint.id);
        const updatedBoard = {
            ...targetBoard,
            activeSprints: alreadyActive
                ? targetBoard.activeSprints
                : [...(targetBoard.activeSprints || []), updatedSprint],
            updatedAt: new Date().toISOString(),
        };

        state = appReducer(state, {
            type: 'UPDATE_BOARD',
            payload: updatedBoard,
        });
        /*
        // Action 4: Add success toast
        const toastId = `toast-${Date.now()}`;
        state = appReducer(state, {
            type: 'ADD_TOAST',
            payload: {
                id: toastId,
                title: 'Sprint started',
                description: {
                    type: "span",
                    key: null,
                    props: {
                        children: "We’ve filtered the board to show your new sprint. Good luck, team!"
                    },
                    _owner: null,
                    _store: {}
                } as any,
                open: true,
                variant: 'default',
            },
        });

        // Action 5: Close the toast after a delay (simulating app behavior)
        // Add a delay to simulate toast timing before dismissing (client-side only)
        if (typeof window !== 'undefined') {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
        state = appReducer(state, {
            type: 'DISMISS_TOAST',
            payload: toastId,
        });*/
    }

    state = {
        jiraState: {
            ...state.jiraState,
            history: currentState.jiraState.history,
        },
        uiState: currentState.uiState
    };

    

    // Step 4: Ensure we're on boards view (default view)
    console.log('🔄 Step 4: Ensuring boards view is active...');
    // No action needed as boards view is the default view

    // Simulate toast delays (matching app behavior where toasts have delays)
    console.log('🔄 Simulating toast delays...');
    // Add a delay to simulate toast timing (client-side only)
    if (typeof window !== 'undefined') {
        await new Promise(resolve => setTimeout(resolve, 1000));
    }

    console.log('🔍 Starting state comparison...');

    // Compare the states using deepCompare with ID-only normalization
    // This preserves business values and timestamps (including sprint dates) while normalizing dynamic IDs
    const [matching, report] = deepCompareIdsOnly(state, currentState);

    if (!matching) {
        console.log('❌ States do not match. Difference report:');
        console.log(report);
    } else {
        console.log('✅ States match successfully! Sprint creation and ticket assignment workflow completed correctly.');
    }

    return {
        success: matching,
        differenceReport: matching ? undefined : report,
    };
}

export const description = 'Set up a Sprint named "SCRUM Sprint Alpha" with 2-week duration starting 08-08-2025 at 12:00 AM, add 5 Tickets (Login Screen design, Signup screen design, Forget password design, dashboard homescreen design, and Update profile screen design) to it, start the sprint, then return to boards view.';
