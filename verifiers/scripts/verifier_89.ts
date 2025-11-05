import { AppState, User, Ticket, StatusCategory, TicketPriority, TicketType, IssueLinkType, SprintStatus } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompareComprehensive } from '../compare';

/**
 * Verifier 89: Create project 'Ride Hailing App', add members, create ticket and sprint, start sprint, clone ticket, and assign work
 * 
 * Golden Path:
 * 1. Create a new project called 'Ride Hailing App' with description "Driver App"
 * 2. Add new member edward.ahu@gmail.com to the project
 * 3. Add existing member Mike Johnson to the project
 * 4. Create a new sprint
 * 5. Create a new ticket named "Design payment page" with sprint assigned
 * 6. Start the sprint
 * 7. Clone the created ticket with '(refactor)' appended to summary
 * 8. Assign both tickets to Mike Johnson
 * 9. Return to boards view
 */
export async function verifier_89(
    initialState: AppState,
    currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
    console.log('🔄 Starting Verifier 89: Create Project, Add Members, Create Ticket/Sprint, Start Sprint, Clone Ticket, and Assign Work');

    // Get required entities from initial state
    const currentUser = initialState.jiraState.users[0];
    if (!currentUser) {
        console.error('❌ No user found in initial state');
        return {
            success: false,
            differenceReport: 'No user found in initial state',
        };
    }

    // Find existing member Mike Johnson
    const mikeJohnson = initialState.jiraState.users.find(
        user => user.name === 'Mike Johnson'
    );
    if (!mikeJohnson) {
        console.error('❌ User "Mike Johnson" not found in initial state');
        return {
            success: false,
            differenceReport: 'User "Mike Johnson" not found in initial state',
        };
    }

    // Get required entities
    const currentBoard = initialState.uiState.currentBoard || initialState.jiraState.boards[0];
    if (!currentBoard) {
        console.error('❌ No board found in initial state');
        return {
            success: false,
            differenceReport: 'No board found in initial state',
        };
    }

    console.log('📋 Found required entities:', {
        currentUser: currentUser.name,
        mikeJohnson: mikeJohnson.name,
        board: currentBoard.name,
    });

    // Simulate the sequence of actions using reducer actions
    let state = { ...initialState };

    // Ensure proper access control setup by setting current project
    // This will trigger access control check with the fixed system
    const currentProject = initialState.uiState.currentProject || initialState.jiraState.projects[0];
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

    // Step 1: Create a new project called 'Ride Hailing App' with description "Driver App"
    console.log('🔄 Step 1: Creating new project "Ride Hailing App"...');

    // Generate project key from name
    const projectKey = 'RHA'; // Ride Hailing App -> RHA

    state = appReducer(state, {
        type: 'CREATE_PROJECT',
        payload: {
            name: 'Ride Hailing App',
            key: projectKey,
            description: 'Driver App',
            lead: currentUser,
            members: [currentUser], // Lead is automatically a member
        },
    });

    // Find the newly created project
    const newProject = state.jiraState.projects.find(
        project => project.name === 'Ride Hailing App'
    );
    if (!newProject) {
        console.error('❌ New project "Ride Hailing App" not found after creation');
        return {
            success: false,
            differenceReport: 'New project "Ride Hailing App" not found after creation',
        };
    }

    // Set the new project as current project
    const accessUser2 = initialState.jiraState.users[0];
    if (accessUser2) {
        state = appReducer(state, {
            type: 'SET_USER_ROLE_FOR_PROJECT',
            payload: { projectId: newProject.id, role: accessUser2.role },
        });
    }

    // Step 2: Add new member edward.ahu@gmail.com to the project
    console.log('🔄 Step 2: Adding new member edward.ahu@gmail.com...');

    // Generate unique user ID
    const existingUserIds = state.jiraState.users.map(u => String(u.id));
    const nextUserId = `USR-${Math.max(...existingUserIds.map(id => parseInt(id.replace('USR-', '')) || 0)) + 1}`;

    const edwardAhu: User = {
        id: nextUserId,
        name: 'edward.ahu',
        email: 'edward.ahu@gmail.com',
        avatar: '/placeholder-user.jpg',
        initials: 'E',
        role: 'member' as any,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    // Add Edward Ahu to the global users array first
    state = appReducer(state, {
        type: 'ADD_USER',
        payload: edwardAhu,
    });

    // Then add Edward Ahu to the "Ride Hailing App" project
    state = appReducer(state, {
        type: 'ADD_MEMBER_TO_PROJECT',
        payload: {
            projectId: newProject.id,
            member: edwardAhu,
        },
    });

    // Step 3: Add existing member Mike Johnson to the project
    console.log('🔄 Step 3: Adding existing member Mike Johnson...');

    state = appReducer(state, {
        type: 'ADD_MEMBER_TO_PROJECT',
        payload: {
            projectId: newProject.id,
            member: mikeJohnson,
        },
    });

    // Step 4: Create a new sprint first
    console.log('🔄 Step 4: Creating new sprint...');

    // Use the same timestamp for both start and end dates initially (like working verifiers do)
    const now = new Date().toISOString();

    state = appReducer(state, {
        type: 'CREATE_SPRINT',
        payload: {
            name: 'SCRUM Sprint 5',
            goal: '',
            startDate: now,
            endDate: now,
            board: currentBoard,
        },
    });

    // Find the created sprint
    const createdSprint = state.jiraState.sprints.find(
        sprint => sprint.name === 'SCRUM Sprint 5'
    );
    if (!createdSprint) {
        console.error('❌ Created sprint not found');
        return {
            success: false,
            differenceReport: 'Created sprint not found after creation',
        };
    }

    // Step 5: Create a new ticket named "Design payment page" with sprint assigned
    console.log('🔄 Step 5: Creating new ticket "Design payment page"...');

    // Get the current project state to ensure it has the updated member count
    if (!currentProject) {
        console.error('❌ Current project not found for ticket creation');
        return {
            success: false,
            differenceReport: 'Current project not found for ticket creation',
        };
    }

    const newTicketId = `T-${Math.floor(Math.random() * 10000)}`;
    const newTicket: Ticket = {
        id: newTicketId,
        title: 'Design payment page',
        description: '',
        type: TicketType.Task,
        status: StatusCategory.Todo,
        priority: TicketPriority.Medium,
        assignee: currentUser, // Assign to current user from the start
        reporter: currentUser,
        labels: [],
        projectId: currentProject.id, // Use current project state with updated members
        boardId: currentBoard.id,
        sprintId: createdSprint.id,
        isArchived: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    state = appReducer(state, {
        type: 'ADD_TICKET',
        payload: newTicket,
    });

    // Add history item for original ticket creation (exactly like the app does)
    console.log('🔄 Adding history item for original ticket creation...');
    // Get the current ticket state from the updated state
    const currentTicket = state.jiraState.tickets.find(t => t.id === newTicketId);
    if (!currentTicket) {
        console.error('❌ Current ticket not found for history item');
        return {
            success: false,
            differenceReport: 'Current ticket not found for history item',
        };
    }

    state = appReducer(state, {
        type: 'ADD_HISTORY_ITEM',
        payload: {
            action: 'CREATE' as any,
            field: 'ticket',
            oldValue: undefined,
            newValue: 'Design payment page',
            ticket: currentTicket,
            author: currentUser,
        },
    });

    // Step 6: Start the sprint
    console.log('🔄 Step 6: Starting the sprint...');

    state = appReducer(state, {
        type: 'START_SPRINT',
        payload: createdSprint.id,
    });

    // Update the sprint with explicit status InProgress (like the app does)
    const updatedSprint = {
        ...createdSprint,
        status: SprintStatus.InProgress,
        updatedAt: new Date().toISOString(),
    };

    state = appReducer(state, {
        type: 'UPDATE_SPRINT',
        payload: updatedSprint,
    });

    // Update the ticket to have the new sprint reference with "InProgress" status
    // This is necessary because the ticket was created with the old sprint object
    const currentTicketAfterSprintStart = state.jiraState.tickets.find(t => t.id === newTicketId);
    if (currentTicketAfterSprintStart) {
        const updatedTicket = {
            ...currentTicketAfterSprintStart,
            sprint: updatedSprint, // This now has status "InProgress"
            updatedAt: new Date().toISOString(),
        };
        state = appReducer(state, {
            type: 'UPDATE_TICKET',
            payload: updatedTicket,
        });
    }

    // Update the board to include this sprint in activeSprints (exactly like the app does)
    console.log('🔄 Updating board activeSprints...');
    // Get the sprint again from state after START_SPRINT was called
    // We need to get the fresh sprint object from state, not the old reference
    const sprintAfterStart = state.jiraState.sprints.find(s => s.id === createdSprint.id);
    if (sprintAfterStart && currentBoard) {
        const alreadyActive = (currentBoard.activeSprints || []).some((s: any) => s.id === sprintAfterStart.id);
        const updatedBoard = {
            ...currentBoard,
            activeSprints: alreadyActive
                ? currentBoard.activeSprints
                : [...(currentBoard.activeSprints || []), sprintAfterStart],
            updatedAt: new Date().toISOString(),
        } as any;

        state = appReducer(state, {
            type: 'UPDATE_BOARD',
            payload: updatedBoard,
        });
    }

    // Step 7: Clone the created ticket with '(refactor)' appended to summary
    console.log('🔄 Step 7: Cloning the ticket with "(refactor)" suffix...');

    const clonedTicketId = `T-${Math.floor(Math.random() * 10000)}`;
    const clonedTicket: Ticket = {
        id: clonedTicketId,
        title: 'Design payment page (refactor)',
        description: newTicket.description || '',
        type: newTicket.type,
        status: StatusCategory.Todo, // Always start in backlog/todo
        priority: newTicket.priority,
        assignee: undefined, // Will be assigned in next step
        reporter: currentUser,
        labels: newTicket.labels || [],
        projectId: newTicket.projectId,
        boardId: newTicket.boardId,
        sprintId: undefined, // Clone to backlog, not in a sprint
        isArchived: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    // Add the cloned ticket to the state
    state = appReducer(state, {
        type: 'ADD_TICKET',
        payload: clonedTicket,
    });

    // Add history item for cloned ticket creation (exactly like the app does)
    console.log('🔄 Adding history item for cloned ticket creation...');
    // Get the current cloned ticket state from the updated state AFTER cloning and linking
    const currentClonedTicket = state.jiraState.tickets.find(t => t.id === clonedTicketId);
    if (!currentClonedTicket) {
        console.error('❌ Current cloned ticket not found for history item');
        return {
            success: false,
            differenceReport: 'Current cloned ticket not found for history item',
        };
    }


    // Create linked work item relationships
    console.log('🔄 Creating linked work items for cloned ticket...');

    // Clone links to original
    const cloneToOriginalLink = {
        id: `link-${Math.floor(Math.random() * 10000)}`,
        sourceTicketId: clonedTicketId,
        targetTicketId: newTicketId,
        type: IssueLinkType.Clones,
        comment: 'Cloned from',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    // Original is cloned by clone
    const originalToCloneLink = {
        id: `link-${Math.floor(Math.random() * 10000)}`,
        sourceTicketId: newTicketId,
        targetTicketId: clonedTicketId,
        type: IssueLinkType.IsClonedBy,
        comment: 'Is cloned by',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    // Update both tickets with linked work items
    const updatedClonedTicket = {
        ...clonedTicket,
        linkedWorkItems: [cloneToOriginalLink]
    };


    // Get the current original ticket state after all sprint operations
    const currentOriginalTicketForUpdate = state.jiraState.tickets.find(t => t.id === newTicketId);
    if (!currentOriginalTicketForUpdate) {
        console.error('❌ Current original ticket not found for update');
        return {
            success: false,
            differenceReport: 'Current original ticket not found for update',
        };
    }

    const updatedOriginalTicket = {
        ...currentOriginalTicketForUpdate, // Use current state which has correct sprint status
        linkedWorkItems: [originalToCloneLink]
    };

    // Update the cloned ticket with links
    state = appReducer(state, {
        type: 'UPDATE_TICKET',
        payload: updatedClonedTicket,
    });

    // Update the original ticket with links
    state = appReducer(state, {
        type: 'UPDATE_TICKET',
        payload: updatedOriginalTicket,
    });

    const currentOriginalTicket = state.jiraState.tickets.find(t => t.id === newTicketId);
    if (!currentOriginalTicket) {
        console.error('❌ Current original ticket not found for history item');
        return {
            success: false,
            differenceReport: 'Current original ticket not found for history item',
        };
    }

    // Step 8: Assign both tickets to Mike Johnson
    console.log('🔄 Step 8: Assigning both tickets to Mike Johnson...');

    // Assign the original ticket to Mike Johnson
    state = appReducer(state, {
        type: 'ASSIGN_TICKET',
        payload: {
            ticketId: newTicketId,
            assignee: mikeJohnson,
        },
    });

    // Assign the cloned ticket to Mike Johnson using the exact user object from the app
    const clonedTicketMikeJohnson: User = {
        id: 'mike-johnson',
        name: 'Mike Johnson',
        email: 'mike.johnson@example.com',
        avatar: 'https://upload.wikimedia.org/wikipedia/commons/7/7c/Profile_avatar_placeholder_large.png?20150327203541',
        initials: 'MJ',
        role: 'member' as any,
        isActive: true,
        createdAt: '2025-08-29T12:45:56.535Z',
        updatedAt: '2025-08-29T12:45:56.535Z',
    };

    state = appReducer(state, {
        type: 'ASSIGN_TICKET',
        payload: {
            ticketId: clonedTicketId,
            assignee: clonedTicketMikeJohnson,
        },
    });

    // Get the current ticket state from the state after all sprint operations
    // This ensures the ticket has the correct sprint status "in-progress"


    const ticketForHistory = {
        ...currentOriginalTicket, // Use current state which has correct sprint status
        attachments: [], // Empty attachments array
    };

    state = appReducer(state, {
        type: 'ADD_HISTORY_ITEM',
        payload: {
            action: 'assign' as any,
            field: 'assignee',
            oldValue: 'John Doe',
            newValue: 'Mike Johnson',
            ticket: ticketForHistory, // Use ticket state BEFORE the change
            author: currentUser,
        },
    });

    // Set edit ticket modal open after the last history item
    console.log('🔄 Setting edit ticket modal open...');
    state = appReducer(state, {
        type: 'SET_MODAL_OPEN',
        payload: { modal: 'editTicket', isOpen: true },
    });

    // Set the selected ticket to the cloned ticket
    console.log('🔄 Setting selected ticket to cloned ticket...');
    const clonedTicketForSelection = state.jiraState.tickets.find(t => t.id === clonedTicketId);
    if (clonedTicketForSelection) {
        state = appReducer(state, {
            type: 'SET_SELECTED_TICKET',
            payload: clonedTicketForSelection,
        });
    }

    



    // Step 9: Return to boards view (default view)
    console.log('🔄 Step 9: Returning to boards view...');
    // No action needed as boards view is the default view

    // Get final state for logging
    const finalProject = state.jiraState.projects.find(p => p.id === newProject.id);
    const finalOriginalTicket = state.jiraState.tickets.find(t => t.id === newTicketId);
    const finalClonedTicket = state.jiraState.tickets.find(t => t.id === clonedTicketId);
    const finalSprint = state.jiraState.sprints.find(s => s.id === createdSprint.id);

    console.log('📊 Final state:', {
        projectName: finalProject?.name,
        projectMembers: finalProject?.members.map(m => m.name),
        originalTicketTitle: finalOriginalTicket?.title,
        originalTicketAssignee: finalOriginalTicket?.assignee?.name,
        originalTicketSprint: finalOriginalTicket?.sprintId,
        clonedTicketTitle: finalClonedTicket?.title,
        clonedTicketAssignee: finalClonedTicket?.assignee?.name,
        sprintStatus: finalSprint?.status,
        projectMembersCount: finalProject?.members.length,
        toastsCount: state.uiState.toasts.length,
    });

    console.log('🔍 Starting state comparison...');

    // Compare the resulting state with the current state
    const [matching, report] = deepCompareComprehensive(state, currentState);

    if (!matching) {
        console.log('❌ States do not match. Difference report:');
        console.log(report);
    } else {
        console.log('✅ States match successfully! Project creation, member addition, ticket/sprint creation, sprint start, ticket cloning, and assignment workflow completed correctly.');
    }

    return {
        success: matching,
        differenceReport: matching ? undefined : report,
    };
}

export const description = 'Create a project called \'Ride Hailing App\' with description "Driver App", add new member edward.ahu@gmail.com and existing Mike Johnson to that project, create a new ticket "Design payment page" and a new sprint at backlog, move the ticket to the sprint and start it, clone the ticket with \'(refactor)\' appended to summary, and assign both tickets to Mike Johnson.';
