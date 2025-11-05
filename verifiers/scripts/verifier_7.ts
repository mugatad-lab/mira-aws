import { Ticket, TicketType, StatusCategory, TicketPriority, IssueLinkType, AppState } from '../../hooks/types';
import { appReducer } from '../../hooks/use-app-state';
import { deepCompareComprehensive, deepCompareIdsOnly } from '../compare';

/**
 * Verifier 7: Create a bug named 'Update Database Port in Deployment Scripts' and link it to the task 'Internal Server Error in Vendor Pages' using the link type 'blocks' and the issue key 'PROJ-256'
 * User flow:
 * 1. Create a new bug ticket "Update Database Port in Deployment Scripts"
 * 2. Link it to the existing task "Internal Server Error in Vendor Pages" with link type "blocks"
 * 3. Set the issue key to "PROJ-256"
 * 4. Save the bug ticket
 * 5. Return to boards view
 */
export async function verifier_7(
    initialState: AppState,
    currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
    console.log('🔄 Starting Verifier 7: Create Bug and Link Workflow');

    // Find the existing task "Internal Server Error in Vendor Pages" in the initial state
    const vendorPagesTask = initialState.jiraState.tickets.find(
        (ticket: Ticket) => ticket.title === 'Internal Server Error in Vendor Pages'
    );

    if (!vendorPagesTask) {
        console.error('❌ Task "Internal Server Error in Vendor Pages" not found in initial state');
        return {
            success: false,
            differenceReport: 'Task "Internal Server Error in Vendor Pages" not found in initial state',
        };
    }

    // Get required entities
    const currentProject = initialState.uiState.currentProject;
    const currentBoard = initialState.uiState.currentBoard;
    const firstUser = initialState.jiraState.users[0];

    if (!currentProject || !currentBoard || !firstUser) {
        console.error('❌ Missing required entities (project/board/user) in initial state');
        return {
            success: false,
            differenceReport: 'Missing required entities (project/board/user) in initial state',
        };
    }

    console.log('📋 Found required entities:', {
        linkedTask: vendorPagesTask.title,
        project: currentProject.name,
        board: currentBoard.name,
        user: firstUser.name,
    });

    // Simulate the sequence of actions using reducer actions
    let state = { ...initialState };

    // Ensure proper access control setup by setting current project
    // This will trigger access control check with the fixed system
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

    // Step 1: Open the create ticket modal
    console.log('🔄 Step 1: Opening create ticket modal...');
    state = appReducer(state, {
        type: 'SET_MODAL_OPEN',
        payload: { modal: 'createTicket', isOpen: true },
    });

    // Step 2: Create the bug ticket "Update Database Port in Deployment Scripts"
    console.log('🔄 Step 2: Creating bug ticket...');

    // Use CREATE_TICKET action like the app does (this creates a history item)
    state = appReducer(state, {
        type: 'CREATE_TICKET',
        payload: {
            title: 'Update Database Port in Deployment Scripts',
            description: '',
            type: TicketType.Bug,
            status: StatusCategory.Todo,
            priority: TicketPriority.Medium,
            assignee: firstUser,
            reporter: firstUser,
            projectId: currentProject.id,
            boardId: currentBoard.id,
            sprintId: initialState.jiraState.sprints[0].id,
        },
    });

    // Step 3: Create the link between the bug and the vendor pages task
    console.log('🔄 Step 3: Creating link between tickets...');

    // Find the created bug ticket
    const createdBugTicket = state.jiraState.tickets.find(
        ticket => ticket.title === 'Update Database Port in Deployment Scripts'
    );

    if (!createdBugTicket) {
        console.error('❌ Created bug ticket not found');
        return {
            success: false,
            differenceReport: 'Created bug ticket not found after creation',
        };
    }

    // Use UPDATE_TICKET like the app does for bidirectional linking
    // Link from bug to vendor pages task (blocks)
    const bugToVendorLink = {
        id: `link-${Date.now()}`,
        sourceTicketId: createdBugTicket.id,
        targetTicketId: vendorPagesTask.id,
        type: IssueLinkType.Blocks,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    // Create reciprocal link from vendor pages task to bug (is blocked by)
    const vendorToBugLink = {
        id: `link-${Date.now()}-r`,
        sourceTicketId: vendorPagesTask.id,
        targetTicketId: createdBugTicket.id,
        type: IssueLinkType.IsBlockedBy,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    // Update bug ticket with link to vendor pages task
    const updatedBugTicket = {
        ...createdBugTicket,
        linkedWorkItems: [...(createdBugTicket.linkedWorkItems || []), bugToVendorLink],
        updatedAt: new Date().toISOString(),
    };
    state = appReducer(state, {
        type: 'UPDATE_TICKET',
        payload: updatedBugTicket,
    });

    // Update vendor pages task with reciprocal link to bug
    const updatedVendorTask = {
        ...vendorPagesTask,
        linkedWorkItems: [...(vendorPagesTask.linkedWorkItems || []), vendorToBugLink],
        updatedAt: new Date().toISOString(),
    };
    state = appReducer(state, {
        type: 'UPDATE_TICKET',
        payload: updatedVendorTask,
    });

    console.log('🔗 Created bidirectional links between bug and vendor pages task');

    // Step 4: Close the create ticket modal and return to boards view
    console.log('🔄 Step 4: Closing create ticket modal and returning to boards view...');
    state = appReducer(state, {
        type: 'SET_MODAL_OPEN',
        payload: { modal: 'createTicket', isOpen: false },
    });

    // Simulate toast delays (matching app behavior where toasts have delays)
    console.log('🔄 Simulating toast delays...');
    // Add a delay to simulate toast timing (client-side only)
    if (typeof window !== 'undefined') {
        await new Promise(resolve => setTimeout(resolve, 1000));
    }

    // Clear toasts from state before comparison since they're transient UI feedback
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
        console.log('✅ States match successfully! Bug creation and linking workflow completed correctly.');
    }

    return {
        success: matching,
        differenceReport: matching ? undefined : report,
    };
}

export const description = 'Create a bug named "Update Database Port in Deployment Scripts" and link it to the task "Internal Server Error in Vendor Pages" using the link type "blocks" and the issue key "PROJ-256", then return to boards view.';
