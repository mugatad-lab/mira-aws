import { AppState } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompare } from '../compare';

/**
 * Verifier 51: Verifies deletion of a project via reducer
 */
export async function verifier_51(initialState: AppState, currentState: AppState): Promise<{ success: boolean; differenceReport?: string }> {
  // Determine which project was deleted by comparing IDs
  const initialIds = initialState.jiraState.projects.map(p => p.id);
  const currentIds = new Set(currentState.jiraState.projects.map(p => p.id));
  const missingIds = initialIds.filter(id => !currentIds.has(id));

  if (missingIds.length !== 1) {
    return { success: false, differenceReport: `❌ Verifier 51: Unable to determine deleted project (missing count: ${missingIds.length})` };
  }

  const deletedProjectId = missingIds[0];
  const deletedIndex = initialState.jiraState.projects.findIndex(p => p.id === deletedProjectId);

  // Simulate deletion via reducer
  let simulated = { ...initialState };
  simulated = appReducer(simulated, { type: 'DELETE_PROJECT', payload: deletedProjectId });

  // Select the next project in the list as active (same index if possible, else previous)
  const remaining = simulated.jiraState.projects;
  let nextProject = null as any;
  if (remaining.length > 0) {
    const nextIndex = Math.min(deletedIndex, remaining.length - 1);
    nextProject = remaining[nextIndex];
  }

  simulated = {
    ...simulated,
    uiState: {
      ...simulated.uiState,
      currentProject: nextProject || null,
    },
  };

  // Compare only relevant subset: project IDs/names and currentProject basics
  const toSubset = (s: AppState) => ({
    jiraState: {
      projects: s.jiraState.projects.map(p => ({ id: p.id, name: p.name }))
    },
    uiState: {
      currentProject: s.uiState.currentProject
        ? { id: s.uiState.currentProject.id, name: s.uiState.currentProject.name, description: s.uiState.currentProject.description }
        : null,
    },
  });

  const [matching, report] = deepCompare(toSubset(simulated), toSubset(currentState));
  return { success: matching, differenceReport: report };
}

export const description = 'Delete project';