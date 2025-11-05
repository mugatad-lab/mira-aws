import { AppState } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompare } from '../compare';

/**
 * Verifier 50: Verifies update of a project name via reducer
 */
export async function verifier_50(initialState: AppState, currentState: AppState): Promise<{ success: boolean; differenceReport?: string }> {
  // Use the current project from UI state to avoid index/order issues
  const currentProjectId = currentState.uiState?.currentProject?.id;
  const initProj = currentProjectId
    ? initialState.jiraState.projects.find(p => p.id === currentProjectId)
    : initialState.jiraState.projects[0];
  const currProj = currentProjectId
    ? currentState.jiraState.projects.find(p => p.id === currentProjectId)
    : currentState.jiraState.projects[0];

  if (!initProj || !currProj) {
    return { success: false, differenceReport: '❌ Verifier 50: Current project not found in initial or current state' };
  }

  // If current name equals initial, fail early
  if (!currProj.name || currProj.name === initProj.name) {
    return {
      success: false,
      differenceReport: `❌ Verifier 50: Project name not updated for "${initProj.id}". Found "${currProj.name}"`
    };
  }

  // Simulate rename via reducer and compare only the name
  let simulatedState = { ...initialState };
  const updatedProject = { ...initProj, name: currProj.name };
  simulatedState = appReducer(simulatedState, { type: 'UPDATE_PROJECT', payload: updatedProject });

  const simulatedName = simulatedState.jiraState.projects.find(p => p.id === initProj.id)?.name;
  const currentName = currProj.name;

  const successNameMatch = simulatedName === currentName;

  // Also use deepCompare on a minimal subset (id + name) to produce a diff
  const simulatedSubset = { id: initProj.id, name: simulatedName } as const;
  const currentSubset = { id: currProj.id, name: currentName } as const;
  const [matching, diffReport] = deepCompare(simulatedSubset, currentSubset);

  const success = successNameMatch && matching;
  return {
    success,
    differenceReport: success
      ? `✅ Project "${initProj.id}" name updated to "${currentName}"`
      : (diffReport || `❌ Verifier 50: Simulated name "${simulatedName}" does not match current name "${currentName}"`)
  };
}

export const description = 'Update project name';
