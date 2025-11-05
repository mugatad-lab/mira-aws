import { AppState, Team } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompareComprehensive } from '../compare';

/**
 * Verifier 45: Delete team "Frontend 2"
 * 
 * Golden Path:
 * 1. Find the "Frontend 2" team
 * 2. Delete the team using DELETE_TEAM action
 * 3. Return to boards view
 */
export async function verifier_45(
    initialState: AppState,
    currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
    console.log('🔄 Starting Verifier 45: Delete Team "Frontend 2"');

    // Get required entities from initial state
    const currentUser = initialState.jiraState.users[0];
    if (!currentUser) {
        console.error('❌ No user found in initial state');
        return {
            success: false,
            differenceReport: 'No user found in initial state',
        };
    }

    // Find the "Frontend 2" team
    const frontend2Team = initialState.jiraState.teams.find(
        team => team.name === 'Frontend 2'
    );

    if (!frontend2Team) {
        console.error('❌ Team "Frontend 2" not found in initial state');
        return {
            success: false,
            differenceReport: 'Team "Frontend 2" not found in initial state',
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
        team: frontend2Team.name,
        teamId: frontend2Team.id,
        teamMembers: frontend2Team.members?.length || 0,
        teamProjects: frontend2Team.projects?.length || 0,
        teamTickets: frontend2Team.tickets?.length || 0,
        totalTeamsBefore: initialState.jiraState.teams.length,
    });

    // Simulate the sequence of actions using reducer actions
    let state = { ...initialState };

    // Step 1: Delete the "Frontend 2" team
    console.log('🔄 Step 1: Deleting team "Frontend 2"...');
    state = appReducer(state, {
        type: 'DELETE_TEAM',
        payload: frontend2Team.id,
    });

    // Step 2: Return to boards view (default view)
    console.log('🔄 Step 2: Returning to boards view...');
    // No action needed as boards view is the default view

    // Get final state for logging
    const teamsAfterDeletion = state.jiraState.teams;
    const teamStillExists = teamsAfterDeletion.some(t => t.id === frontend2Team.id);

    console.log('📊 Final state:', {
        totalTeamsAfter: teamsAfterDeletion.length,
        teamDeleted: !teamStillExists,
        deletedTeamId: frontend2Team.id,
        remainingTeamNames: teamsAfterDeletion.map(t => t.name),
        toastsCount: state.uiState.toasts.length,
    });

    console.log('🔍 Starting state comparison...');

    // Compare the resulting state with the current state
    const [matching, report] = deepCompareComprehensive(state, currentState);

    if (!matching) {
        console.log('❌ States do not match. Difference report:');
        console.log(report);
    } else {
        console.log('✅ States match successfully! Team deletion completed correctly.');
    }

    return {
        success: matching,
        differenceReport: matching ? undefined : report,
    };
}

export const description = 'Delete team "Frontend 2", then return to boards view.';
