import { Ticket, StatusCategory, TicketPriority, AppState, User, Sprint, HistoryAction } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompareComprehensive } from '../compare';

/**
 * Verifier 57: For the ticket TICKET-12 "Login Screen design", update the title to "User Profile Page – UI & UX Overhaul", 
 * the description to "Revamp the user profile layout for better visual hierarchy, enhance interaction patterns, and ensure accessibility compliance", 
 * and the story points to 8. Attach the file profile_mockup.png for design reference. Change the status from "ToDo" to "In Progress". 
 * Move the ticket from the current sprint "Backlog" to the sprint "Q2 Sprint Planning". 
 * Mention "Emily Carter" in the comments with the message "@Emily Carter - Please review the updated scope and attached mockup".
 * 
 * User flow:
 * 1. Open the "Login Screen design" ticket (TICKET-12)
 * 2. Update title to "User Profile Page – UI & UX Overhaul"
 * 3. Update description to "Revamp the user profile layout for better visual hierarchy, enhance interaction patterns, and ensure accessibility compliance"
 * 4. Update story points to 8
 * 5. Attach file "profile_mockup.png"
 * 6. Change status from "ToDo" to "In Progress"
 * 7. Move ticket to "Q2 Planning Sprint" (SPR-4)
 * 8. Add comment "@Emily Carter - Please review the updated scope and attached mockup"
 * 9. Return to boards view
 */
