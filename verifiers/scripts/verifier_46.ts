import { AppState, Team } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompareComprehensive } from '../compare';

/**
 * Verifier 46: Update the team name from "Backend Team" to "Backend"
 * 
 * Golden Path:
 * 1. Find the "Backend Team"
 * 2. Update the team name to "Backend" using UPDATE_TEAM action
 * 3. Return to boards view
 */
export async function verifier_46(
    initialState: AppState,
    currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
    console.log('🔄 Starting Verifier 46: Update Team Name from "Backend Team" to "Backend"');

    // Get required entities from initial state
    const currentUser = initialState.jiraState.users[0];
    if (!currentUser) {
        console.error('❌ No user found in initial state');
        return {
            success: false,
            differenceReport: 'No user found in initial state',
        };
    }

    // Find the "Backend Team"
    const backendTeam = initialState.jiraState.teams.find(
        team => team.name === 'Backend Team'
    );

    if (!backendTeam) {
        console.error('❌ Team "Backend Team" not found in initial state');
        return {
            success: false,
            differenceReport: 'Team "Backend Team" not found in initial state',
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
        team: backendTeam.name,
        teamId: backendTeam.id,
        teamMembers: backendTeam.members?.length || 0,
        teamProjects: backendTeam.projects?.length || 0,
        teamTickets: backendTeam.tickets?.length || 0,
        currentTeamName: backendTeam.name,
        newTeamName: 'Backend',
    });

    // Simulate the sequence of actions using reducer actions
    let state = { ...initialState };

    // Step 1: Update the team name from "Backend Team" to "Backend"
    console.log('🔄 Step 1: Updating team name from "Backend Team" to "Backend"...');
    state = appReducer(state, {
        type: 'UPDATE_TEAM',
        payload: {
            ...backendTeam,
            name: 'Backend',
            updatedAt: new Date().toISOString(),
        },
    });

    // Step 2: Return to boards view (default view)
    console.log('🔄 Step 2: Returning to boards view...');
    // No action needed as boards view is the default view

    // Get final state for logging
    const updatedTeam = state.jiraState.teams.find(t => t.id === backendTeam.id);
    const teamNameUpdated = updatedTeam?.name === 'Backend';

    console.log('📊 Final state:', {
        teamNameAfterUpdate: updatedTeam?.name,
        teamNameUpdated: teamNameUpdated,
        teamId: updatedTeam?.id,
        teamUpdatedAt: updatedTeam?.updatedAt,
        toastsCount: state.uiState.toasts.length,
    });

    console.log('🔍 Starting state comparison...');

    // Compare the resulting state with the current state
    const [matching, report] = deepCompareComprehensive(state, currentState);

    if (!matching) {
        console.log('❌ States do not match. Difference report:');
        console.log(report);
    } else {
        console.log('✅ States match successfully! Team name update completed correctly.');
    }

    return {
        success: matching,
        differenceReport: matching ? undefined : report,
    };
}

export const description = 'Update the team name from "Backend Team" to "Backend", then return to boards view.';
