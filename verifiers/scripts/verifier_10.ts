import { Ticket, FileSize, AppState, HistoryAction } from '../../hooks/types';
import { appReducer } from '../../hooks/use-app-state';
import { deepCompareComprehensive } from '../compare';

/**
 * Verifier 10: Attachment management for "Logo update" ticket
 * 1. Click on a ticket "Logo update"
 * 2. Check if "logo.jpg" attachment is already present
 * 3. Delete the existing "logo.jpg" attachment by clicking the bin icon
 * 4. Click on attachment upload section and choose "logo.png"
 */
export async function verifier_10(
  initialState: AppState,
  currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
  // Find the ticket "Logo update" in the initial state
  const logoTicket = initialState.jiraState.tickets.find(
    (ticket: Ticket) => ticket.title === 'Logo update'
  );

  if (!logoTicket) {
    console.error('❌ Ticket "Logo update" not found in initial state');
    return {
      success: false,
      differenceReport: 'Ticket "Logo update" not found in initial state',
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

  // Check if logo.jpg attachment is already present
  const existingLogoJpg = logoTicket.attachments?.find(att => att.name === 'logo.jpg');
  if (!existingLogoJpg) {
    console.error('❌ Expected logo.jpg attachment not found in Logo update ticket');
    return {
      success: false,
      differenceReport: 'Expected logo.jpg attachment not found in Logo update ticket',
    };
  }

  console.log('📋 Found required entities:', {
    ticket: logoTicket.title,
    uploader: currentUser.name,
    initialAttachments: logoTicket.attachments?.length || 0,
    existingLogoJpg: existingLogoJpg.name,
  });

  // Simulate the sequence of actions using reducer actions
  let state = { ...initialState };

  // Ensure proper access control setup by setting current project
  // This will trigger access control check with the fixed system
  const currentProject = initialState.uiState.currentProject || initialState.jiraState.projects[0] || initialState.jiraState.projects.find(p => 
    p.members.some(m => m.id === currentUser.id)
  );
  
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

  // Step 1: Simulate clicking on the "Logo update" ticket (opening edit modal)
  console.log('🔄 Step 1: Opening edit ticket modal for Logo update...');
  state = appReducer(state, {
    type: 'SET_MODAL_OPEN',
    payload: { modal: 'editTicket', isOpen: true },
  });

  // Set selected ticket to parent ticket and keep edit ticket modal open
  console.log('🔄 Setting selected ticket to parent ticket and keeping modal open...');
  state = appReducer(state, {
    type: 'SET_SELECTED_TICKET',
    payload: logoTicket,
  });

  // Step 2: Delete the existing "logo.jpg" attachment by hovering and clicking bin icon
  console.log('🔄 Step 2: Deleting existing logo.jpg attachment...');

  // First add history item for deletion (before the attachment is actually deleted)
  state = appReducer(state, {
    type: 'ADD_HISTORY_ITEM',
    payload: {
      action: HistoryAction.REMOVE_FILE,
      field: 'attachment',
      oldValue: existingLogoJpg.name,
      newValue: '',
      ticket: logoTicket,
      author: currentUser,
    }
  });

  // Then delete the attachment
  state = appReducer(state, {
    type: 'DELETE_ATTACHMENT',
    payload: existingLogoJpg.id,
  });

  const updatedTicketAfterDelete = state.jiraState.tickets.find(t => t.id === logoTicket.id);
  console.log('🗑️ Deleted attachment, remaining attachments:', updatedTicketAfterDelete?.attachments?.length || 0);

  // Verify logo.jpg was deleted
  const logoJpgStillExists = updatedTicketAfterDelete?.attachments?.find(att => att.name === 'logo.jpg');
  if (logoJpgStillExists) {
    console.error('❌ Failed to delete logo.jpg attachment');
    return {
      success: false,
      differenceReport: 'Failed to delete logo.jpg attachment',
    };
  }

  // Step 3: Click on plus icon under ticket summary to add "logo.png" attachment
  console.log('🔄 Step 3: Adding logo.png attachment...');

  // Get the current ticket state for attachment creation
  const currentTicketState = state.jiraState.tickets.find(t => t.id === logoTicket.id) || logoTicket;

  // Create the attachment
  state = appReducer(state, {
    type: 'CREATE_ATTACHMENT',
    payload: {
      name: 'logo.png',
      size: '36.7 KB' as FileSize,
      type: 'image/png',
      url: '/uploads/logo.png',
      uploader: currentUser,
      ticket: currentTicketState,
      thumbnailUrl: '/uploads/logo_thumb.png',
    },
  });

  // Add history item for attachment creation (after the attachment is created)
  state = appReducer(state, {
    type: 'ADD_HISTORY_ITEM',
    payload: {
      action: HistoryAction.ATTACH_FILE,
      field: 'attachment',
      oldValue: '',
      newValue: 'logo.png',
      ticket: currentTicketState,
      author: currentUser,
    }
  });

  // Verify logo.png was added
  const updatedTicketAfterAdd = state.jiraState.tickets.find(t => t.id === logoTicket.id);
  const logoPngAttachment = updatedTicketAfterAdd?.attachments?.find(att => att.name === 'logo.png');

  if (!logoPngAttachment) {
    console.error('❌ Failed to create logo.png attachment');
    return {
      success: false,
      differenceReport: 'Failed to create logo.png attachment',
    };
  }

  console.log('📎 Created attachment:', {
    id: logoPngAttachment.id,
    name: logoPngAttachment.name,
    totalAttachments: updatedTicketAfterAdd?.attachments?.length || 0,
  });

  const finalTicket = state.jiraState.tickets.find(t => t.id === logoTicket.id);
  console.log('📊 Final ticket state:', {
    id: finalTicket?.id,
    title: finalTicket?.title,
    attachments: finalTicket?.attachments?.map(att => att.name) || [],
    totalAttachments: finalTicket?.attachments?.length || 0,
  });

  // Additional debugging: Log the expected vs actual ticket attachments
  const expectedTicket = state.jiraState.tickets.find(t => t.id === logoTicket.id);
  const actualTicket = currentState.jiraState.tickets.find(t => t.id === logoTicket.id);

  console.log('🔍 Debugging attachment comparison:');
  console.log('Expected attachments:', expectedTicket?.attachments?.map(att => att.name) || []);
  console.log('Actual attachments:', actualTicket?.attachments?.map(att => att.name) || []);

  if (expectedTicket && actualTicket) {
    console.log('Attachments match:', JSON.stringify(expectedTicket.attachments) === JSON.stringify(actualTicket.attachments));
  }

  

  // Compare the resulting state with the current state
  // Use comprehensive comparison to handle all timestamps including access control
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
  'Delete existing "logo.jpg" attachment and add "logo.png" attachment to the "Logo update" ticket';
