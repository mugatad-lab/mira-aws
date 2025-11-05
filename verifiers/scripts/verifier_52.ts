import { Ticket, Team, AppState, HistoryAction } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompare, deepCompareComprehensive } from '../compare';

/**
 * Verifier 52: Assign "Backend Team" to "Design Session Management for Login" ticket
 * 1. Click on the ticket "Design Session Management for Login"
 * 2. Under the details, search the team "Backend" (finds "Backend Team")
 * 3. Assign the team "Backend Team" to the ticket.
 */
export async function verifier_52(
  initialState: AppState,
  currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
  // Find the ticket "Design Session Management for Login" in the initial state
  const sessionTicket = initialState.jiraState.tickets.find(
    (ticket: Ticket) => ticket.title === 'Design Session Management for Login'
  );

  if (!sessionTicket) {
    console.error(
      '❌ Ticket "Design Session Management for Login" not found in initial state'
    );
    return {
      success: false,
      differenceReport:
        'Ticket "Design Session Management for Login" not found in initial state',
    };
  }

  // Find the "Backend Team" in the initial state (user searches for "Backend" but finds "Backend Team")
  const backendTeam = initialState.jiraState.teams.find(
    (team: Team) => team.name === 'Backend Team'
  );

  if (!backendTeam) {
    console.error('❌ Team "Backend Team" not found in initial state');
    return {
      success: false,
      differenceReport: 'Team "Backend Team" not found in initial state',
    };
  }

  console.log('📋 Found ticket and team to update:', {
    ticketId: sessionTicket.id,
    ticketTitle: sessionTicket.title,
    currentTeams: sessionTicket.teams || [],
    teamToAssign: backendTeam.name,
    teamId: backendTeam.id,
  });

  // Simulate the sequence of actions using reducer actions
  let state = { ...initialState };

  // Ensure proper access control setup by setting current project
  // This will trigger access control check with the fixed system
  const currentProject = initialState.uiState.currentProject || initialState.jiraState.projects[0] || sessionTicket.project;
  if (currentProject) {
    console.log('🔄 Setting up access control for current project...');
    const accessUser = initialState.jiraState.users[0];
    if (accessUser) {
      state = appReducer(state, {
        type: 'SET_USER_ROLE_FOR_PROJECT',
        payload: { projectId: currentProject.id, role: accessUser.role }
      });
    }
  }

  // Step 1: Simulate clicking on the "Design Session Management for Login" ticket (opening edit modal)
  console.log('🔄 Step 1: Opening edit ticket modal...');
  state = appReducer(state, {
    type: 'SET_MODAL_OPEN',
    payload: { modal: 'editTicket', isOpen: true },
  });

  // Get current user (John Doe)
  const currentUser = initialState.jiraState.users[0];

  // Step 2-3: Search for "Backend" and assign the "Backend Team" to the ticket
  console.log('🔄 Step 2-3: Searching for "Backend" and assigning "Backend Team"...');
  console.log('📝 Original teams:', sessionTicket.teams || []);
  console.log('📝 Assigning team: Backend Team');

  const updatedTicket = {
    ...sessionTicket,
    teams: [backendTeam.name], // Assign the Backend team
    updatedAt: new Date().toISOString(),
  };

  state = appReducer(state, {
    type: 'UPDATE_TICKET',
    payload: updatedTicket as Ticket,
  });

  // Add history item for team assignment
  console.log('🔄 Adding history item for team assignment...');
  state = appReducer(state, {
    type: 'ADD_HISTORY_ITEM',
    payload: {
      action: HistoryAction.UPDATE, // Team changes use UPDATE action
      field: 'teams',
      oldValue: sessionTicket.teams?.map(t => t).join(', ') || '',
      newValue: backendTeam.name,
      ticket: sessionTicket, // Use original ticket state before team change
      author: currentUser, // John Doe is the current user performing the action
    }
  });

  // Simulate closing the modal after the update
  console.log('🔄 Closing edit ticket modal...');
  state = appReducer(state, {
    type: 'SET_MODAL_OPEN',
    payload: { modal: 'editTicket', isOpen: false },
  });

  console.log('📊 Final ticket state:', {
    id: updatedTicket.id,
    title: updatedTicket.title,
    teams: updatedTicket.teams || [],
  });

  // Additional debugging: Log the expected vs actual ticket state
  const expectedTicket = state.jiraState.tickets.find(t => t.id === sessionTicket.id);
  const actualTicket = currentState.jiraState.tickets.find(t => t.id === sessionTicket.id);

  console.log('🔍 Debugging ticket comparison:');
  console.log('Expected ticket teams:', expectedTicket?.teams || []);
  console.log('Actual ticket teams:', actualTicket?.teams || []);

  if (expectedTicket && actualTicket) {
    console.log('Teams match:', JSON.stringify(expectedTicket.teams) === JSON.stringify(actualTicket.teams));
  }

  console.log('🔍 Starting state comparison...');

  

  // Compare the resulting state with the current state using comprehensive comparison
  const [matching, report] = deepCompareComprehensive(state, currentState);

  if (!matching) {
    console.log('❌ States do not match. Difference report:');
    console.log(report);
  } else {
    console.log('✅ States match successfully!');
  }

  return {
    success: matching,
    differenceReport: report,
  };
}

export const description =
  'Assign the team "Backend" to the ticket "Design Session Management for Login"';
