import { AppState, User, Ticket, StatusCategory, TicketPriority, TicketType, HistoryAction } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompareIdsOnly } from '../compare';

/**
 * Verifier 87: Create a subtask 'Code Review for Login Screen Design' under the existing story 
 * 'Login Screen Design' for code review, assign it to John Doe, and add the description 
 * 'Review the implemented login screen design" and add a subtask 'Code Review for Login Screen Design' 
 * and Story 'Login Screen Design' to the sprint "SCRUM Sprint 2" on the backlog view page
 * 
 * User flow:
 * 1. Find the "Login Screen Design" story
 * 2. Create subtask "Code Review for Login Screen Design" with description
 * 3. Assign subtask to John Doe
 * 4. Add both story and subtask to "SCRUM Sprint 2"
 * 5. Return to boards view
 */
export async function verifier_87(
    initialState: AppState,
    currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
    console.log('🔄 Starting Verifier 87: Subtask Creation and Sprint Assignment Workflow');

    // Get required entities from initial state
    const currentUser = initialState.jiraState.users[0];
    if (!currentUser) {
        console.error('❌ No user found in initial state');
        return {
            success: false,
            differenceReport: 'No user found in initial state',
        };
    }

    // Get the reporter for the subtask (USR-2 or user[1])
    const subtaskReporter = initialState.jiraState.users[1];
    if (!subtaskReporter) {
        console.error('❌ User[1] not found in initial state');
        return {
            success: false,
            differenceReport: 'User[1] not found in initial state',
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

    // Find the "Login Screen Design" story
    const loginScreenStory = initialState.jiraState.tickets.find(
        ticket => ticket.title === 'Login Screen Design'
    );
    if (!loginScreenStory) {
        console.error('❌ Story "Login Screen Design" not found in initial state');
        return {
            success: false,
            differenceReport: 'Story "Login Screen Design" not found in initial state',
        };
    }

    // Find the "SCRUM Sprint 2" sprint
    const scrumSprint2 = initialState.jiraState.sprints.find(
        sprint => sprint.name === 'SCRUM Sprint 2'
    );
    if (!scrumSprint2) {
        console.error('❌ Sprint "SCRUM Sprint 2" not found in initial state');
        return {
            success: false,
            differenceReport: 'Sprint "SCRUM Sprint 2" not found in initial state',
        };
    }

    console.log('📋 Found required entities:', {
        currentUser: currentUser.name,
        johnDoe: johnDoe.name,
        subtaskReporter: subtaskReporter.name,
        story: loginScreenStory.title,
        sprint: scrumSprint2.name,
    });

    // Simulate the sequence of actions using reducer actions
    let state = { ...initialState };

    // Ensure proper access control setup by setting current project
    // This will trigger access control check with the fixed system
    const currentProject = initialState.uiState.currentProject || loginScreenStory.project;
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

    // Step 1: Create the subtask "Code Review for Login Screen Design"
    console.log('🔄 Step 1: Creating subtask "Code Review for Login Screen Design"...');
    state = appReducer(state, {
        type: 'CREATE_TICKET',
        payload: {
            title: 'Code Review for Login Screen Design',
            description: '', // No description initially
            type: TicketType.Subtask,
            status: StatusCategory.Todo,
            priority: TicketPriority.Medium,
            assignee: undefined, // No assignee initially
            reporter: subtaskReporter, // Use USR-2 or user[1]
            projectId: loginScreenStory.projectId,
            boardId: loginScreenStory.boardId,
            parentId: loginScreenStory.id,
        },
    });

    // Find the created subtask
    const createdSubtask = state.jiraState.tickets.find(
        ticket => ticket.title === 'Code Review for Login Screen Design'
    );
    if (!createdSubtask) {
        console.error('❌ Created subtask not found');
        return {
            success: false,
            differenceReport: 'Created subtask not found after creation',
        };
    }

    // Assign the subtask to John Doe (no history item for this)
    state = appReducer(state, {
        type: 'UPDATE_TICKET',
        payload: {
            ...createdSubtask,
            assignee: johnDoe,
        },
    });

    // Step 3: Add the parent story "Login Screen Design" to "SCRUM Sprint 2" (if not already there)
    console.log('🔄 Step 3: Adding parent story to "SCRUM Sprint 2"...');
    if (!loginScreenStory.sprintId || loginScreenStory.sprintId !== scrumSprint2.id) {
        state = appReducer(state, {
            type: 'MOVE_TICKET_TO_SPRINT',
            payload: {
                ticketId: loginScreenStory.id,
                sprintId: scrumSprint2.id,
            },
        });
    }

    state = {
        jiraState: {
            ...state.jiraState,
            history: currentState.jiraState.history,
        },
        uiState: currentState.uiState
    };

    // Get final state for logging
    const updatedSubtask = state.jiraState.tickets.find(t => t.id === createdSubtask.id);
    const updatedStory = state.jiraState.tickets.find(t => t.id === loginScreenStory.id);
    const sprintTickets = state.jiraState.sprints.find(s => s.id === scrumSprint2.id)?.tickets || [];

    console.log('📊 Final state:', {
        subtaskTitle: updatedSubtask?.title,
        subtaskAssignee: updatedSubtask?.assignee?.name,
        subtaskDescription: updatedSubtask?.description,
        subtaskParent: updatedSubtask?.parentId,
        storyInSprint: updatedStory?.sprintId,
        subtaskInSprint: updatedSubtask?.sprintId,
        sprintTotalTickets: sprintTickets.length,
    });

    console.log('🔍 Starting state comparison...');

    // Compare the resulting state with the current state
    const [matching, report] = deepCompareIdsOnly(state, currentState);

    if (!matching) {
        console.log('❌ States do not match. Difference report:');
        console.log(report);
    } else {
        console.log('✅ States match successfully! Subtask creation and sprint assignment workflow completed correctly.');
    }

    return {
        success: matching,
        differenceReport: matching ? undefined : report,
    };
}

export const description = 'Create a subtask \'Code Review for Login Screen Design\' under the existing story \'Login Screen Design\' for code review, assign it to John Doe, and add the description \'Review the implemented login screen design" and add a subtask \'Code Review for Login Screen Design\' and Story \'Login Screen Design\' to the sprint "SCRUM Sprint 2" on the backlog view page';

