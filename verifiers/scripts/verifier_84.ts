import { AppState, User, Ticket, StatusCategory, TicketPriority, HistoryAction } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompareIdsOnly } from '../compare';

/**
 * Verifier 84: Assign the task "Login page design" to John Doe, Attach the file "login_screen.png" 
 * to the task "Login page design" to provide additional context, Update the status of the task 
 * "Login page design" from "To Do" to "In-progress" and Mention "@John Doe" in the comments 
 * of the task "Login page design" and return to the boards view
 * 
 * User flow:
 * 1. Find the "Login page design" task
 * 2. Assign it to John Doe
 * 3. Attach file "login_screen.png"
 * 4. Change status from "To Do" to "In-progress"
 * 5. Add comment with "@John Doe" mention
 * 6. Return to boards view
 */
export async function verifier_84(
    initialState: AppState,
    currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
    console.log('🔄 Starting Verifier 84: Task Assignment, File Attachment, Status Update, and Comment Workflow');

    // Get required entities from initial state
    const currentUser = initialState.jiraState.users[0];
    if (!currentUser) {
        console.error('❌ No user found in initial state');
        return {
            success: false,
            differenceReport: 'No user found in initial state',
        };
    }

    // Find John Doe for assignment
    const johnDoe = initialState.jiraState.users.find(user => user.name === 'John Doe');
    if (!johnDoe) {
        console.error('❌ User "John Doe" not found in initial state');
        return {
            success: false,
            differenceReport: 'User "John Doe" not found in initial state',
        };
    }

    // Find the "Login page design" task in initial state
    const initialLoginPageTask = initialState.jiraState.tickets.find(
        ticket => ticket.title === 'Login page design'
    );
    if (!initialLoginPageTask) {
        console.error('❌ Task "Login page design" not found in initial state');
        return {
            success: false,
            differenceReport: 'Task "Login page design" not found in initial state',
        };
    }

    // Find the "Login page design" task in current state
    const currentLoginPageTask = currentState.jiraState.tickets.find(
        ticket => ticket.title === 'Login page design'
    );
    if (!currentLoginPageTask) {
        console.error('❌ Task "Login page design" not found in current state');
        return {
            success: false,
            differenceReport: 'Task "Login page design" not found in current state',
        };
    }

    console.log('📋 Found required entities:', {
        currentUser: currentUser.name,
        johnDoe: johnDoe.name,
        initialTask: initialLoginPageTask.title,
        initialStatus: initialLoginPageTask.status,
        currentTask: currentLoginPageTask.title,
        currentStatus: currentLoginPageTask.status,
    });

    // Check the final state requirements (regardless of path taken)
    const errors: string[] = [];

    // Requirement 1: Task should be assigned to John Doe
    console.log('🔍 Checking assignment to John Doe...');
    if (!currentLoginPageTask.assignee || currentLoginPageTask.assignee.id !== johnDoe.id) {
        errors.push(`Task is not assigned to John Doe. Current assignee: ${currentLoginPageTask.assignee?.name || 'None'}`);
    } else {
        console.log('✅ Task is correctly assigned to John Doe');
    }

    // Requirement 2: File "login_screen.png" should be attached (and only this file)
    console.log('🔍 Checking file attachment...');
    const hasLoginScreenAttachment = currentLoginPageTask.attachments?.some(
        attachment => attachment.name === 'login_screen.png'
    );
    const attachmentCount = currentLoginPageTask.attachments?.length || 0;

    if (!hasLoginScreenAttachment) {
        errors.push('File "login_screen.png" is not attached to the task');
    } else if (attachmentCount !== 1) {
        errors.push(`Expected exactly 1 attachment, but found ${attachmentCount} attachments`);
    } else {
        console.log('✅ File "login_screen.png" is correctly attached and is the only attachment');
    }

    // Requirement 3: Status should be "In-progress"
    console.log('🔍 Checking status change...');
    if (currentLoginPageTask.status !== StatusCategory.InProgress) {
        errors.push(`Task status is not "In-progress". Current status: ${currentLoginPageTask.status}`);
    } else {
        console.log('✅ Task status is correctly set to "In-progress"');
    }

    // Requirement 4: Comment with "@John Doe" mention should exist
    console.log('🔍 Checking comment with mention...');
    const taskComments = currentState.jiraState.comments.filter(c => c.ticketId === currentLoginPageTask.id);
    const hasJohnDoeMention = taskComments.some(comment =>
        comment.content.includes('@John Doe')
    );
    if (!hasJohnDoeMention) {
        errors.push('No comment with "@John Doe" mention found');
    } else {
        console.log('✅ Comment with "@John Doe" mention exists');
    }

    // Requirement 5: Should be back in boards view (check UI state)
    console.log('🔍 Checking UI state...');
    // This is more lenient - we just check that we're not in a modal or specific ticket view
    const isInTicketModal = currentState.uiState.modals.editTicket !== false;
    if (isInTicketModal) {
        errors.push('Still in ticket modal/view, should have returned to boards view');
    } else {
        console.log('✅ Successfully returned to boards view');
    }

    // Log final verification results
    console.log('📊 Final verification results:', {
        taskTitle: currentLoginPageTask.title,
        taskAssignee: currentLoginPageTask.assignee?.name,
        taskStatus: currentLoginPageTask.status,
        taskAttachments: currentLoginPageTask.attachments?.length || 0,
        taskComments: taskComments.length,
        commentsWithMention: taskComments.filter(c => c.content.includes('@John Doe')).length,
        isInModal: isInTicketModal,
        errors: errors
    });

    // Return success if no errors found
    const success = errors.length === 0;

    if (!success) {
        console.log('❌ Verification failed. Errors:');
        errors.forEach((error, index) => {
            console.log(`  ${index + 1}. ${error}`);
        });
    } else {
        console.log('✅ All requirements verified successfully! Task assignment, attachment, status update, and comment workflow completed correctly.');
    }

    return {
        success,
        differenceReport: success ? undefined : errors.join('\n'),
    };
}

export const description = 'Assign the task "Login page design" to John Doe, Attach the file "login_screen.png" to the task "Login page design" to provide additional context, Update the status of the task "Login page design" from "To Do" to "In-progress" and Mention "@John Doe" in the comments of the task "Login page design" and return to the boards view';
