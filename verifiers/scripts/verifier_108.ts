import { AppState, User, Project, UserRole, SprintStatus, HistoryAction } from '../../hooks/types';
import { appReducer } from '../../hooks/use-app-state';
import { deepCompareComprehensive } from '../compare';

/**
 * Verifier 108: Remove "Jane Smith" from project "Management Tool". Add new member "edward.ahu@gmail.com" with role "Member" to the project "Management Tool". Update project name from "Management Tool" to "Jira V2". Create a Sprint and add tasks from backlog to Sprint.
 * 
 * User flow:
 * 1. Remove "Jane Smith" from project "Management Tool"
 * 2. Add new member "edward.ahu@gmail.com" with role "Member" to project "Management Tool"
 * 3. Update project name from "Management Tool" to "Jira V2"
 * 4. Create a new Sprint
 * 5. Add tasks from backlog to the Sprint
 * 6. Return to boards view
 */
export async function verifier_108(
    initialState: AppState,
    currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
    console.log('🔄 Starting Verifier 108: Project Management and Sprint Workflow');

    // Get required entities from initial state
    const currentUser = initialState.jiraState.users[0];
    if (!currentUser) {
        console.error('❌ No user found in initial state');
        return {
            success: false,
            differenceReport: 'No user found in initial state',
        };
    }

    // Find the "Management Tool" project
    const managementToolProject = initialState.jiraState.projects.find(
        project => project.name === 'Management Tool'
    );
    if (!managementToolProject) {
        console.error('❌ Project "Management Tool" not found in initial state');
        return {
            success: false,
            differenceReport: 'Project "Management Tool" not found in initial state',
        };
    }

    // Find "Jane Smith" for removal
    const janeSmith = initialState.jiraState.users.find(user => user.name === 'Jane Smith');
    if (!janeSmith) {
        console.error('❌ User "Jane Smith" not found in initial state');
        return {
            success: false,
            differenceReport: 'User "Jane Smith" not found in initial state',
        };
    }

    // Find "edward.ahu@gmail.com" for addition (or create if not exists)
    let edwardAhu = initialState.jiraState.users.find(user => user.email === 'edward.ahu@gmail.com');
    if (!edwardAhu) {
        // Create edward.ahu if he doesn't exist
        edwardAhu = {
            id: 'USR-11',
            name: 'edward.ahu',
            email: 'edward.ahu@gmail.com',
            avatar: '/placeholder-user.jpg',
            initials: 'E',
            role: UserRole.Member,
            isActive: true,
            createdAt: '2025-09-05T13:50:14.338Z',
            updatedAt: '2025-09-05T13:50:14.338Z',
        };
    }

    // Get current board
    const currentBoard = initialState.uiState.currentBoard;
    if (!currentBoard) {
        console.error('❌ No current board found in initial state');
        return {
            success: false,
            differenceReport: 'No current board found in initial state',
        };
    }

    console.log('📋 Found required entities:', {
        project: managementToolProject.name,
        janeSmith: janeSmith.name,
        edwardAhu: edwardAhu.name,
        board: currentBoard.name,
    });

    // Simulate the sequence of actions using reducer actions
    let state = { ...initialState };

    // Ensure proper access control setup by setting current project
    // This will trigger access control check with the fixed system
    const currentProject = initialState.uiState.currentProject || managementToolProject || initialState.jiraState.projects[0];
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

    // Step 1: Remove "Jane Smith" from project "Management Tool"
    console.log('🔄 Step 1: Removing Jane Smith from Management Tool project...');
    state = appReducer(state, {
        type: 'REMOVE_MEMBER_FROM_PROJECT',
        payload: {
            projectId: managementToolProject.id,
            memberId: janeSmith.id,
        },
    });

    // Step 2: Add new member "edward.ahu@gmail.com" with role "Member" to project "Management Tool"
    console.log('🔄 Step 2: Adding edward.ahu as member to Management Tool project...');

    // If edward.ahu doesn't exist in users, add him first
    if (!initialState.jiraState.users.find(user => user.email === 'edward.ahu@gmail.com')) {
        state = appReducer(state, {
            type: 'ADD_USER',
            payload: edwardAhu,
        });
    }

    state = appReducer(state, {
        type: 'ADD_MEMBER_TO_PROJECT',
        payload: {
            projectId: managementToolProject.id,
            member: edwardAhu,
        },
    });

    // Step 3: Update project name from "Management Tool" to "Jira V2"
    console.log('🔄 Step 3: Updating project name to "Jira V2"...');

    // Get the updated project after member changes
    const updatedProject = state.jiraState.projects.find(p => p.id === managementToolProject.id);
    if (!updatedProject) {
        console.error('❌ Updated project not found');
        return {
            success: false,
            differenceReport: 'Updated project not found after member changes',
        };
    }

    const renamedProject = {
        ...updatedProject,
        name: 'Jira V2',
        updatedAt: new Date().toISOString(),
    };

    state = appReducer(state, {
        type: 'UPDATE_PROJECT',
        payload: renamedProject,
    });

    // Step 4: Create a new Sprint
    console.log('🔄 Step 4: Creating new sprint...');

    // Calculate sprint dates (2 weeks duration from today)
    const startDate = new Date();
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + 14); // 2 weeks

    // Generate sprint name based on existing sprints in the current project
    const existingSprints = (state.jiraState.sprints || []).filter(sprint =>
        sprint.board?.id === currentBoard.id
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
    const createdSprint = state.jiraState.sprints.find(sprint => sprint.name === sprintName);
    if (!createdSprint) {
        console.error('❌ Created sprint not found');
        return {
            success: false,
            differenceReport: 'Created sprint not found after creation',
        };
    }

    // Step 5: Add tasks from backlog to the Sprint
    console.log('🔄 Step 5: Adding tasks from backlog to sprint...');

    // Find tickets that are in backlog (not assigned to any sprint)
    const backlogTickets = state.jiraState.tickets.filter(ticket =>
        !ticket.sprint &&
        ticket.project.id === managementToolProject.id &&
        ticket.status === 'todo' // Only todo status tickets
    );

    console.log(`📋 Found ${backlogTickets.length} backlog tickets to add to sprint`);

    // Add up to 5 tickets to the sprint (to avoid overwhelming the sprint)
    const ticketsToAdd = backlogTickets.slice(0, 5);

    for (const ticket of ticketsToAdd) {
        console.log(`🔄 Adding ticket to sprint: ${ticket.title}`);
        state = appReducer(state, {
            type: 'MOVE_TICKET_TO_SPRINT',
            payload: {
                ticketId: ticket.id,
                sprintId: createdSprint.id,
            },
        });
    }

    // Step 6: Simulate toast delays (matching app behavior where toasts have delays)
    console.log('🔄 Step 6: Simulating toast delays...');
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Handle access control if present in current state
    

    // Step 7: Ensure we're on boards view (default view)
    console.log('🔄 Step 7: Ensuring boards view is active...');
    // No action needed as boards view is the default view

    console.log('🔍 Starting state comparison...');

    // Compare the states using deepCompare with comprehensive normalization
    const [matching, report] = deepCompareComprehensive(state, currentState);

    if (!matching) {
        console.log('❌ States do not match. Difference report:');
        console.log(report);
    } else {
        console.log('✅ States match successfully! Project management and sprint workflow completed correctly.');
    }

    return {
        success: matching,
        differenceReport: matching ? undefined : report,
    };
}

export const description = 'Remove "Jane Smith" from project "Management Tool", add new member "edward.ahu@gmail.com" with role "Member" to the project "Management Tool", update project name from "Management Tool" to "Jira V2", create a Sprint and add tasks from backlog to Sprint, then return to boards view.';
