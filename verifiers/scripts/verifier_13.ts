import { AppState } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompareIdsOnly } from '../compare';

/**
 * Verifier 13: Create a new navigation tab using the Archived Work Items view and add it to the navigation bar
 * User flow:
 * 1. Open the project header with the "+" dropdown
 * 2. Select "Archived work items" from the dropdown
 * 3. Click "Add to navigation" button
 * 4. The "Archived work items" tab is added to the navigation bar
 * 5. Return to boards view
 */
export async function verifier_13(
    initialState: AppState,
    currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
    console.log('🔄 Starting Verifier 13: Add Archived Work Items Navigation Tab');

    // Get required entities from initial state
    const currentProject = initialState.uiState.currentProject;
    if (!currentProject) {
        console.error('❌ No current project found in initial state');
        return {
            success: false,
            differenceReport: 'No current project found in initial state',
        };
    }

    const projectId = currentProject.id;
    console.log('📋 Found required entities:', {
        project: currentProject.name,
        projectId: projectId,
    });

    // Simulate the sequence of actions using reducer actions
    let state = { ...initialState };

    // Step 1: Add the "Archived work items" navigation tab
    console.log('🔄 Step 1: Adding "Archived work items" navigation tab...');
    state = appReducer(state, {
        type: 'ADD_NAV_TAB',
        payload: { projectId, label: 'Archived work items' },
    });

    // Step 2: Simulate toast delays (matching app behavior where toasts have delays)
    console.log('🔄 Step 2: Simulating toast delays...');
    // Add a delay to simulate toast timing (client-side only)
    if (typeof window !== 'undefined') {
        await new Promise(resolve => setTimeout(resolve, 1000));
    }

    // Clear toasts from state before comparison since they're transient UI feedback
    const stateWithoutToasts = {
        ...state,
        uiState: {
            ...state.uiState,
            toasts: []
        }
    };

    console.log('🔍 Starting state comparison...');

    // Compare the states using deepCompare with ID-only normalization
    // This preserves business values and timestamps while normalizing dynamic IDs
    const [matching, report] = deepCompareIdsOnly(stateWithoutToasts, currentState);

    if (!matching) {
        console.log('❌ States do not match. Difference report:');
        console.log(report);
    } else {
        console.log('✅ States match successfully! Archived work items navigation tab added correctly.');
    }

    return {
        success: matching,
        differenceReport: matching ? undefined : report,
    };
}

export const description = 'Create a new navigation tab using the Archived Work Items view and add it to the navigation bar, then return to boards view.';
