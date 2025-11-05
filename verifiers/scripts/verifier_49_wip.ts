import { AppState } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompare } from '../compare';

/**
 * Verifier 49: Verifies removal of a member from a project via reducer
 */
export async function verifier_49(initialState: AppState, currentState: AppState): Promise<{ success: boolean; differenceReport?: string }> {
  // Only use the current project from UI state
  const currentProjectId = currentState.uiState?.currentProject?.id;
  if (!currentProjectId) {
    return { success: false, differenceReport: '❌ Verifier 49: current project is not set in UI state' };
  }

  const initProj = initialState.jiraState.projects.find(p => p.id === currentProjectId);
  const currProj = currentState.jiraState.projects.find(p => p.id === currentProjectId);
  if (!initProj || !currProj) {
    return { success: false, differenceReport: '❌ Verifier 49: current project not found in initial or current state' };
  }

  const initMembers = initProj.members || [];
  const currMembers = currProj.members || [];
  if (initMembers.length !== currMembers.length + 1) {
    return { success: false, differenceReport: '❌ Verifier 49: No member removal detected for current project' };
  }

  const currMemberIds = new Set(currMembers.map(m => m.id));
  const missing = initMembers.find(m => !currMemberIds.has(m.id));
  if (!missing) {
    return { success: false, differenceReport: '❌ Verifier 49: Unable to identify removed member in current project' };
  }

  let state = { ...initialState };
  state = appReducer(state, {
    type: 'REMOVE_MEMBER_FROM_PROJECT',
    payload: { projectId: initProj.id, memberId: String(missing.id) },
  });

  const [matching, report] = deepCompare(state, currentState);
  return { success: matching, differenceReport: report };
}

export const description = 'Remove member from project';