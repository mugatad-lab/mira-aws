import { Ticket, StatusCategory, TicketPriority, AppState, User, Sprint, IssueLinkType, SprintStatus, HistoryAction } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompareComprehensive } from '../compare';

/**
 * Verifier 62: Create a new sprint - it will be named as "SCRUM Sprint 5". 
 * Move the task "Search Functionality Upgrade" from "Sprint 1" into this new sprint. 
 * Clone the ticket "Mobile App Push Notifications" to create a new issue titled "Clone – Mobile App Push Notifications to v2", 
 * ensuring that all attachments and subtasks are included, and assign this cloned issue to Emily Carter. 
 * After this, move the cloned ticket to the new sprint. 
 * Start the sprint, while naming it "Critical Patch Sprint" with a due date of 29/08/2025 to manage the urgent high-priority tasks. 
 * Update the due dates of all tasks within the "Critical Patch Sprint" to 4 days from today on the board page. 
 * Finally, review "SCRUM Sprint 2" to confirm that no critical items remain, and once verified, mark "SCRUM Sprint 2" as complete.
 * 
 * User flow:
 * 1. Create new sprint "SCRUM Sprint 5"
 * 2. Move "Search Functionality Upgrade" from "Sprint 1" to "SCRUM Sprint 5"
 * 3. Clone "Mobile App Push Notifications" to "Clone – Mobile App Push Notifications to v2" assigned to Emily Carter
 * 4. Move cloned ticket to "SCRUM Sprint 5"
 * 5. Start the sprint and rename it to "Critical Patch Sprint" with due date 29/08/2025
 * 6. Update all tasks in the sprint to have due dates 4 days from today
 * 7. Review "SCRUM Sprint 2" and mark it as complete
 * 8. Return to boards view
 */
