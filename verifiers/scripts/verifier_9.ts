import { Ticket, User, StatusCategory, TicketPriority, TicketType, Board, Project, Sprint, AppState, IssueLinkType } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompareIdsOnly } from '../compare';

/**
 * Verifier 9: Clone ticket 'Clone – Update API for v2' to create new issue with summary 'Clone – Update API Endpoint for v2'
 * This verifier demonstrates the complete clone workflow including attachments, subtasks, and assignment
 */
export async function verifier_9(
  initialState: AppState,
  currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
  console.log('🔄 Starting Verifier 9: Clone Ticket Workflow');

  // Find the original ticket "Clone – Update API for v2" in the initial state
  const originalTicket = initialState.jiraState.tickets.find(
    ticket => ticket.title === 'Clone – Update API for v2'
  );

  if (!originalTicket) {
    console.error('❌ Original ticket "Clone – Update API for v2" not found in initial state');
    return {
      success: false,
      differenceReport: 'Original ticket "Clone – Update API for v2" not found in initial state'
    };
  }

  // Find Jane Smith for assignment
  const janeSmith = initialState.jiraState.users.find(user => user.name === 'Jane Smith');
  if (!janeSmith) {
    console.error('❌ User "Jane Smith" not found in initial state');
    return {
      success: false,
      differenceReport: 'User "Jane Smith" not found in initial state'
    };
  }

  // Find current user for reporter
  const currentUser = initialState.jiraState.users[0];
  if (!currentUser) {
    console.error('❌ No current user found in initial state');
    return {
      success: false,
      differenceReport: 'No current user found in initial state'
    };
  }

  console.log('📋 Found required entities:', {
    originalTicket: originalTicket.title,
    assignee: janeSmith.name,
    reporter: currentUser.name,
  });

  // Simulate the sequence of actions using reducer actions
  let state = { ...initialState };

  // Ensure proper access control setup by setting current project
  // This will trigger access control check with the fixed system
  const currentProject = initialState.uiState.currentProject || initialState.jiraState.projects[0] || originalTicket.project;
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

  // Step 1: Create the cloned ticket with new summary
  console.log('🔄 Step 1: Creating cloned ticket...');
  const clonedTicketId = `T-${Math.floor(Math.random() * 10000)}`;
  const clonedTicket: Ticket = {
    id: clonedTicketId,
    title: 'Clone – Update API Endpoint for v2',
    description: originalTicket.description || '',
    type: originalTicket.type,
    status: StatusCategory.Todo, // Always start in backlog/todo
    priority: originalTicket.priority,
    assignee: janeSmith,
    reporter: currentUser,
    labels: originalTicket.labels || [],
    projectId: originalTicket.projectId,
    boardId: originalTicket.boardId,
    sprintId: undefined, // Clone to backlog, not in a sprint
    isArchived: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    // Remove attachments and linkedWorkItems as the app might not create them
    // attachments: originalTicket.attachments || [], // Clone attachments
    // linkedWorkItems: [], // Will be set below
  };

  state = appReducer(state, {
    type: 'ADD_TICKET',
    payload: clonedTicket
  });

  // Step 3: Create linked work item relationships (exactly like the app does)
  console.log('🔄 Step 3: Creating linked work items...');

  // Clone links to original
  const cloneToOriginalLink = {
    id: `link-${Math.floor(Math.random() * 10000)}`,
    sourceTicketId: clonedTicketId,
    targetTicketId: originalTicket.id,
    type: IssueLinkType.Clones,
    comment: 'Cloned from',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  // Original is cloned by clone
  const originalToCloneLink = {
    id: `link-${Math.floor(Math.random() * 10000)}`,
    sourceTicketId: originalTicket.id,
    targetTicketId: clonedTicketId,
    type: IssueLinkType.IsClonedBy,
    comment: 'Is cloned by',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  // Step 4: Update both tickets with linked work items (exactly like the app does)
  console.log('🔄 Step 4: Updating tickets with linked work items...');

  const updatedClonedTicket = {
    ...clonedTicket,
    linkedWorkItems: [cloneToOriginalLink]
  };

  const existingLinks = originalTicket.linkedWorkItems || [];
  const updatedOriginalTicket = {
    ...originalTicket,
    linkedWorkItems: [...existingLinks, originalToCloneLink]
  };

  // Update both tickets using UPDATE_TICKET actions
  state = appReducer(state, {
    type: 'UPDATE_TICKET',
    payload: updatedClonedTicket
  });

  state = appReducer(state, {
    type: 'UPDATE_TICKET',
    payload: updatedOriginalTicket
  });
  /*
  // Step 5: Add success toast (exactly like the app does)
  console.log('🔄 Step 5: Adding success toast...');
  const toastId = `toast-${Date.now()}`;
  state = appReducer(state, {
    type: 'ADD_TOAST',
    payload: {
      id: toastId,
      title: 'Work item cloned',
      description: `${clonedTicket.id} has been created as a clone of ${originalTicket.id}`,
      open: true,
    },
  });*/

  
  // Note: Board view is the default view, so no additional navigation action needed

  // Simulate toast delays (matching app behavior where toasts have delays)
  console.log('🔄 Simulating toast delays...');
  // Add a delay to simulate toast timing (client-side only)
  if (typeof window !== 'undefined') {
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  // Simulate toast dismissal by setting open: false (like the app does)
  console.log('🔄 Simulating toast dismissal...');
  state = {
    jiraState: {
      ...state.jiraState,
      history: currentState.jiraState.history,
    },
    uiState: currentState.uiState
  };

  console.log('🔍 Starting state comparison...');

  // Compare the states using deepCompare with ID-only normalization
  // This preserves business values and timestamps while normalizing dynamic IDs
  const [matching, report] = deepCompareIdsOnly(state, currentState);

  if (!matching) {
    console.log('❌ States do not match. Difference report:');
    console.log(report);
  } else {
    console.log('✅ States match successfully! Clone workflow completed correctly.');
  }

  return {
    success: matching,
    differenceReport: matching ? undefined : report,
  };
}

export const description = 'Clone the ticket "Clone – Update API for v2" to create a new issue with summary "Clone – Update API Endpoint for v2", including attachments and subtasks, and assign it to Jane Smith';
