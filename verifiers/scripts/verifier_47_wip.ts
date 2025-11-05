import { AppState, User } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompare } from '../compare';

/**
 * Verifier 47: Verifies creation of a project via reducer actions
 * Follows the pattern from verifier_1: simulate UI sequence using appReducer then deep-compare
 */
export async function verifier_47(initialState: AppState, currentState: AppState): Promise<{ success: boolean; differenceReport?: string }> {
  // Choose a lead from initial users
  const lead: User | undefined = initialState.jiraState.users[0];
  if (!lead) {
    return { success: false, differenceReport: '❌ Verifier 47: No users found in initial state to assign as project lead' };
  }

  let state = { ...initialState };

  // Open the create project modal (UI parity)
  state = appReducer(state, {
    type: 'SET_MODAL_OPEN',
    payload: { modal: 'createProject', isOpen: true },
  });

  // Create project with expected shape
  const projectName = 'Monitoring Dashboard';
  const projectKey = 'MD';
  state = appReducer(state, {
    type: 'CREATE_PROJECT',
    payload: {
      name: projectName,
      description: '',
      key: projectKey,
      lead,
      members: [lead],
    },
  });
  state = appReducer(state, {
    type: 'SET_CURRENT_PROJECT',
    payload: state.jiraState.projects[state.jiraState.projects.length - 1]
  });
  // Close the modal
  state = appReducer(state, {
    type: 'SET_MODAL_OPEN',
    payload: { modal: 'createProject', isOpen: false },
  });

  const [matching, report] = deepCompare(state, currentState);
  return { success: matching, differenceReport: report };
}

export const description = 'Create a new project';