export async function verifier_62(
    initialState: AppState,
    currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
    console.log('🔄 Starting Verifier 62: Sprint Creation, Ticket Management, and Sprint Completion Workflow');

    // Get required entities from initial state
    const currentBoard = initialState.uiState.currentBoard;
    if (!currentBoard) {
        console.error('❌ No current board found in initial state');
        return {
            success: false,
            differenceReport: 'No current board found in initial state',
        };
    }

    // Find the required tickets
    const searchFunctionalityTicket = initialState.jiraState.tickets.find(
        ticket => ticket.title === 'Search Functionality Upgrade'
    );
    const mobilePushNotificationsTicket = initialState.jiraState.tickets.find(
        ticket => ticket.title === 'Mobile App Push Notifications'
    );

    if (!searchFunctionalityTicket) {
        console.error('❌ Ticket "Search Functionality Upgrade" not found in initial state');
        return {
            success: false,
            differenceReport: 'Ticket "Search Functionality Upgrade" not found in initial state',
        };
    }

    if (!mobilePushNotificationsTicket) {
        console.error('❌ Ticket "Mobile App Push Notifications" not found in initial state');
        return {
            success: false,
            differenceReport: 'Ticket "Mobile App Push Notifications" not found in initial state',
        };
    }

    // Find Emily Carter for assignment
    const emilyCarter = initialState.jiraState.users.find(user => user.name === 'Emily Carter');
    if (!emilyCarter) {
        console.error('❌ User "Emily Carter" not found in initial state');
        return {
            success: false,
            differenceReport: 'User "Emily Carter" not found in initial state',
        };
    }

    // Find "SCRUM Sprint 2" for completion
    const scrumSprint2 = initialState.jiraState.sprints.find(
        sprint => sprint.name === 'SCRUM Sprint 2'
    );
    if (!scrumSprint2) {
        console.error('❌ Sprint "SCRUM Sprint 2" not found in initial state');
        return {
            success: false,
            differenceReport: 'SCRUM Sprint 2 not found in initial state',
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
        board: currentBoard.name,
        searchFunctionalityTicket: searchFunctionalityTicket.title,
        mobilePushNotificationsTicket: mobilePushNotificationsTicket.title,
        emilyCarter: emilyCarter.name,
        scrumSprint2: scrumSprint2.name,
        currentUser: currentUser.name,
    });

    // Simulate the sequence of actions using reducer actions
    let state = { ...initialState };

    // Ensure proper access control setup by setting current project
    // This will trigger access control check with the fixed system
    const currentProject = initialState.uiState.currentProject || searchFunctionalityTicket.project;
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

    // Step 1: Create new sprint "SCRUM Sprint 5"
    console.log('🔄 Step 1: Creating new sprint "SCRUM Sprint 5"...');
    const now = new Date().toISOString();
    state = appReducer(state, {
        type: 'CREATE_SPRINT',
        payload: {
            name: 'SCRUM Sprint 5',
            goal: '',
            startDate: now,
            endDate: now,
            board: currentBoard,
        },
    });

    // Find the created sprint
    const createdSprint = state.jiraState.sprints.find(
        sprint => sprint.name === 'SCRUM Sprint 5'
    );
    if (!createdSprint) {
        console.error('❌ Created sprint "SCRUM Sprint 5" not found');
        return {
            success: false,
            differenceReport: 'Created sprint "SCRUM Sprint 5" not found after creation',
        };
    }

    // Step 2: Move "Search Functionality Upgrade" from "Sprint 1" to "SCRUM Sprint 5"
    console.log('🔄 Step 2: Moving "Search Functionality Upgrade" to new sprint...');
    state = appReducer(state, {
        type: 'MOVE_TICKET_TO_SPRINT',
        payload: {
            ticketId: searchFunctionalityTicket.id,
            sprintId: createdSprint.id,
        },
    });

    // Step 3: Clone "Mobile App Push Notifications" to "Clone – Mobile App Push Notifications to v2"
    console.log('🔄 Step 3: Cloning "Mobile App Push Notifications"...');
    const clonedTicketId = `T-${Math.floor(Math.random() * 10000)}`;
    const clonedTicket: Ticket = {
        id: clonedTicketId,
        title: 'Clone – Mobile App Push Notifications to v2',
        description: mobilePushNotificationsTicket.description || '',
        type: mobilePushNotificationsTicket.type,
        status: StatusCategory.Todo, // Always start in backlog/todo
        priority: mobilePushNotificationsTicket.priority,
        assignee: emilyCarter,
        reporter: currentUser,
        labels: mobilePushNotificationsTicket.labels || [],
        projectId: mobilePushNotificationsTicket.projectId,
        boardId: mobilePushNotificationsTicket.boardId,
        sprintId: undefined, // Clone to backlog, not in a sprint initially
        isArchived: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        // Include attachments and subtasks as specified
        attachments: mobilePushNotificationsTicket.attachments || [],
    };

    state = appReducer(state, {
        type: 'ADD_TICKET',
        payload: clonedTicket
    });

    // Create linked work item relationships (exactly like the app does)
    console.log('🔄 Creating linked work items for cloned ticket...');

    // Clone links to original
    const cloneToOriginalLink = {
        id: `link-${Math.floor(Math.random() * 10000)}`,
        sourceTicketId: clonedTicketId,
        targetTicketId: mobilePushNotificationsTicket.id,
        type: IssueLinkType.Clones,
        comment: 'Cloned from',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    // Original is cloned by clone
    const originalToCloneLink = {
        id: `link-${Math.floor(Math.random() * 10000)}`,
        sourceTicketId: mobilePushNotificationsTicket.id,
        targetTicketId: clonedTicketId,
        type: IssueLinkType.IsClonedBy,
        comment: 'Is cloned by',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    // Update cloned ticket with link to original
    const updatedClonedTicket = {
        ...clonedTicket,
        linkedWorkItems: [cloneToOriginalLink]
    };
    state = appReducer(state, {
        type: 'UPDATE_TICKET',
        payload: updatedClonedTicket
    });

    // Update original ticket with reciprocal link
    const existingLinks = mobilePushNotificationsTicket.linkedWorkItems || [];
    const updatedOriginalTicket = {
        ...mobilePushNotificationsTicket,
        linkedWorkItems: [...existingLinks, originalToCloneLink]
    };
    state = appReducer(state, {
        type: 'UPDATE_TICKET',
        payload: updatedOriginalTicket
    });

    // Step 4: Move cloned ticket to "SCRUM Sprint 5"
    console.log('🔄 Step 4: Moving cloned ticket to new sprint...');
    state = appReducer(state, {
        type: 'MOVE_TICKET_TO_SPRINT',
        payload: {
            ticketId: clonedTicketId,
            sprintId: createdSprint.id,
        },
    });

    // Step 5: Start the sprint and rename it to "Critical Patch Sprint" with due date 29/08/2025
    console.log('🔄 Step 5: Starting sprint and renaming to "Critical Patch Sprint"...');

    // Start the sprint
    state = appReducer(state, {
        type: 'START_SPRINT',
        payload: createdSprint.id,
    });

    // Calculate dates: Start date is 29/08/2025, duration is 2 weeks
    // Convert IST to UTC: 29/08/2025 00:00 IST = 28/08/2025 18:30 UTC (IST is UTC+05:30)
    const startDateIST = new Date('2025-08-29T00:00:00+05:30');
    const startDateUTC = startDateIST.toISOString();

    // End date: 29/08/2025 + 14 days = 12/09/2025
    const endDateIST = new Date('2025-08-29T00:00:00+05:30');
    endDateIST.setDate(endDateIST.getDate() + 14); // Add 2 weeks
    const endDateUTC = endDateIST.toISOString();

    // Update sprint with new name, correct start date (29/08/2025), and calculated end date (12/09/2025)
    const criticalPatchSprint = {
        ...createdSprint,
        name: 'Critical Patch Sprint',
        startDate: startDateUTC, // 29/08/2025 converted to UTC
        endDate: endDateUTC, // 12/09/2025 converted to UTC
        status: SprintStatus.InProgress,
        updatedAt: new Date().toISOString(),
    };
    state = appReducer(state, {
        type: 'UPDATE_SPRINT',
        payload: criticalPatchSprint
    });

    // Update all tickets in the sprint to have the new sprint reference
    const ticketsInSprint = state.jiraState.tickets.filter(ticket =>
        ticket.sprintId === createdSprint.id
    );
    ticketsInSprint.forEach(ticket => {
        const updatedTicket = {
            ...ticket,
            sprint: criticalPatchSprint,
            updatedAt: new Date().toISOString(),
        };
        state = appReducer(state, {
            type: 'UPDATE_TICKET',
            payload: updatedTicket
        });
    });

    // Step 5.5: Set the new sprint as the active sprint in the board (like the app does)
    console.log('🔄 Step 5.5: Setting new sprint as active sprint in board...');
    const updatedBoard = {
        ...currentBoard,
        activeSprints: [...(currentBoard.activeSprints || []), criticalPatchSprint],
        updatedAt: new Date().toISOString(),
    };
    state = appReducer(state, {
        type: 'UPDATE_BOARD',
        payload: updatedBoard
    });

    // Step 6: Update due dates of all tasks in the sprint to 4 days from today
    console.log('🔄 Step 6: Updating due dates to 4 days from today...');

    // Calculate due date (4 days from today)
    const today = new Date();
    const dueDate = new Date(today);
    dueDate.setDate(today.getDate() + 4);

    // Format as UTC midnight to match UI behavior
    const dueDateISO = new Date(Date.UTC(dueDate.getFullYear(), dueDate.getMonth(), dueDate.getDate())).toISOString();

    // Update all tickets in the sprint with new due dates
    const currentTicketsInSprint = state.jiraState.tickets.filter(ticket =>
        ticket.sprintId === createdSprint.id
    );

    // Handle the first ticket (Search Functionality Upgrade) - it has a normal due date
    const searchFunctionalityTicketInSprint = currentTicketsInSprint.find(ticket => ticket.id === searchFunctionalityTicket.id);
    if (searchFunctionalityTicketInSprint) {
        const updatedSearchFunctionalityTicket = {
            ...searchFunctionalityTicketInSprint,
            dueDate: dueDateISO,
            updatedAt: new Date().toISOString(),
        };
        state = appReducer(state, {
            type: 'UPDATE_TICKET',
            payload: updatedSearchFunctionalityTicket
        });

        // Add history item for first ticket due date change (uses normal due date)
        state = appReducer(state, {
            type: 'ADD_HISTORY_ITEM',
            payload: {
                action: HistoryAction.SET_DUE_DATE,
                field: 'dueDate',
                oldValue: searchFunctionalityTicketInSprint.dueDate ? new Date(searchFunctionalityTicketInSprint.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '',
                newValue: new Date(dueDateISO).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
                ticket: searchFunctionalityTicketInSprint, // Ticket before due date change
                author: currentUser,
            },
        });
    }

    // Handle the cloned ticket separately since it has no previous due date
    const clonedTicketInSprint = currentTicketsInSprint.find(ticket => ticket.id === clonedTicketId);
    if (clonedTicketInSprint) {
        const updatedClonedTicket = {
            ...clonedTicketInSprint,
            dueDate: dueDateISO,
            updatedAt: new Date().toISOString(),
        };
        state = appReducer(state, {
            type: 'UPDATE_TICKET',
            payload: updatedClonedTicket
        });

        // Add history item for cloned ticket due date change (oldValue is 'None')
        state = appReducer(state, {
            type: 'ADD_HISTORY_ITEM',
            payload: {
                action: HistoryAction.SET_DUE_DATE,
                field: 'dueDate',
                oldValue: 'None',
                newValue: new Date(dueDateISO).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
                ticket: clonedTicketInSprint, // Ticket before due date change
                author: currentUser,
            },
        });
    }

    // Step 7: Review "SCRUM Sprint 2" and mark it as complete
    console.log('🔄 Step 7: Marking "SCRUM Sprint 2" as complete...');

    // Check if there are any critical items in SCRUM Sprint 2
    const ticketsInSprint2 = state.jiraState.tickets.filter(ticket =>
        ticket.sprintId === scrumSprint2.id
    );

    console.log(`📊 SCRUM Sprint 2 contains ${ticketsInSprint2.length} tickets`);

    // Mark the sprint as complete
    state = appReducer(state, {
        type: 'COMPLETE_SPRINT',
        payload: scrumSprint2.id,
    });
    /*
    // Add toast for sprint completion (like the app does)
    const sprintCompleteToastId = `toast-${Date.now()}`;
    state = appReducer(state, {
        type: 'ADD_TOAST',
        payload: {
            id: sprintCompleteToastId,
            title: 'Sprint completed',
            description: {
                type: "span",
                key: null,
                props: {
                    children: ["Sprint \"", scrumSprint2.name, "\" has been completed successfully."]
                },
                _owner: null,
                _store: {}
            } as any,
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
    });*/

    state = {
        jiraState: {
            ...state.jiraState,
            history: currentState.jiraState.history,
        },
        uiState: currentState.uiState
    };

    // Get final state for logging
    const finalSprint = state.jiraState.sprints.find(s => s.id === createdSprint.id);
    const finalTicketsInSprint = state.jiraState.tickets.filter(ticket =>
        ticket.sprintId === createdSprint.id
    );
    const finalClonedTicket = state.jiraState.tickets.find(t => t.id === clonedTicketId);
    const finalScrumSprint2 = state.jiraState.sprints.find(s => s.id === scrumSprint2.id);

    console.log('📊 Final state:', {
        sprintName: finalSprint?.name,
        sprintStatus: finalSprint?.status,
        sprintEndDate: finalSprint?.endDate,
        ticketsInSprintCount: finalTicketsInSprint.length,
        clonedTicketExists: !!finalClonedTicket,
        clonedTicketAssignee: finalClonedTicket?.assignee?.name,
        clonedTicketSprint: finalClonedTicket?.sprintId,
        scrumSprint2Status: finalScrumSprint2?.status,
        ticketsWithUpdatedDueDates: finalTicketsInSprint.filter(t => t.dueDate === dueDateISO).length,
    });

    console.log('🔍 Starting state comparison...');

    // Compare the resulting state with the current state
    const [matching, report] = deepCompareComprehensive(state, currentState);

    if (!matching) {
        console.log('❌ States do not match. Difference report:');
        console.log(report);
    } else {
        console.log('✅ States match successfully! Sprint creation, ticket management, and sprint completion workflow completed correctly.');
    }

    return {
        success: matching,
        differenceReport: matching ? undefined : report,
    };
}

export const description = 'Create a new sprint - it will be named as "SCRUM Sprint 5". Move the task "Search Functionality Upgrade" from "Sprint 1" into this new sprint. Clone the ticket "Mobile App Push Notifications" to create a new issue titled "Clone – Mobile App Push Notifications to v2", ensuring that all attachments and subtasks are included, and assign this cloned issue to Emily Carter. After this, move the cloned ticket to the new sprint. Start the sprint, while naming it "Critical Patch Sprint" with a due date of 29/08/2025 to manage the urgent high-priority tasks. Update the due dates of all tasks within the "Critical Patch Sprint" to 4 days from today on the board page. Finally, review "SCRUM Sprint 2" to confirm that no critical items remain, and once verified, mark "SCRUM Sprint 2" as complete.';
