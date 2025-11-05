import { AppState } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompare } from '../compare';

/**
 * Verifier 38: Verifies creation of a new sprint (backlog) via reducer
 */
export async function verifier_38(initialState: AppState, currentState: AppState): Promise<{ success: boolean; differenceReport?: string }> {
  const board = initialState.jiraState.boards[0];
  if (!board) {
    return { success: false, differenceReport: '❌ Verifier 38: No boards found in initial state' };
  }

  // Simulate sprint creation via reducer (using initial state)
  let simulated = { ...initialState };
  simulated = appReducer(simulated, { type: 'SET_MODAL_OPEN', payload: { modal: 'createSprint', isOpen: true } });
  const now = new Date().toISOString();
  simulated = appReducer(simulated, {
    type: 'CREATE_SPRINT',
    payload: { name: 'SCRUM Sprint 2', goal: '', startDate: now, endDate: now, board },
  });
  simulated = appReducer(simulated, { type: 'SET_MODAL_OPEN', payload: { modal: 'createSprint', isOpen: false } });

  // Identify the created sprint in both simulated and current states by ID diff vs initial
  const initialIds = new Set(initialState.jiraState.sprints.map(s => s.id));
  const simNew = simulated.jiraState.sprints.filter(s => !initialIds.has(s.id));
  const curNew = currentState.jiraState.sprints.filter(s => !initialIds.has(s.id));

  if (curNetSize(curNew) !== 1) {
    return { success: false, differenceReport: `❌ Verifier 38: Expected exactly 1 new sprint in current state, found ${curNetSize(curNew)}` };
  }
  if (simNew.length !== 1) {
    return { success: false, differenceReport: `❌ Verifier 38: Simulation did not produce exactly 1 new sprint (found ${simNew.length})` };
  }

  const createdSim = simNew[0];
  const createdCur = curNew[0];

  // Build minimal subsets for deepCompare ignoring volatile timestamps/ids
  const simSubset = { name: createdSim.name, boardId: createdSim.boardId };
  const curSubset = { name: createdCur.name, boardId: createdCur.boardId };
  const [matching, report] = deepCompare(simSubset, curSubset);

  const success = matching;
  return { success, differenceReport: success ? '✅ Sprint created' : report };
}

function curNetSize(arr: any[]) { return Array.isArray(arr) ? arr.length : 0; }

export const description = 'Create new sprint in backlog';


