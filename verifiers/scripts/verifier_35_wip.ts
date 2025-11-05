import { AppState } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompare } from '../compare';

/**
 * Verifier 35: Create a new column "Ready For QA"
 * User flow:
 * 1. Click on board
 * 2. After the last column, click on "+" button 
 * 3. Enter the column name "Ready For QA" and click on tick button
 */
export async function verifier_35(initialState: AppState, currentState: AppState): Promise<{ success: boolean; differenceReport?: string }> {
  // Get the first board to add a column to
  const firstBoard = initialState.jiraState.boards[0];
  if (!firstBoard) {
    console.error('❌ No boards found in initial state');
    return { success: false, differenceReport: 'No boards found in initial state' };
  }

  console.log('📋 Found board:', firstBoard.name);
  console.log('📊 Initial board columns:', firstBoard.boardColumns.length);

  // Simulate the sequence of actions
  let state = { ...initialState };

  // Simulate clicking the "+" button and creating a new column "Ready For QA"
  console.log('🔄 Creating new column "Ready For QA"...');

  state = appReducer(state, {
    type: 'CREATE_BOARD_COLUMN',
    payload: {
      boardId: firstBoard.id,
      name: 'Ready For QA',
      type: 'ready-for-qa'
    }
  });

  // Get the updated board to verify the column was added
  const updatedBoard = state.jiraState.boards.find(board => board.id === firstBoard.id);
  if (updatedBoard) {
    console.log('📊 After CREATE_BOARD_COLUMN:', updatedBoard.boardColumns.length, 'columns');
    console.log('📝 New column added:', updatedBoard.boardColumns[updatedBoard.boardColumns.length - 1]?.name);
  }

  console.log('🔍 Starting state comparison...');

  // Create expected state by applying the same reducer action
  let expectedState = { ...initialState };
  expectedState = appReducer(expectedState, {
    type: 'CREATE_BOARD_COLUMN',
    payload: {
      boardId: firstBoard.id,
      name: 'Ready For QA',
      type: 'ready-for-qa'
    }
  });

  // Normalize both states by removing timestamp-based fields that will always differ
  const normalizeState = (state: any) => {
    const normalized = JSON.parse(JSON.stringify(state));

    // Find all boards and normalize their columns
    normalized.jiraState.boards.forEach((board: any) => {
      board.boardColumns.forEach((column: any) => {
        // Replace timestamp-based IDs and dates with normalized values
        if (column.id && column.id.startsWith('COL-')) {
          column.id = 'COL-NORMALIZED';
        }
        if (column.createdAt) {
          column.createdAt = 'NORMALIZED_DATE';
        }
        if (column.updatedAt) {
          column.updatedAt = 'NORMALIZED_DATE';
        }
      });
    });

    return normalized;
  };

  const normalizedExpected = normalizeState(expectedState);
  const normalizedCurrent = normalizeState(currentState);

  // Compare the normalized states using deepCompare
  const [matching, report] = deepCompare(normalizedExpected, normalizedCurrent);

  return {
    success: matching,
    differenceReport: report
  };
}

export default verifier_35;
