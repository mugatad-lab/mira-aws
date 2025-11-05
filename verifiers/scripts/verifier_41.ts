import { AppState, Ticket, Sprint } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompareComprehensive } from '../compare';

/**
 * Verifier 41: Move the task "API Revamp" from sprint "Sprint 1" to "SCRUM Sprint 2"
 * 
 * Golden Path:
 * 1. Find the "API Revamp" ticket in "Sprint 1"
 * 2. Move the ticket from "Sprint 1" to "SCRUM Sprint 2"
 * 3. Return to boards view
 */
export async function verifier_41(
    initialState: AppState,
    currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
    console.log('🔄 Starting Verifier 41: Move API Revamp from Sprint 1 to SCRUM Sprint 2');

    // Get required entities from initial state
    const currentUser = initialState.jiraState.users[0];
    if (!currentUser) {
        console.error('❌ No user found in initial state');
        return {
            success: false,
            differenceReport: 'No user found in initial state',
        };
    }

    // Find the "API Revamp" ticket
    const apiRevampTicket = initialState.jiraState.tickets.find(
        ticket => ticket.title === 'API Revamp'
    );

    if (!apiRevampTicket) {
        console.error('❌ Ticket "API Revamp" not found in initial state');
        return {
            success: false,
            differenceReport: 'Ticket "API Revamp" not found in initial state',
        };
    }

    // Find "Sprint 1" (the source sprint)
    const sprint1 = initialState.jiraState.sprints.find(
        sprint => sprint.name === 'Sprint 1'
    );

    if (!sprint1) {
        console.error('❌ Sprint "Sprint 1" not found in initial state');
        return {
            success: false,
            differenceReport: 'Sprint "Sprint 1" not found in initial state',
        };
    }

    // Find "SCRUM Sprint 2" (the target sprint)
    const scrumSprint2 = initialState.jiraState.sprints.find(
        sprint => sprint.name === 'SCRUM Sprint 2'
    );

    if (!scrumSprint2) {
        console.error('❌ Sprint "SCRUM Sprint 2" not found in initial state');
        return {
            success: false,
            differenceReport: 'Sprint "SCRUM Sprint 2" not found in initial state',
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
        apiRevampTicket: apiRevampTicket.title,
        sourceSprint: sprint1.name,
        targetSprint: scrumSprint2.name,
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

    // Step 1: Move "API Revamp" from "Sprint 1" to "SCRUM Sprint 2"
    console.log('🔄 Step 1: Moving API Revamp from Sprint 1 to SCRUM Sprint 2...');

    state = appReducer(state, {
        type: 'MOVE_TICKET_TO_SPRINT',
        payload: {
            ticketId: apiRevampTicket.id,
            sprintId: scrumSprint2.id,
        },
    });

    // Step 2: Ensure we're on boards view (default view)
    console.log('🔄 Step 2: Ensuring boards view is active...');
    // No action needed as boards view is the default view

    // Get final state for logging
    const finalApiRevampTicket = state.jiraState.tickets.find(t => t.id === apiRevampTicket.id);
    const finalSprint1 = state.jiraState.sprints.find(s => s.id === sprint1.id);
    const finalScrumSprint2 = state.jiraState.sprints.find(s => s.id === scrumSprint2.id);

    console.log('📊 Final state:', {
        apiRevampTicketSprint: finalApiRevampTicket?.sprintId,
        sprint1TicketCount: finalSprint1?.tickets?.length || 0,
        scrumSprint2TicketCount: finalScrumSprint2?.tickets?.length || 0,
    });

    

    console.log('🔍 Starting state comparison...');

    // Compare the resulting state with the current state
    const [matching, report] = deepCompareComprehensive(state, currentState);

    if (!matching) {
        console.log('❌ States do not match. Difference report:');
        console.log(report);
    } else {
        console.log('✅ States match successfully! Move API Revamp from Sprint 1 to SCRUM Sprint 2 workflow completed correctly.');
    }

    return {
        success: matching,
        differenceReport: matching ? undefined : report,
    };
}

export const description = 'Move the task "API Revamp" from sprint "Sprint 1" to "SCRUM Sprint 2", then return to boards view.';
