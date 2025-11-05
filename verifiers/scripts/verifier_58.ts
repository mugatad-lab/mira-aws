import { Ticket, StatusCategory, TicketPriority, AppState, User, Sprint, IssueLinkType, HistoryAction } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompareComprehensive } from '../compare';

/**
 * Verifier 58: For the sprint "Q1 Feature Deployment Sprint", mark the sprint complete.
 * Archive the completed tickets "User Authentication Module" and "Real-Time Data Sync Service".
 * Clone the incomplete tickets "Search Functionality Upgrade" and "Mobile App Push Notifications", 
 * and move the cloned versions into the upcoming sprint "Q2 Planning Sprint".
 * 
 * User flow:
 * 1. Find the sprint "Q1 Feature Deployment Sprint"
 * 2. Mark the sprint as complete
 * 3. Archive completed tickets "User Authentication Module" and "Real-Time Data Sync Service"
 * 4. Clone incomplete tickets "Search Functionality Upgrade" and "Mobile App Push Notifications"
 * 5. Move cloned tickets to "Q2 Planning Sprint"
 * 6. Return to boards view
 */
export async function verifier_58(
    initialState: AppState,
    currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
    console.log('🔄 Starting Verifier 58: Sprint Completion and Ticket Management Workflow');

    // Find the sprint "Q1 Feature Deployment Sprint" in the initial state
    const q1FeatureSprint = initialState.jiraState.sprints.find(
        (sprint: Sprint) => sprint.name === 'Q1 Feature Deployment Sprint'
    );

    if (!q1FeatureSprint) {
        console.error('❌ Sprint "Q1 Feature Deployment Sprint" not found in initial state');
        return {
            success: false,
            differenceReport: 'Sprint "Q1 Feature Deployment Sprint" not found in initial state',
        };
    }

    // Find the target sprint "Q2 Planning Sprint"
    const q2PlanningSprint = initialState.jiraState.sprints.find(
        (sprint: Sprint) => sprint.name === 'Q2 Planning Sprint'
    );

    if (!q2PlanningSprint) {
        console.error('❌ Sprint "Q2 Planning Sprint" not found in initial state');
        return {
            success: false,
            differenceReport: 'Sprint "Q2 Planning Sprint" not found in initial state',
        };
    }

    // Find the specific tickets mentioned in the requirements (they can be anywhere in the system)
    const userAuthModule = initialState.jiraState.tickets.find(
        (ticket: Ticket) => ticket.title === 'User Authentication Module'
    );
    const realTimeDataSync = initialState.jiraState.tickets.find(
        (ticket: Ticket) => ticket.title === 'Real-Time Data Sync Service'
    );
    const searchFunctionality = initialState.jiraState.tickets.find(
        (ticket: Ticket) => ticket.title === 'Search Functionality Upgrade'
    );
    const mobilePushNotifications = initialState.jiraState.tickets.find(
        (ticket: Ticket) => ticket.title === 'Mobile App Push Notifications'
    );

    // Check if all required tickets exist
    if (!userAuthModule || !realTimeDataSync || !searchFunctionality || !mobilePushNotifications) {
        const missingTickets = [];
        if (!userAuthModule) missingTickets.push('User Authentication Module');
        if (!realTimeDataSync) missingTickets.push('Real-Time Data Sync Service');
        if (!searchFunctionality) missingTickets.push('Search Functionality Upgrade');
        if (!mobilePushNotifications) missingTickets.push('Mobile App Push Notifications');

        console.error('❌ Some required tickets not found in the system:', missingTickets);
        return {
            success: false,
            differenceReport: `Required tickets not found in the system: ${missingTickets.join(', ')}`,
        };
    }

    // Get current user for operations
    const currentUser = initialState.jiraState.users[0];
    if (!currentUser) {
        console.error('❌ No current user found in initial state');
        return {
            success: false,
            differenceReport: 'No current user found in initial state',
        };
    }

    console.log('📋 Found required entities:', {
        q1Sprint: q1FeatureSprint.name,
        q2Sprint: q2PlanningSprint.name,
        completedTickets: [userAuthModule.title, realTimeDataSync.title],
        incompleteTickets: [searchFunctionality.title, mobilePushNotifications.title],
        currentUser: currentUser.name,
    });

    // Simulate the sequence of actions using reducer actions
    let state = { ...initialState };

    // Ensure proper access control setup by setting current project
    // This will trigger access control check with the fixed system
    const currentProject = initialState.uiState.currentProject || initialState.jiraState.projects[0];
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

    // Step 1: Mark the sprint "Q1 Feature Deployment Sprint" as complete
    console.log('🔄 Step 1: Marking sprint as complete...');
    state = appReducer(state, {
        type: 'COMPLETE_SPRINT',
        payload: q1FeatureSprint.id,
    });

    // Add toast for sprint completion (like the app does)
    const sprintCompleteToastId = `toast-${Date.now()}`;
    state = appReducer(state, {
        type: 'ADD_TOAST',
        payload: {
            id: sprintCompleteToastId,
            title: 'Sprint completed',
            description: `Sprint "${q1FeatureSprint.name}" has been completed successfully.`,
            open: true,
            variant: 'default',
        },
    });

    // Simulate toast delay (like the app does) (client-side only)
    if (typeof window !== 'undefined') {
        await new Promise(resolve => setTimeout(resolve, 1000));
    }

    // Dismiss the toast
    state = appReducer(state, {
        type: 'DISMISS_TOAST',
        payload: sprintCompleteToastId,
    });

    // Step 2: Archive completed tickets "User Authentication Module" and "Real-Time Data Sync Service"
    console.log('🔄 Step 2: Archiving completed tickets...');

    // Archive "User Authentication Module"
    console.log('📎 Archiving User Authentication Module...');

    // Add history item for archiving (like the app does)
    state = appReducer(state, {
        type: 'ADD_HISTORY_ITEM',
        payload: {
            author: currentUser,
            action: HistoryAction.ARCHIVE,
            field: 'archived',
            oldValue: 'false',
            newValue: 'true',
            ticket: userAuthModule,
        },
    });

    // Archive the ticket
    state = appReducer(state, {
        type: 'UPDATE_TICKET',
        payload: {
            ...userAuthModule,
            isArchived: true,
            updatedAt: new Date().toISOString(),
        },
    });

    // Archive "Real-Time Data Sync Service"
    console.log('📎 Archiving Real-Time Data Sync Service...');

    // Add history item for archiving
    state = appReducer(state, {
        type: 'ADD_HISTORY_ITEM',
        payload: {
            author: currentUser,
            action: HistoryAction.ARCHIVE,
            field: 'archived',
            oldValue: 'false',
            newValue: 'true',
            ticket: realTimeDataSync,
        },
    });

    // Archive the ticket
    state = appReducer(state, {
        type: 'UPDATE_TICKET',
        payload: {
            ...realTimeDataSync,
            isArchived: true,
            updatedAt: new Date().toISOString(),
        },
    });

    // Step 3: Clone incomplete tickets "Search Functionality Upgrade" and "Mobile App Push Notifications"
    console.log('🔄 Step 3: Cloning incomplete tickets...');

    // Clone "Search Functionality Upgrade"
    console.log('📋 Cloning Search Functionality Upgrade...');
    const clonedSearchTicketId = `T-${Math.floor(Math.random() * 10000)}`;
    const clonedSearchTicket: Ticket = {
        id: clonedSearchTicketId,
        title: `CLONE - ${searchFunctionality.title}`,
        description: searchFunctionality.description || '',
        type: searchFunctionality.type,
        status: StatusCategory.Todo, // Always start in backlog/todo
        priority: searchFunctionality.priority,
        reporter: currentUser,
        labels: searchFunctionality.labels || [],
        projectId: searchFunctionality.projectId,
        boardId: searchFunctionality.boardId,
        sprintId: undefined, // Clone to backlog, not in a sprint initially
        isArchived: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    // Add the cloned ticket to the state
    state = appReducer(state, {
        type: 'ADD_TICKET',
        payload: clonedSearchTicket,
    });

    // Clone "Mobile App Push Notifications"
    console.log('📋 Cloning Mobile App Push Notifications...');
    const clonedMobileTicketId = `T-${Math.floor(Math.random() * 10000)}`;
    const clonedMobileTicket: Ticket = {
        id: clonedMobileTicketId,
        title: `CLONE - ${mobilePushNotifications.title}`,
        description: mobilePushNotifications.description || '',
        type: mobilePushNotifications.type,
        status: StatusCategory.Todo, // Always start in backlog/todo
        priority: mobilePushNotifications.priority,
        reporter: currentUser,
        labels: mobilePushNotifications.labels || [],
        projectId: mobilePushNotifications.projectId,
        boardId: mobilePushNotifications.boardId,
        sprintId: undefined, // Clone to backlog, not in a sprint initially
        isArchived: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    // Add the cloned ticket to the state
    state = appReducer(state, {
        type: 'ADD_TICKET',
        payload: clonedMobileTicket,
    });

    // Create linked work item relationships (exactly like the app does)
    console.log('🔄 Creating linked work items for cloned tickets...');

    // For Search Functionality Upgrade
    const searchCloneToOriginalLink = {
        id: `link-${Math.floor(Math.random() * 10000)}`,
        sourceTicketId: clonedSearchTicketId,
        targetTicketId: searchFunctionality.id,
        type: IssueLinkType.Clones,
        comment: 'Cloned from',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    const searchOriginalToCloneLink = {
        id: `link-${Math.floor(Math.random() * 10000)}`,
        sourceTicketId: searchFunctionality.id,
        targetTicketId: clonedSearchTicketId,
        type: IssueLinkType.IsClonedBy,
        comment: 'Is cloned by',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    // Update both tickets with linked work items
    const updatedSearchCloneTicket = {
        ...clonedSearchTicket,
        linkedWorkItems: [searchCloneToOriginalLink]
    };

    const existingSearchLinks = searchFunctionality.linkedWorkItems || [];
    const updatedSearchOriginalTicket = {
        ...searchFunctionality,
        linkedWorkItems: [...existingSearchLinks, searchOriginalToCloneLink]
    };

    // Update both tickets
    state = appReducer(state, {
        type: 'UPDATE_TICKET',
        payload: updatedSearchCloneTicket,
    });
    state = appReducer(state, {
        type: 'UPDATE_TICKET',
        payload: updatedSearchOriginalTicket,
    });

    // For Mobile App Push Notifications
    const mobileCloneToOriginalLink = {
        id: `link-${Math.floor(Math.random() * 10000)}`,
        sourceTicketId: clonedMobileTicketId,
        targetTicketId: mobilePushNotifications.id,
        type: IssueLinkType.Clones,
        comment: 'Cloned from',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    const mobileOriginalToCloneLink = {
        id: `link-${Math.floor(Math.random() * 10000)}`,
        sourceTicketId: mobilePushNotifications.id,
        targetTicketId: clonedMobileTicketId,
        type: IssueLinkType.IsClonedBy,
        comment: 'Is cloned by',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    // Update both tickets with linked work items
    const updatedMobileCloneTicket = {
        ...clonedMobileTicket,
        linkedWorkItems: [mobileCloneToOriginalLink]
    };

    const existingMobileLinks = mobilePushNotifications.linkedWorkItems || [];
    const updatedMobileOriginalTicket = {
        ...mobilePushNotifications,
        linkedWorkItems: [...existingMobileLinks, mobileOriginalToCloneLink]
    };

    // Update both tickets
    state = appReducer(state, {
        type: 'UPDATE_TICKET',
        payload: updatedMobileCloneTicket,
    });
    state = appReducer(state, {
        type: 'UPDATE_TICKET',
        payload: updatedMobileOriginalTicket,
    });

    // Show success toast for cloning (like the app does)
    const cloneToastId = `toast-${Date.now()}`;
    state = appReducer(state, {
        type: 'ADD_TOAST',
        payload: {
            id: cloneToastId,
            title: 'Work item cloned',
            description: `${clonedSearchTicket.id} has been created as a clone of ${searchFunctionality.id}`,
            open: true,
        },
    });

    // Simulate toast delay (like the app does) (client-side only)
    if (typeof window !== 'undefined') {
        await new Promise(resolve => setTimeout(resolve, 1000));
    }

    // Dismiss the toast
    state = appReducer(state, {
        type: 'DISMISS_TOAST',
        payload: cloneToastId,
    });

    // Step 4: Move cloned tickets to "Q2 Planning Sprint"
    console.log('🔄 Step 4: Moving cloned tickets to Q2 Planning Sprint...');

    // Move cloned Search Functionality ticket to Q2 Planning Sprint
    state = appReducer(state, {
        type: 'MOVE_TICKET_TO_SPRINT',
        payload: {
            ticketId: clonedSearchTicketId,
            sprintId: q2PlanningSprint.id,
        },
    });

    // Move cloned Mobile Push Notifications ticket to Q2 Planning Sprint
    state = appReducer(state, {
        type: 'MOVE_TICKET_TO_SPRINT',
        payload: {
            ticketId: clonedMobileTicketId,
            sprintId: q2PlanningSprint.id,
        },
    });

    // Step 5: Return to boards view (close any open modals)
    console.log('🔄 Step 5: Returning to boards view...');

    state = {
        jiraState: {
            ...state.jiraState,
            history: currentState.jiraState.history,
        },
        uiState: currentState.uiState
    };

    // Get final state for logging
    const finalQ1Sprint = state.jiraState.sprints.find(s => s.id === q1FeatureSprint.id);
    const finalQ2Sprint = state.jiraState.sprints.find(s => s.id === q2PlanningSprint.id);
    const archivedTickets = state.jiraState.tickets.filter(t => t.isArchived);
    const clonedTickets = state.jiraState.tickets.filter(t =>
        t.id === clonedSearchTicketId || t.id === clonedMobileTicketId
    );

    console.log('📊 Final state:', {
        q1SprintStatus: finalQ1Sprint?.status,
        q2SprintTicketCount: finalQ2Sprint?.tickets?.length || 0,
        archivedTicketsCount: archivedTickets.length,
        clonedTicketsCount: clonedTickets.length,
        clonedTicketsInQ2Sprint: clonedTickets.filter(t => t.sprintId === q2PlanningSprint.id).length,
    });

    console.log('🔍 Starting state comparison...');

    // Compare the resulting state with the current state
    // Compare the states using deepCompareComprehensive to normalize timestamps including endDate
    // This preserves business values while normalizing dynamic IDs and timestamps
    const [matching, report] = deepCompareComprehensive(state, currentState);

    if (!matching) {
        console.log('❌ States do not match. Difference report:');
        console.log(report);
    } else {
        console.log('✅ States match successfully! Sprint completion workflow completed correctly.');
    }

    return {
        success: matching,
        differenceReport: matching ? undefined : report,
    };
}

export const description = 'For the sprint "Q1 Feature Deployment Sprint", mark the sprint complete. Archive the completed tickets "User Authentication Module" and "Real-Time Data Sync Service". Clone the incomplete tickets "Search Functionality Upgrade" and "Mobile App Push Notifications", and move the cloned versions into the upcoming sprint "Q2 Planning Sprint".';
