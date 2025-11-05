import { Ticket, FileSize, AppState, HistoryAction } from '../../hooks/types';
import { appReducer } from '../../hooks/use-app-state';
import { deepCompareComprehensive } from '../compare';

/**
 * Verifier 8: Open "Login Screen Design" ticket, attach login.png file, and add comment explaining the attachment
 * This verifier demonstrates attachment creation and comment workflow
 */
export async function verifier_8(
  initialState: AppState,
  currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
  console.log('🔄 Starting Verifier 8: Attachment and Comment Workflow');

  // Find the ticket "Login Screen Design" in the initial state
  const loginScreenTicket = initialState.jiraState.tickets.find(
    (ticket: Ticket) => ticket.title === 'Login Screen Design'
  );

  if (!loginScreenTicket) {
    console.error('❌ Ticket "Login Screen Design" not found in initial state');
    return {
      success: false,
      differenceReport: 'Ticket "Login Screen Design" not found in initial state',
    };
  }

  // Find the current user
  const currentUser = initialState.jiraState.users[0]; // Get the first user as current user
  if (!currentUser) {
    console.error('❌ No current user found in state');
    return {
      success: false,
      differenceReport: 'No current user found in state',
    };
  }

  console.log('📋 Found required entities:', {
    ticket: loginScreenTicket.title,
    uploader: currentUser.name,
    fileName: 'login.png',
  });

  // Simulate the sequence of actions using reducer actions
  let state = { ...initialState };

  // Ensure proper access control setup by setting current project
  // This will trigger access control check with the fixed system
  const currentProject = initialState.uiState.currentProject || initialState.jiraState.projects[0] || loginScreenTicket.project;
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

  // Step 1: Open the ticket "Login Screen Design" where the attachment is needed
  console.log('🔄 Step 1: Opening ticket modal...');
  state = appReducer(state, {
    type: 'SET_MODAL_OPEN',
    payload: { modal: 'editTicket', isOpen: true },
  });

  // Step 2-3: Scroll down to the "Attachments" section, Click "Attach" or drag and drop the file login.png
  console.log('🔄 Step 2: Creating attachment...');
  state = appReducer(state, {
    type: 'CREATE_ATTACHMENT',
    payload: {
      name: 'login.png',
      size: '13.1 KB' as FileSize, // NOTE: This needs to be a standardized file, use the login.png in public folder
      type: 'image/png',
      url: '/uploads/login.png',
      uploader: currentUser,
      ticket: loginScreenTicket,
      thumbnailUrl: '/uploads/login_thumb.png',
    },
  });

  // Step 2.5: Add history item for the attachment action
  // Recent changes to the original feature now record history for every change in tickets
  console.log('🔄 Step 2.5: Adding history item for attachment action...');
  state = appReducer(state, {
    type: 'ADD_HISTORY_ITEM',
    payload: {
      action: HistoryAction.ATTACH_FILE,
      field: 'attachment',
      oldValue: '',
      newValue: 'login.png',
      ticket: loginScreenTicket, // Ticket before attachment
      author: currentUser,
    },
  });

  // Get the ticket after attachment (step 2) and before comment (step 4)
  const loginScreenTicketAfterAttachment = state.jiraState.tickets.find(t => t.id === loginScreenTicket.id);
  if (!loginScreenTicketAfterAttachment) {
    console.error('❌ Ticket after attachment not found');
    return {
      success: false,
      differenceReport: 'Ticket after attachment not found',
    };
  }

  // Step 4: Add the comment "Reference image for the intended UI layout and branding guidelines" explaining the attachment
  console.log('🔄 Step 3: Adding comment...');
  state = appReducer(state, {
    type: 'CREATE_COMMENT',
    payload: {
      content: 'Reference image for the intended UI layout and branding guidelines',
      author: currentUser,
      ticket: loginScreenTicketAfterAttachment,
    },
  });

  // Step 3.5: Add history item for the comment action
  // Recent changes to the original feature now record history for every change in tickets
  console.log('🔄 Step 3.5: Adding history item for comment action...');
  state = appReducer(state, {
    type: 'ADD_HISTORY_ITEM',
    payload: {
      action: 'comment' as any,
      field: 'comment',
      oldValue: '',
      newValue: 'added a comment',
      ticket: loginScreenTicketAfterAttachment, // Ticket after step 2 (attachment) and before step 4 (comment)
      author: currentUser,
    },
  });

  // Set selected ticket to parent ticket and keep edit ticket modal open
  console.log('🔄 Setting selected ticket to parent ticket and keeping modal open...');
  state = appReducer(state, {
    type: 'SET_SELECTED_TICKET',
    payload: loginScreenTicket,
  });

  // Step 6: Simulate toast delays (matching app behavior where toasts have delays)
  console.log('🔄 Step 6: Simulating toast delays...');
  // Add a delay to simulate toast timing (client-side only)
  if (typeof window !== 'undefined') {
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  // Clear toasts from both states before comparison since they're transient UI feedback
  const stateWithoutToasts = {
    ...state,
    uiState: {
      ...state.uiState,
      toasts: []
    }
  };

  

  console.log('🔍 Starting state comparison...');

  // Compare the states using comprehensive comparison to handle all timestamps including access control
  const [matching, report] = deepCompareComprehensive(stateWithoutToasts, currentState);

  if (!matching) {
    console.log('❌ States do not match. Difference report:');
    console.log(report);
  } else {
    console.log('✅ States match successfully! Attachment and comment workflow completed correctly.');
  }

  return {
    success: matching,
    differenceReport: matching ? undefined : report,
  };
}

export const description =
  'Open "Login Screen Design" ticket, attach login.png file, and add comment explaining the attachment';