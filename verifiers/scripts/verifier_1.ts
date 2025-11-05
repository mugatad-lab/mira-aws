import { Ticket, TicketPriority, TicketType, StatusCategory, ID, Timestamp, User, Project, Board, Sprint, UserRole } from '../../hooks/types';
import { AppState } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompareComprehensive } from '../compare';

/**
 * Example verifier: Add a new ticket using the unified appReducer
 * This verifier demonstrates using the proper reducer actions for state changes
 */
export async function verifier_1(initialState: AppState, currentState: AppState): Promise<{ success: boolean; differenceReport?: string }> {
  // Find the first project and sprint to add the ticket to
  const currentProject = initialState.uiState.currentProject;
  if (!currentProject) {
    console.error('❌ No current project found in initial state');
    return { success: false, differenceReport: 'No current project found in initial state' };
  }

  const firstSprint = initialState.jiraState.sprints[0];
  if (!firstSprint) {
    console.error('❌ No sprints found in initial state');
    return { success: false, differenceReport: 'No sprints found in initial state' };
  }

  const firstBoard = initialState.jiraState.boards[0];
  if (!firstBoard) {
    console.error('❌ No boards found in initial state');
    return { success: false, differenceReport: 'No boards found in initial state' };
  }

  // Use the current user (John Doe - Admin) as the reporter and get assignee user
  const currentUser = initialState.jiraState.users[0]; // John Doe (admin) - current user
  const assigneeUser = initialState.jiraState.users[3]; // Sam Windfield - assignee
  if (!currentUser || !assigneeUser) {
    console.error('❌ Required users not found in initial state');
    return { success: false, differenceReport: 'Required users not found in initial state' };
  }

  console.log('📋 Found required entities:', {
    project: currentProject.name,
    sprint: firstSprint.name,
    board: firstBoard.name,
    currentUser: currentUser.name,
    assigneeUser: assigneeUser.name
  });

  // Simulate the sequence of actions using reducer actions
  let state = { ...initialState };

  // Simulate opening the create ticket modal
  console.log('🔄 Opening create ticket modal...');
  state = appReducer(state, {
    type: 'SET_MODAL_OPEN',
    payload: { modal: 'createTicket', isOpen: true }
  });

  // Simulate creating the ticket using the CREATE_TICKET action
  console.log('🎫 Creating new ticket...');
  const ticketPayload = {
    title: 'Update Database Port in Deployment Scripts',
    description: '',
    type: TicketType.Task,
    priority: TicketPriority.Medium,
    assignee: assigneeUser, // Assign to Sam Windfield
    reporter: currentUser, // Current user (John Doe) as reporter
    projectId: currentProject.id,
    boardId: firstBoard.id,
    sprintId: firstSprint.id, // Use the first sprint as mentioned in description
    storyPoints: undefined,
    dueDate: undefined,
    labels: [],
  };

  console.log('🎫 Ticket payload:', ticketPayload);

  state = appReducer(state, {
    type: 'CREATE_TICKET',
    payload: ticketPayload 
  });

  console.log(`📊 After CREATE_TICKET: ${state.jiraState.tickets.length} tickets`);

  // Simulate closing the modal
  console.log('🔄 Closing create ticket modal...');
  state = appReducer(state, {
    type: 'SET_MODAL_OPEN',
    payload: { modal: 'createTicket', isOpen: false }
  });

  console.log('🔍 Starting state comparison...');

  // Compare the resulting state with the current state
  // Use comprehensive comparison to handle all timestamps including access control
  const [matching, report] = deepCompareComprehensive(state, currentState);

  return {
    success: matching,
    differenceReport: report
  };
}

