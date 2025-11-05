import { AppState } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompare } from '../compare';

/**
 * Verifier 54: verifies upload image (iconUrl) for a project
 */
export async function verifier_54(initialState: AppState, currentState: AppState): Promise<{ success: boolean; differenceReport?: string }> {
    // Use current active project if available; else fallback to first in current
    const currentProjectId = currentState.uiState?.currentProject?.id;
    const currProj = currentProjectId
        ? currentState.jiraState.projects.find(p => p.id === currentProjectId)
        : currentState.jiraState.projects[0];
    const initProj = currentProjectId
        ? initialState.jiraState.projects.find(p => p.id === currentProjectId)
        : initialState.jiraState.projects[0];

    if (!currProj || !initProj) {
        return { success: false, differenceReport: '❌ Verifier 54: Current project not found in initial or current state' };
    }

    // Require that iconUrl represents uploading 'team.png'.
    // Accept either:
    // - a path that ends with 'team.png' (e.g., '/team.png'), or
    // - a data URL of type image/png (since the UI may convert to base64)
    const icon = (currProj as any).iconUrl as string | undefined;
    if (!icon || icon.trim() === '') {
        return { success: false, differenceReport: '❌ Verifier 54: Project icon was not set' };
    }
    const isPathTeamPng = icon.startsWith('/') && /(?:^|\/)team\.png$/i.test(icon);
    const isDataPng = icon.startsWith('data:image/png');
    if (!isPathTeamPng && !isDataPng) {
        return { success: false, differenceReport: `❌ Verifier 54: Expected icon to be team.png (path ending with team.png or data:image/png), found "${icon.substring(0, 64)}..."` };
    }

    // Simulate expected state by applying the same iconUrl to the initial state via reducer
    let expected = { ...initialState };
    expected = appReducer(expected, {
        type: 'UPDATE_PROJECT',
        payload: { ...initProj, iconUrl: icon } as any,
    });

    // Compare only a minimal subset to avoid unrelated diffs
    const toSubset = (s: AppState) => ({
        jiraState: {
            projects: s.jiraState.projects.map(p => ({ id: p.id, iconUrl: (p as any).iconUrl ?? null })),
        },
        uiState: {
            currentProject: s.uiState.currentProject
                ? { id: s.uiState.currentProject.id, iconUrl: (s.uiState.currentProject as any).iconUrl ?? null }
                : null,
        },
    });

    const [matching, report] = deepCompare(toSubset(expected), toSubset(currentState));
    return { success: matching, differenceReport: report };
}

export const description = 'Upload project icon (image)';