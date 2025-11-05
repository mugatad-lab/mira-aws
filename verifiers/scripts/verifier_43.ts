import { User } from '../../hooks/types';
import { AppState } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompare } from '../compare';

/**
 * Verifier 43: Create a team "Backend" with members Jane Smith and Mike Johnson
 * This verifier demonstrates the team creation workflow through the sidebar Teams option
 */
export async function verifier_43(
  initialState: AppState,
  currentState: AppState
): Promise<{ success: boolean; differenceReport?: string; state?: AppState }> {
  // Find the users "Jane Smith" and "Mike Johnson" in the initial state
  const janeSmith = initialState.jiraState.users.find(
    (user: User) => user.name === 'Jane Smith'
  );
  const mikeJohnson = initialState.jiraState.users.find(
    (user: User) => user.name === 'Mike Johnson'
  );

  if (!janeSmith) {
    console.error('❌ User "Jane Smith" not found in initial state');
    return {
      success: false,
      differenceReport: 'User "Jane Smith" not found in initial state',
    };
  }

  if (!mikeJohnson) {
    console.error('❌ User "Mike Johnson" not found in initial state');
    return {
      success: false,
      differenceReport: 'User "Mike Johnson" not found in initial state',
    };
  }

  console.log('📋 Found required entities:', {
    teamName: 'Backend',
    member1: janeSmith.name,
    member2: mikeJohnson.name,
  });

  // Simulate the sequence of actions using reducer actions
  let state = { ...initialState };

  // Step 1: Click on the "Teams" option in the sidebar (navigate to teams)
  // This would typically set the current route/page, but we'll simulate with modal state

  // Step 2: Right-click on the "Create team" button (simulate opening create team modal)
  state = appReducer(state, {
    type: 'SET_MODAL_OPEN',
    payload: { modal: 'createTeam', isOpen: true },
  });

  // Step 3: A modal opens, enter "Backend" in the name field
  // Step 4: Search and add "Jane Smith" and "Mike Johnson" as team members
  // Step 5: Click the "Create" button
  state = appReducer(state, {
    type: 'CREATE_TEAM',
    payload: {
      name: 'Backend',
      description: '',
      members: [janeSmith, mikeJohnson],
    },
  });

  // Simulate closing the create team modal
  state = appReducer(state, {
    type: 'SET_MODAL_OPEN',
    payload: { modal: 'createTeam', isOpen: false },
  });

  // Compare the resulting state with the current state
  const [matching, report] = deepCompare(state, currentState);

  return {
    success: matching,
    state: state,
    differenceReport: report
  };
}

export const description =
  'Create a team "Backend" with members Jane Smith and Mike Johnson through Teams sidebar';
