import { AppState, User, Ticket, StatusCategory, TicketPriority, TicketType, Project, Epic, SprintStatus, HistoryAction } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompareComprehensive } from '../compare';

export async function verifier_90(
    initialState: AppState,
    currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
    console.log('🚀 Starting verifier_90: Create project, epic, tickets, sprint workflow');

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

    // Get the first board
    const currentBoard = state.jiraState.boards[0];
    if (!currentBoard) {
        console.error('❌ Board not found');
        return {
            success: false,
            differenceReport: 'Board not found',
        };
    }

    // Step 1: Create project 'Turing Jira'
    console.log('🔄 Step 1: Creating project "Turing Jira"...');
    const newProject: Project = {
        id: `PRJ-${state.jiraState.projects.length + 1}`,
        name: 'Turing Jira',
        key: 'TJ',
        description: 'A jira clone project',
        lead: currentUser,
        members: [currentUser],
        boards: [],
        sprints: [],
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    state = appReducer(state, {
        type: 'CREATE_PROJECT',
        payload: {
            name: newProject.name,
            key: newProject.key,
            description: newProject.description,
            lead: newProject.lead,
            members: newProject.members,
        },
    });

    // Set the new project as current
    state = appReducer(state, {
        type: 'SET_CURRENT_PROJECT',
        payload: newProject,
    });

    // Find the created project
    const createdProject = state.jiraState.projects.find((p: any) => p.name === 'Turing Jira');
    if (!createdProject) {
        console.error('❌ Created project not found');
        return {
            success: false,
            differenceReport: 'Created project not found',
        };
    }

    // Step 2: Set epic panel visible before creating epic
    console.log('🔄 Step 2: Setting epic panel visible...');
    state = appReducer(state, {
        type: 'SET_EPIC_PANEL_VISIBLE',
        payload: true,
    });

    // Step 3: Create epic 'Main features' from backlog view
    console.log('🔄 Step 3: Creating epic "Main features"...');
    const newEpic: Epic = {
        id: `EPC-${(state.jiraState.epics?.length || 0) + 1}`,
        name: 'Main features',
        projectId: createdProject.id,
        tickets: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    state = appReducer(state, {
        type: 'CREATE_EPIC',
        payload: {
            name: newEpic.name,
            projectId: newEpic.projectId,
        },
    });

    // Find the created epic
    const createdEpic = state.jiraState.epics.find((e: any) => e.name === 'Main features');
    if (!createdEpic) {
        console.error('❌ Created epic not found');
        return {
            success: false,
            differenceReport: 'Created epic not found',
        };
    }

    // Step 4: Create two tickets in backlog
    console.log('🔄 Step 4: Creating tickets "Signin" and "Signout"...');

    const signinTicketId = `T-${Math.floor(Math.random() * 10000)}`;
    const signinTicket: Ticket = {
        id: signinTicketId,
        title: 'Signin',
        description: '',
        type: TicketType.Task,
        status: StatusCategory.Todo,
        priority: TicketPriority.Medium,
        assignee: currentUser,
        reporter: currentUser,
        labels: [],
        projectId: createdProject.id,
        boardId: currentBoard.id,
        sprintId: undefined,
        epicId: createdEpic.id,
        isArchived: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    const signoutTicketId = `T-${Math.floor(Math.random() * 10000)}`;
    const signoutTicket: Ticket = {
        id: signoutTicketId,
        title: 'Signout',
        description: '',
        type: TicketType.Task,
        status: StatusCategory.Todo,
        priority: TicketPriority.Medium,
        assignee: currentUser,
        reporter: currentUser,
        labels: [],
        projectId: createdProject.id,
        boardId: currentBoard.id,
        sprintId: undefined,
        epicId: createdEpic.id,
        isArchived: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    // Add both tickets
    state = appReducer(state, {
        type: 'ADD_TICKET',
        payload: signinTicket,
    });

    state = appReducer(state, {
        type: 'ADD_TICKET',
        payload: signoutTicket,
    });

    // Add history items for creating the tickets
    console.log('🔄 Adding ticket creation history items...');

    // History item for Signin ticket creation
    state = appReducer(state, {
        type: 'ADD_HISTORY_ITEM',
        payload: {
            action: "CREATE" as any,
            field: 'ticket',
            newValue: 'Signin',
            ticket: signinTicket,
            author: currentUser,
        },
    });

    // History item for Signout ticket creation
    state = appReducer(state, {
        type: 'ADD_HISTORY_ITEM',
        payload: {
            action: "CREATE" as any,
            field: 'ticket',
            newValue: 'Signout',
            ticket: signoutTicket,
            author: currentUser,
        },
    });

    // Change priorities without history items
    console.log('🔄 Changing ticket priorities...');

    // Change Signin ticket priority to High
    state = appReducer(state, {
        type: 'UPDATE_TICKET',
        payload: {
            ...signinTicket,
            priority: TicketPriority.High,
        },
    });

    // Get the updated Signin ticket from state
    const updatedSigninTicket = state.jiraState.tickets.find((t: any) => t.id === signinTicketId);
    if (!updatedSigninTicket) {
        console.error('❌ Updated Signin ticket not found');
        return {
            success: false,
            differenceReport: 'Updated Signin ticket not found',
        };
    }

    // Change Signout ticket priority to Low
    state = appReducer(state, {
        type: 'UPDATE_TICKET',
        payload: {
            ...signoutTicket,
            priority: TicketPriority.Low,
        },
    });

    // Get the updated Signout ticket from state
    const updatedSignoutTicket = state.jiraState.tickets.find((t: any) => t.id === signoutTicketId);
    if (!updatedSignoutTicket) {
        console.error('❌ Updated Signout ticket not found');
        return {
            success: false,
            differenceReport: 'Updated Signout ticket not found',
        };
    }

    // Add tickets to the epic after updating priorities
    console.log('🔄 Adding tickets to epic...');

    // Add Signin ticket to epic using UPDATE_TICKET (like the frontend does)
    state = appReducer(state, {
        type: 'UPDATE_TICKET',
        payload: {
            ...updatedSigninTicket,
            epic: createdEpic,
        },
    });

    // Add Signout ticket to epic using UPDATE_TICKET (like the frontend does)
    state = appReducer(state, {
        type: 'UPDATE_TICKET',
        payload: {
            ...updatedSignoutTicket,
            epic: createdEpic,
        },
    });

    // Step 5: Create a sprint
    console.log('🔄 Step 5: Creating sprint...');
    const newSprint = {
        name: 'SCRUM Sprint 5',
        goal: '',
        startDate: new Date().toISOString(),
        endDate: new Date().toISOString(),
        board: currentBoard,
    };

    state = appReducer(state, {
        type: 'CREATE_SPRINT',
        payload: newSprint,
    });

    // Find the created sprint
    const createdSprint = state.jiraState.sprints.find((s: any) => s.name === 'SCRUM Sprint 5');
    if (!createdSprint) {
        console.error('❌ Created sprint not found');
        return {
            success: false,
            differenceReport: 'Created sprint not found',
        };
    }

    // Step 6: Add both tickets to the sprint
    console.log('🔄 Step 6: Adding tickets to sprint...');
    state = appReducer(state, {
        type: 'MOVE_TICKET_TO_SPRINT',
        payload: {
            ticketId: signinTicketId,
            sprintId: createdSprint.id,
        },
    });

    state = appReducer(state, {
        type: 'MOVE_TICKET_TO_SPRINT',
        payload: {
            ticketId: signoutTicketId,
            sprintId: createdSprint.id,
        },
    });

    // Step 7: Start the sprint
    console.log('🔄 Step 7: Starting the sprint...');
    state = appReducer(state, {
        type: 'START_SPRINT',
        payload: createdSprint.id,
    });

    // Update the sprint with explicit status InProgress
    const updatedSprint = {
        ...createdSprint,
        status: SprintStatus.InProgress,
        updatedAt: new Date().toISOString(),
    };

    state = appReducer(state, {
        type: 'UPDATE_SPRINT',
        payload: updatedSprint,
    });

    // Update the board to include this sprint in activeSprints (exactly like the app does)
    // Do this AFTER updating the sprint status so activeSprints has the correct status
    console.log('🔄 Updating board activeSprints...');
    const alreadyActive = (currentBoard.activeSprints || []).some((s: any) => s.id === updatedSprint.id);
    const updatedBoard = {
        ...currentBoard,
        activeSprints: alreadyActive
            ? currentBoard.activeSprints
            : [...(currentBoard.activeSprints || []), updatedSprint], // Use updatedSprint with InProgress status
        updatedAt: new Date().toISOString(),
    };
    state = appReducer(state, {
        type: 'UPDATE_BOARD',
        payload: updatedBoard,
    });

    // Update all tickets in the sprint to have the new sprint reference
    const ticketsInSprint = state.jiraState.tickets.filter((ticket: any) =>
        ticket.sprint?.id === createdSprint.id
    );
    ticketsInSprint.forEach((ticket: any) => {
        const updatedTicket = {
            ...ticket,
            sprint: updatedSprint,
            updatedAt: new Date().toISOString(),
        };
        state = appReducer(state, {
            type: 'UPDATE_TICKET',
            payload: updatedTicket,
        });
    });



    // Step 8: Return to boards view (default view)
    console.log('🔄 Step 8: Returning to boards view...');
    // No action needed as boards view is the default view

    // Get final state for logging
    const finalProject = state.jiraState.projects.find((p: any) => p.id === newProject.id);
    const finalEpic = state.jiraState.epics.find((e: any) => e.id === newEpic.id);
    const finalSigninTicket = state.jiraState.tickets.find((t: any) => t.id === signinTicketId);
    const finalSignoutTicket = state.jiraState.tickets.find((t: any) => t.id === signoutTicketId);
    const finalSprint = state.jiraState.sprints.find((s: any) => s.id === createdSprint.id);

    console.log('📊 Final state:', {
        projectName: finalProject?.name,
        epicName: finalEpic?.name,
        signinTicketTitle: finalSigninTicket?.title,
        signinTicketPriority: finalSigninTicket?.priority,
        signoutTicketTitle: finalSignoutTicket?.title,
        signoutTicketPriority: finalSignoutTicket?.priority,
        sprintStatus: finalSprint?.status,
        epicPanelVisible: state.uiState.epicPanelVisible,
    });

    

    console.log('🔍 Starting state comparison...');

    // Compare the resulting state with the current state
    const [matching, report] = deepCompareComprehensive(state, currentState);

    if (!matching) {
        console.log('❌ States do not match. Difference report:');
        console.log(report);
    } else {
        console.log('✅ States match successfully! Project, epic, tickets, and sprint workflow completed correctly.');
    }

    return {
        success: matching,
        differenceReport: matching ? undefined : report,
    };
}

export const description = 'Create a project called \'Turing Jira\' with the description "A jira clone project", create an epic called \'Main features\' from the backlog view, create two tickets in backlog named "Signin" and "Signout" and assign them priorities \'High\' and \'Low\' respectively, add both of them to \'Main features\' epic, create a sprint and add the two tickets to the sprint, start the sprint and leave the epic panel open but all other backlog panels closed.';
