import { Ticket, AppState, HistoryAction } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompare, deepCompareComprehensive } from '../compare';

/**
 * Verifier 26: Update "Login page design" task title, description, and story points
 * 1. Click on the "Login page design" task
 * 2. Double click on the title and update it from "Login page design" to "Login Page UI & UX Design"
 * 3. Click on the description box, enter "Design the visual layout, user interactions, and accessibility features for the login page", and click the save button
 * 4. Click on the story point estimate, set it to 5, and click the tick icon.
 */
export async function verifier_26(
  initialState: AppState,
  currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
  // Find the ticket "Login page design" in the initial state
  const loginPageTicket = initialState.jiraState.tickets.find(
    (ticket: Ticket) => ticket.title === 'Login page design'
  );

  if (!loginPageTicket) {
    console.error('❌ Ticket "Login page design" not found in initial state');
    return {
      success: false,
      differenceReport: 'Ticket "Login page design" not found in initial state',
    };
  }

  console.log('📋 Found ticket to update:', {
    id: loginPageTicket.id,
    title: loginPageTicket.title,
    currentDescription: loginPageTicket.description,
    currentStoryPoints: loginPageTicket.storyPoints,
  });

  // Simulate the sequence of actions using reducer actions
  let state = { ...initialState };

  // Ensure proper access control setup by setting current project
  // This will trigger access control check with the fixed system
  const currentProject = initialState.uiState.currentProject || loginPageTicket.project;
  if (currentProject) {
    console.log('🔄 Setting up access control for current project...');
    const currentUser = initialState.jiraState.users[0];
    if (currentUser) {
      state = appReducer(state, {
        type: 'SET_USER_ROLE_FOR_PROJECT',
        payload: { projectId: currentProject.id, role: currentUser.role }
      });
    }
  }

  // Step 1: Simulate clicking on the "Login page design" task (opening edit modal)
  console.log('🔄 Step 1: Opening edit ticket modal...');
  state = appReducer(state, {
    type: 'SET_MODAL_OPEN',
    payload: { modal: 'editTicket', isOpen: true },
  });

  // Get current user (John Doe)
  const currentUser = initialState.jiraState.users[0];

  // Step 2: Update the description first (click description box, enter text, save)
  console.log('🔄 Step 2: Updating ticket description...');
  console.log('📝 Original description:', loginPageTicket.description);
  console.log(
    '📝 New description: Design the visual layout, user interactions, and accessibility features for the login page'
  );

  let updatedTicket = {
    ...loginPageTicket,
    description:
      'Design the visual layout, user interactions, and accessibility features for the login page',
    updatedAt: new Date().toISOString(),
  };

  state = appReducer(state, {
    type: 'UPDATE_TICKET',
    payload: updatedTicket,
  });

  // Add history item for description change
  console.log('🔄 Adding history item for description change...');
  state = appReducer(state, {
    type: 'ADD_HISTORY_ITEM',
    payload: {
      action: HistoryAction.UPDATE,
      field: 'description',
      oldValue: loginPageTicket.description || '',
      newValue: 'Design the visual layout, user interactions, and accessibility features for the login page',
      ticket: loginPageTicket,
      author: currentUser, // John Doe is the current user performing the action
    }
  });

  // Step 3: Update the title (double click and edit)
  console.log('🔄 Step 3: Updating ticket title...');
  console.log('📝 Original title:', loginPageTicket.title);
  console.log('📝 New title: Login Page UI & UX Design');

  updatedTicket = {
    ...updatedTicket,
    title: 'Login Page UI & UX Design',
    updatedAt: new Date().toISOString(),
  };

  state = appReducer(state, {
    type: 'UPDATE_TICKET',
    payload: updatedTicket,
  });

  // Add history item for title change
  console.log('🔄 Adding history item for title change...');
  // Create ticket state with description updated but title not yet changed
  const ticketBeforeTitleChange = {
    ...loginPageTicket,
    description: 'Design the visual layout, user interactions, and accessibility features for the login page',
    updatedAt: new Date().toISOString(),
  };

  state = appReducer(state, {
    type: 'ADD_HISTORY_ITEM',
          payload: {
        action: HistoryAction.UPDATE,
        field: 'title',
        oldValue: loginPageTicket.title,
        newValue: 'Login Page UI & UX Design',
      ticket: ticketBeforeTitleChange,
      author: currentUser, // John Doe is the current user performing the action
    }
  });

  // Step 4: Update story points (click story points, set to 5, click tick)
  console.log('🔄 Step 4: Updating story points to 5...');
  console.log('📝 Original story points:', loginPageTicket.storyPoints);
  console.log('📝 New story points: 5');

  const finalUpdatedTicket = {
    ...updatedTicket,
    storyPoints: 5,
    updatedAt: new Date().toISOString(),
  };

  state = appReducer(state, {
    type: 'UPDATE_TICKET',
    payload: finalUpdatedTicket,
  });

  // Add history item for story points change
  console.log('🔄 Adding history item for story points change...');
  state = appReducer(state, {
    type: 'ADD_HISTORY_ITEM',
    payload: {
      action: HistoryAction.UPDATE,
      field: 'storyPoints',
      oldValue: loginPageTicket.storyPoints ? String(loginPageTicket.storyPoints) : 'None',
      newValue: '5',
      ticket: updatedTicket, // Use ticket state before story points change
      author: currentUser, // John Doe is the current user performing the action
    }
  });

  // Simulate closing the modal after all updates
  console.log('🔄 Closing edit ticket modal...');
  state = appReducer(state, {
    type: 'SET_MODAL_OPEN',
    payload: { modal: 'editTicket', isOpen: false },
  });

  console.log('📊 Final ticket state:', {
    id: finalUpdatedTicket.id,
    title: finalUpdatedTicket.title,
    description: finalUpdatedTicket.description,
    storyPoints: finalUpdatedTicket.storyPoints,
  });

  console.log('🔍 Starting state comparison...');

  

  // Compare the resulting state with the current state using comprehensive comparison
  const [matching, report] = deepCompareComprehensive(state, currentState);

  return {
    success: matching,
    differenceReport: report,
  };
}

export const description =
  'Edit the task "Login page design" to have the title "Login Page UI & UX Design", the description "Design the visual layout, user interactions, and accessibility features for the login page", and the story points 5.';