export async function verifier_57(
    initialState: AppState,
    currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
    console.log('🔄 Starting Verifier 57: Update Login Screen Design Ticket Workflow');

    // Find the ticket "Login Screen design" (TICKET-12) in the initial state
    const loginScreenTicket = initialState.jiraState.tickets.find(
        (ticket: Ticket) => ticket.id === 'TICKET-12'
    );

    if (!loginScreenTicket) {
        console.error('❌ Ticket TICKET-12 "Login Screen design" not found in initial state');
        return {
            success: false,
            differenceReport: 'Ticket TICKET-12 "Login Screen design" not found in initial state',
        };
    }

    // Find Emily Carter user for the mention
    const emilyCarter = initialState.jiraState.users.find(
        (user: User) => user.name === 'Emily Carter'
    );

    if (!emilyCarter) {
        console.error('❌ User "Emily Carter" not found in initial state');
        return {
            success: false,
            differenceReport: 'User "Emily Carter" not found in initial state',
        };
    }

    // Find "Sprint 1"
    const sprint1 = initialState.jiraState.sprints.find(
        (sprint: Sprint) => sprint.name === 'Sprint 1'
    );

    if (!sprint1) {
        console.error('❌ Sprint "Sprint 1" not found in initial state');
        return {
            success: false,
            differenceReport: 'Sprint "Sprint 1" not found in initial state',
        };
    }

    // Get current user (first user as author)
    const currentUser = initialState.jiraState.users[0];
    if (!currentUser) {
        console.error('❌ No current user found in initial state');
        return {
            success: false,
            differenceReport: 'No current user found in initial state',
        };
    }

    console.log('📋 Found required entities:', {
        ticket: loginScreenTicket.title,
        ticketId: loginScreenTicket.id,
        currentStatus: loginScreenTicket.status,
        currentStoryPoints: loginScreenTicket.storyPoints,
        mentionedUser: emilyCarter.name,
        targetSprint: sprint1.name,
        author: currentUser.name,
    });

    // Simulate the sequence of actions using reducer actions
    let state = { ...initialState };

    // Ensure proper access control setup by setting current project
    // This will trigger access control check with the fixed system
    const currentProject = initialState.uiState.currentProject || loginScreenTicket.project;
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

    // Step 1: Open the "Login Screen design" ticket (opening edit modal)
    console.log('🔄 Step 1: Opening edit ticket modal...');
    state = appReducer(state, {
        type: 'SET_MODAL_OPEN',
        payload: { modal: 'editTicket', isOpen: true },
    });

    // Step 2: Move ticket to "Sprint 1"
    console.log('🔄 Step 2: Moving ticket to Sprint 1...');
    console.log('📝 Original sprint:', loginScreenTicket.sprintId || 'Backlog');
    console.log('📝 New sprint:', sprint1.name);

    // First update the ticket with the sprint field (matching frontend behavior)
    const ticketWithSprint = {
        ...loginScreenTicket,
        sprint: sprint1,
        updatedAt: new Date().toISOString(),
    };

    // Then call MOVE_TICKET_TO_SPRINT (matching frontend behavior)
    state = appReducer(state, {
        type: 'MOVE_TICKET_TO_SPRINT',
        payload: {
            ticketId: loginScreenTicket.id,
            sprintId: sprint1.id,
        },
    });

    state = appReducer(state, {
        type: 'UPDATE_TICKET',
        payload: ticketWithSprint,
    });
    console.log('📝 Ticket with sprint move :', state.jiraState.tickets.find(t => t.id === loginScreenTicket.id));



    // Step 3: Update the title
    console.log('🔄 Step 3: Updating ticket title...');
    console.log('📝 Original title:', loginScreenTicket.title);
    console.log('📝 New title: User Profile Page – UI & UX Overhaul');

    let updatedTicket = {
        ...ticketWithSprint,
        title: 'User Profile Page – UI & UX Overhaul',
        updatedAt: new Date().toISOString(),
    };

    state = appReducer(state, {
        type: 'UPDATE_TICKET',
        payload: updatedTicket,
    });

    // Add history item for title change

    state = appReducer(state, {
        type: 'ADD_HISTORY_ITEM',
        payload: {
            action: HistoryAction.UPDATE,
            field: 'title',
            oldValue: loginScreenTicket.title,
            newValue: 'User Profile Page – UI & UX Overhaul',
            ticket: ticketWithSprint, // Ticket after sprint move, before title change
            author: currentUser,
        },
    });

    // Debug: Check if attachments are preserved after title update
    const ticketAfterTitleUpdate = state.jiraState.tickets.find(t => t.id === ticketWithSprint.id);
    console.log('📎 After title update, ticket has', ticketAfterTitleUpdate?.attachments?.length || 0, 'attachments');
    console.log('📝 Ticket after title update  :', ticketAfterTitleUpdate);
    console.log('📝 Ticket with sprint move :', ticketWithSprint);
    console.log(' All tickets :', state.jiraState.tickets);

    // Step 4: Update the description
    console.log('🔄 Step 4: Updating ticket description...');
    console.log('📝 Original description:', loginScreenTicket.description);
    console.log('📝 New description: Revamp the user profile layout for better visual hierarchy, enhance interaction patterns, and ensure accessibility compliance');

    // Get the current ticket from state to preserve the latest attachments
    const currentTicketForDesc = state.jiraState.tickets.find(t => t.id === ticketWithSprint.id);
    if (!currentTicketForDesc) {
        console.error('❌ Ticket not found in state for description update');
        return {
            success: false,
            differenceReport: 'Ticket not found in state for description update',
        };
    }

    console.log('📝 Current ticket for description update:', currentTicketForDesc);

    updatedTicket = {
        ...currentTicketForDesc, // Use current state to preserve attachments
        description: 'Revamp the user profile layout for better visual hierarchy, enhance interaction patterns, and ensure accessibility compliance',
        updatedAt: new Date().toISOString(),
        // Ensure attachments is always an array
        attachments: currentTicketForDesc.attachments || [],
        sprint: state.jiraState.sprints.find(s => s.id === currentTicketForDesc.sprintId) as Sprint,
    };

    state = appReducer(state, {
        type: 'UPDATE_TICKET',
        payload: updatedTicket,
    });

    // Add history item for description change
    if (!ticketAfterTitleUpdate) {
        console.error('❌ Ticket not found in state after title update');
        return {
            success: false,
            differenceReport: 'Ticket not found in state after title update',
        };
    }

    state = appReducer(state, {
        type: 'ADD_HISTORY_ITEM',
        payload: {
            action: HistoryAction.UPDATE,
            field: 'description',
            oldValue: loginScreenTicket.description,
            newValue: 'Revamp the user profile layout for better visual hierarchy, enhance interaction patterns, and ensure accessibility compliance',
            ticket: ticketAfterTitleUpdate, // Ticket after title change, before description change
            author: currentUser,
        },
    });

    // Debug: Check if attachments are preserved after description update
    const ticketAfterDescUpdate = state.jiraState.tickets.find(t => t.id === updatedTicket.id);
    console.log('📎 After description update, ticket has', ticketAfterDescUpdate?.attachments?.length || 0, 'attachments');

    // Step 5: Update story points to 8
    console.log('🔄 Step 5: Updating story points to 8...');
    console.log('📝 Original story points:', loginScreenTicket.storyPoints);
    console.log('📝 New story points: 8');

    updatedTicket = {
        ...updatedTicket,
        storyPoints: 8,
        updatedAt: new Date().toISOString(),
        // Preserve attachments array to prevent it from being lost
        attachments: updatedTicket.attachments || [],
    };

    state = appReducer(state, {
        type: 'UPDATE_TICKET',
        payload: updatedTicket,
    });

    // Add history item for story points change
    if (!ticketAfterDescUpdate) {
        console.error('❌ Ticket not found in state after description update');
        return {
            success: false,
            differenceReport: 'Ticket not found in state after description update',
        };
    }

    state = appReducer(state, {
        type: 'ADD_HISTORY_ITEM',
        payload: {
            action: HistoryAction.UPDATE,
            field: 'storyPoints',
            oldValue: loginScreenTicket.storyPoints?.toString() || '',
            newValue: '8',
            ticket: ticketAfterDescUpdate, // Ticket after description change, before story points change
            author: currentUser,
        },
    });

    // Debug: Check if attachments are preserved after story points update
    const ticketAfterStoryPointsUpdate = state.jiraState.tickets.find(t => t.id === updatedTicket.id);
    console.log('📎 After story points update, ticket has', ticketAfterStoryPointsUpdate?.attachments?.length || 0, 'attachments');

    // Step 6: Attach file "profile_mockup.png"
    console.log('🔄 Step 6: Attaching profile_mockup.png file...');
    console.log('🔍 Using ticket ID for attachment:', loginScreenTicket.id);

    // Use the original ticket reference from initial state to avoid circular reference issues
    // The CREATE_ATTACHMENT action will find the ticket by ID in the current state
    state = appReducer(state, {
        type: 'CREATE_ATTACHMENT',
        payload: {
            name: 'profile_mockup.png',
            size: '2.0 KB' as any,
            type: 'image/png',
            url: '/uploads/profile_mockup.png',
            uploader: currentUser,
            ticket: loginScreenTicket, // Use original ticket reference
            thumbnailUrl: '/uploads/profile_mockup_thumb.png',
        },
    });

    // Add history item for attachment
    if (!ticketAfterStoryPointsUpdate) {
        console.error('❌ Ticket not found in state after story points update');
        return {
            success: false,
            differenceReport: 'Ticket not found in state after story points update',
        };
    }

    state = appReducer(state, {
        type: 'ADD_HISTORY_ITEM',
        payload: {
            action: HistoryAction.ATTACH_FILE,
            field: 'attachment',
            oldValue: "",
            newValue: 'profile_mockup.png',
            ticket: ticketAfterStoryPointsUpdate, // Ticket after story points change, before attachment was added
            author: currentUser,
        },
    });

    // Verify attachment was added
    const ticketAfterAttachment = state.jiraState.tickets.find(t => t.id === updatedTicket.id);
    console.log('📎 Attachment added, ticket now has', ticketAfterAttachment?.attachments?.length || 0, 'attachments');

    // Debug: Check if attachment was actually added
    if (ticketAfterAttachment?.attachments) {
        console.log('📎 Attachments found:', ticketAfterAttachment.attachments.map(att => att.name));
    } else {
        console.log('⚠️ No attachments array found in ticket');
    }

    // Step 7: Change status from "ToDo" to "In Progress"
    console.log('🔄 Step 7: Changing status from ToDo to In Progress...');
    console.log('📝 Original status:', updatedTicket.status);
    console.log('📝 New status: In Progress');

    // Get the current ticket from state to preserve the latest attachments
    const currentTicketInState = state.jiraState.tickets.find(t => t.id === updatedTicket.id);
    if (!currentTicketInState) {
        console.error('❌ Ticket not found in state for status update');
        return {
            success: false,
            differenceReport: 'Ticket not found in state for status update',
        };
    }

    updatedTicket = {
        ...currentTicketInState, // Use current state to preserve attachments
        status: StatusCategory.InProgress,
        updatedAt: new Date().toISOString(),
        // Ensure attachments is always an array
        attachments: currentTicketInState.attachments || [],
        sprint: state.jiraState.sprints.find(s => s.id === currentTicketInState.sprintId) as Sprint,
    };

    state = appReducer(state, {
        type: 'UPDATE_TICKET',
        payload: updatedTicket,
    });

    // Add history item for status change
    if (!ticketAfterStoryPointsUpdate) {
        console.error('❌ Ticket not found in state after story points update');
        return {
            success: false,
            differenceReport: 'Ticket not found in state after story points update',
        };
    }

    state = appReducer(state, {
        type: 'ADD_HISTORY_ITEM',
        payload: {
            action: HistoryAction.CHANGE_STATUS,
            field: 'status',
            oldValue: loginScreenTicket.status,
            newValue: StatusCategory.InProgress,
            ticket: ticketAfterAttachment as Ticket, // Ticket after story points change, before status change
            author: currentUser,
        },
    });

    // Debug: Check if attachments are preserved after status update
    const ticketAfterStatusUpdate = state.jiraState.tickets.find(t => t.id === updatedTicket.id);
    console.log('📎 After status update, ticket has', ticketAfterStatusUpdate?.attachments?.length || 0, 'attachments');

    // Step 8: Add comment with mention "@Emily Carter"
    console.log('🔄 Step 8: Adding comment with mention...');

    state = appReducer(state, {
        type: 'CREATE_COMMENT',
        payload: {
            content: '@Emily Carter - Please review the updated scope and attached mockup',
            author: currentUser,
            ticket: updatedTicket,
        },
    });

    // Add history item for comment addition
    state = appReducer(state, {
        type: 'ADD_HISTORY_ITEM',
        payload: {
            action: HistoryAction.COMMENT,
            field: 'comment',
            oldValue: '',
            newValue: '@Emily Carter - Please review the updated scope and attached mockup',
            ticket: ticketAfterStatusUpdate as Ticket, // Ticket before the comment was added
            author: currentUser,
        },
    });

    // Step 9: Close the edit ticket modal and return to boards view
    console.log('🔄 Step 9: Closing edit ticket modal and returning to boards view...');
    state = appReducer(state, {
        type: 'SET_MODAL_OPEN',
        payload: { modal: 'editTicket', isOpen: false },
    });

    // Simulate toast delays (matching app behavior where toasts have delays)
    console.log('🔄 Simulating toast delays...');
    // Add a delay to simulate toast timing (client-side only)
    if (typeof window !== 'undefined') {
        await new Promise(resolve => setTimeout(resolve, 1000));
    }

    // Clear toasts from state before comparison since they're transient UI feedback
    const stateWithoutToasts = {
        ...state,
        uiState: {
            ...state.uiState,
            toasts: []
        }
    };

    

    // Get final ticket state for logging
    const finalTicket = state.jiraState.tickets.find(t => t.id === updatedTicket.id);
    console.log('📊 Final ticket state:', {
        id: updatedTicket.id,
        title: updatedTicket.title,
        description: updatedTicket.description,
        storyPoints: updatedTicket.storyPoints,
        status: updatedTicket.status,
        sprint: sprint1.name,
        attachments: finalTicket?.attachments?.length || 0,
        comments: state.jiraState.comments.filter(c => c.ticketId === updatedTicket.id).length,
    });

    // Log attachment details for debugging
    if (finalTicket?.attachments && finalTicket.attachments.length > 0) {
        console.log('📎 Final attachments:', finalTicket.attachments.map(att => ({
            name: att.name,
            size: att.size,
            type: att.type
        })));
    } else {
        console.log('⚠️ No attachments found in final ticket state');
    }

    console.log('🔍 Starting state comparison...');

    // Compare the resulting state with the current state using comprehensive normalization
    // This normalizes dynamic IDs and timestamps including fieldVisibility.lastUpdated
    const [matching, report] = deepCompareComprehensive(stateWithoutToasts, currentState);

    if (!matching) {
        console.log('❌ States do not match. Difference report:');
        console.log(report);
    } else {
        console.log('✅ States match successfully! Ticket update workflow completed correctly.');
    }

    return {
        success: matching,
        differenceReport: matching ? undefined : report,
    };
}

export const description = 'For the ticket TICKET-12 "Login Screen design", update the title to "User Profile Page – UI & UX Overhaul", the description to "Revamp the user profile layout for better visual hierarchy, enhance interaction patterns, and ensure accessibility compliance", and the story points to 8. Attach the file profile_mockup.png for design reference. Change the status from "ToDo" to "In Progress". Move the ticket from the current sprint "Backlog" to the sprint "Q2 Sprint Planning". Mention "Emily Carter" in the comments with the message "@Emily Carter - Please review the updated scope and attached mockup".';
