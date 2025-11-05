import { User, Team, UserRole, AppState } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompareIdsOnly } from '../compare';

/**
 * Verifier 44: Add team member "Roy Gill" to "Frontend" team
 * User flow:
 * 1. Navigate to Teams section from sidebar
 * 2. Select "Frontend" team
 * 3. Click "Add people" button
 * 4. Add "Roy Gill" as new team member
 * 5. Return to boards view (default view)
 */
export async function verifier_44(
    initialState: AppState,
    currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
    console.log('🔄 Starting Verifier 44: Add Team Member Workflow');

    // Step 1: Load the same initial data that the app uses
    console.log('🔄 Step 1: Loading initial data...');

    // Find the "Frontend" team in the initial state
    const frontendTeam = initialState.jiraState.teams.find(
        (team: Team) => team.name === 'Frontend'
    );

    if (!frontendTeam) {
        console.error('❌ Team "Frontend" not found in initial state');
        return {
            success: false,
            differenceReport: 'Team "Frontend" not found in initial state',
        };
    }

    // Get required entities from initial state (same as app)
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
        team: frontendTeam.name,
        project: currentProject.name,
        board: currentBoard.name,
        user: firstUser.name,
    });

    // Simulate the sequence of actions using the same app reducers
    let state = { ...initialState };

    // Step 2: Navigate to Teams section (simulate opening teams modal/page)
    console.log('🔄 Step 2: Navigating to Teams section...');
    // The app would navigate to teams page, but we simulate with modal state
    state = appReducer(state, {
        type: 'SET_MODAL_OPEN',
        payload: { modal: 'addPeople', isOpen: true },
    });

    // Step 3: Find existing user "Roy Gill" (same as app does)
    console.log('🔄 Step 3: Finding existing user "Roy Gill"...');

    // Find existing user Roy Gill
    const royGill = state.jiraState.users.find(user => user.name === 'Roy Gill');
    if (!royGill) {
        console.error('❌ User "Roy Gill" not found in initial state');
        return {
            success: false,
            differenceReport: 'User "Roy Gill" not found in initial state',
        };
    }

    // Step 4: Add "Roy Gill" to the "Frontend" team (same as app does)
    console.log('🔄 Step 4: Adding "Roy Gill" to Frontend team...');

    // Use the same ADD_MEMBER_TO_TEAM action that the app uses
    // Include isNewUser: false like the original feature does for existing users
    state = appReducer(state, {
        type: 'ADD_MEMBER_TO_TEAM',
        payload: {
            teamId: frontendTeam.id,
            member: { ...royGill, isNewUser: false } as any,
        },
    });

    // Step 5: Close the add people modal (same as app does)
    console.log('🔄 Step 5: Closing add people modal...');
    state = appReducer(state, {
        type: 'SET_MODAL_OPEN',
        payload: { modal: 'addPeople', isOpen: false },
    });

    // Step 6: Ensure we're on boards view (default view - same as app)
    console.log('🔄 Step 6: Ensuring boards view is active...');
    // No action needed as boards view is the default view (same as other verifiers)

    // Simulate toast delays (matching app behavior where toasts have delays)
    console.log('🔄 Simulating toast delays...');
    // Add a delay to simulate toast timing (client-side only)
    if (typeof window !== 'undefined') {
        await new Promise(resolve => setTimeout(resolve, 1000));
    }

    console.log('🔍 Starting state comparison...');

    // Compare the states using deepCompare with ID-only normalization
    // This preserves business values and timestamps while normalizing dynamic IDs
    const [matching, report] = deepCompareIdsOnly(state, currentState);

    if (!matching) {
        console.log('❌ States do not match. Difference report:');
        console.log(report);
    } else {
        console.log('✅ States match successfully! Team member addition workflow completed correctly.');
    }

    return {
        success: matching,
        differenceReport: matching ? undefined : report,
    };
}

export const description = 'Add a new team member "Roy Gill" to the team "Frontend" through the Teams section, then return to boards view.';
