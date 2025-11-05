import { Ticket, StatusCategory, TicketPriority, AppState, User, Team, Project, Board, HistoryAction } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompareIdsOnly } from '../compare';

/**
 * Verifier 60: Create a new team named Data Integrators for a cross-project analytics initiative. 
 * Add two members, Emily Carter and Liam Johnson, who currently work in different projects. 
 * Assign the team to three high-priority tickets: Implement user authentication and Login page design to Emily Carter, 
 * and Design OTP Screen to Liam Johnson. Tag the team in a comment "@Data Integrators" on each of these tickets 
 * to notify them of the change.
 * 
 * User flow:
 * 1. Create a new team "Data Integrators" with Emily Carter and Liam Johnson as members
 * 2. Assign existing high-priority tickets to team members
 * 3. Add comments with team mentions "@Data Integrators" to each ticket
 * 4. Return to boards view
 */
export async function verifier_60(
    initialState: AppState,
    currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
    console.log('🔄 Starting Verifier 60: Create Team and Assign Existing High-Priority Tickets Workflow');

    // Get required entities from initial state
    const firstUser = initialState.jiraState.users[0];
    if (!firstUser) {
        console.error('❌ No user found in initial state');
        return {
            success: false,
            differenceReport: 'No user found in initial state',
        };
    }

    const currentProject = initialState.uiState.currentProject;
    const currentBoard = initialState.uiState.currentBoard;
    if (!currentProject || !currentBoard) {
        console.error('❌ No current project or board found in initial state');
        return {
            success: false,
            differenceReport: 'No current project or board found in initial state',
        };
    }

    // Find Emily Carter and Liam Johnson from existing users
    const emilyCarter = initialState.jiraState.users.find(user => user.name === 'Emily Carter');
    const liamJohnson = initialState.jiraState.users.find(user => user.name === 'Liam Johnson');

    if (!emilyCarter || !liamJohnson) {
        console.error('❌ Required team members not found in initial state');
        return {
            success: false,
            differenceReport: 'Required team members not found in initial state',
        };
    }

    // Find existing high-priority tickets
    const authTicket = initialState.jiraState.tickets.find(t => t.title === 'Implement user authentication');
    const loginTicket = initialState.jiraState.tickets.find(t => t.title === 'Login page design');
    const otpTicket = initialState.jiraState.tickets.find(t => t.title === 'Design OTP Screen');

    if (!authTicket || !loginTicket || !otpTicket) {
        console.error('❌ Required existing tickets not found in initial state');
        return {
            success: false,
            differenceReport: 'Required existing tickets not found in initial state',
        };
    }

    console.log('📋 Found required entities:', {
        user: firstUser.name,
        project: currentProject.name,
        board: currentBoard.name,
        emilyCarter: emilyCarter.name,
        liamJohnson: liamJohnson.name,
        authTicket: authTicket.title,
        loginTicket: loginTicket.title,
        otpTicket: otpTicket.title,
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

    // Step 1: Create the team "Data Integrators"
    console.log('🔄 Step 1: Creating team "Data Integrators"...');

    // Open the create team modal (UI parity)
    state = appReducer(state, {
        type: 'SET_MODAL_OPEN',
        payload: { modal: 'createTeam', isOpen: true },
    });

    // Create the team with Emily Carter and Liam Johnson as members
    state = appReducer(state, {
        type: 'CREATE_TEAM',
        payload: {
            name: 'Data Integrators',
            description: '',
            members: [emilyCarter, liamJohnson],
        },
    });

    // Find the created team
    const createdTeam = state.jiraState.teams.find(
        team => team.name === 'Data Integrators'
    );
    if (!createdTeam) {
        console.error('❌ Created team not found');
        return {
            success: false,
            differenceReport: 'Created team not found after creation',
        };
    }

    // Close the create team modal
    state = appReducer(state, {
        type: 'SET_MODAL_OPEN',
        payload: { modal: 'createTeam', isOpen: false },
    });

    // Step 2: Assign existing high-priority tickets to team members
    console.log('🔄 Step 2: Assigning existing high-priority tickets to team members...');

    // Assign "Implement user authentication" to Emily Carter
    console.log('📋 Assigning "Implement user authentication" to Emily Carter...');
    const updatedAuthTicket = {
        ...authTicket,
        assignee: emilyCarter,
        updatedAt: new Date().toISOString(),
    };
    state = appReducer(state, {
        type: 'UPDATE_TICKET',
        payload: updatedAuthTicket
    });

    // Add history item for assignment
    state = appReducer(state, {
        type: 'ADD_HISTORY_ITEM',
        payload: {
            action: HistoryAction.ASSIGN,
            field: 'assignee',
            oldValue: authTicket.assignee?.name || '',
            newValue: emilyCarter.name,
            ticket: authTicket, // Ticket before assignment
            author: firstUser,
        },
    });

    // Assign "Login page design" to Emily Carter
    console.log('📋 Assigning "Login page design" to Emily Carter...');
    const updatedLoginTicket = {
        ...loginTicket,
        assignee: emilyCarter,
        updatedAt: new Date().toISOString(),
    };
    state = appReducer(state, {
        type: 'UPDATE_TICKET',
        payload: updatedLoginTicket
    });

    // Add history item for assignment
    state = appReducer(state, {
        type: 'ADD_HISTORY_ITEM',
        payload: {
            action: HistoryAction.ASSIGN,
            field: 'assignee',
            oldValue: loginTicket.assignee?.name || '',
            newValue: emilyCarter.name,
            ticket: loginTicket, // Ticket before assignment
            author: firstUser,
        },
    });

    // Assign "Design OTP Screen" to Liam Johnson
    console.log('📋 Assigning "Design OTP Screen" to Liam Johnson...');
    const updatedOtpTicket = {
        ...otpTicket,
        assignee: liamJohnson,
        updatedAt: new Date().toISOString(),
    };
    state = appReducer(state, {
        type: 'UPDATE_TICKET',
        payload: updatedOtpTicket
    });

    // Add history item for assignment
    state = appReducer(state, {
        type: 'ADD_HISTORY_ITEM',
        payload: {
            action: HistoryAction.ASSIGN,
            field: 'assignee',
            oldValue: otpTicket.assignee?.name || '',
            newValue: liamJohnson.name,
            ticket: otpTicket, // Ticket before assignment
            author: firstUser,
        },
    });

    // Step 3: Add comments with team mentions "@Data Integrators" to each ticket
    console.log('🔄 Step 3: Adding comments with team mentions to each ticket...');

    // Get the updated tickets from current state
    const currentAuthTicket = state.jiraState.tickets.find(t => t.id === authTicket.id);
    const currentLoginTicket = state.jiraState.tickets.find(t => t.id === loginTicket.id);
    const currentOtpTicket = state.jiraState.tickets.find(t => t.id === otpTicket.id);

    if (!currentAuthTicket || !currentLoginTicket || !currentOtpTicket) {
        console.error('❌ Updated tickets not found in current state');
        return {
            success: false,
            differenceReport: 'Updated tickets not found in current state',
        };
    }

    // Add comment to "Implement user authentication" ticket
    console.log('📝 Adding comment to Implement user authentication ticket...');
    state = appReducer(state, {
        type: 'CREATE_COMMENT',
        payload: {
            content: '@Data Integrators',
            author: firstUser,
            ticket: currentAuthTicket,
        },
    });

    // Add history item for comment addition
    state = appReducer(state, {
        type: 'ADD_HISTORY_ITEM',
        payload: {
            action: HistoryAction.COMMENT,
            field: 'comment',
            oldValue: '',
            newValue: 'added a comment',
            ticket: currentAuthTicket, // Ticket before comment was added
            author: firstUser,
        },
    });

    // Add comment to "Login page design" ticket
    console.log('📝 Adding comment to Login page design ticket...');
    state = appReducer(state, {
        type: 'CREATE_COMMENT',
        payload: {
            content: '@Data Integrators',
            author: firstUser,
            ticket: currentLoginTicket,
        },
    });

    // Add history item for comment addition
    state = appReducer(state, {
        type: 'ADD_HISTORY_ITEM',
        payload: {
            action: HistoryAction.COMMENT,
            field: 'comment',
            oldValue: '',
            newValue: 'added a comment',
            ticket: currentLoginTicket, // Ticket before comment was added
            author: firstUser,
        },
    });

    // Add comment to "Design OTP Screen" ticket
    console.log('📝 Adding comment to Design OTP Screen ticket...');
    state = appReducer(state, {
        type: 'CREATE_COMMENT',
        payload: {
            content: '@Data Integrators',
            author: firstUser,
            ticket: currentOtpTicket,
        },
    });

    // Add history item for comment addition
    state = appReducer(state, {
        type: 'ADD_HISTORY_ITEM',
        payload: {
            action: HistoryAction.COMMENT,
            field: 'comment',
            oldValue: '',
            newValue: 'added a comment',
            ticket: currentOtpTicket, // Ticket before comment was added
            author: firstUser,
        },
    });

    // Step 4: Simulate final delays and return to boards view
    console.log('🔄 Step 4: Simulating final delays and returning to boards view...');

    state = {
        jiraState: {
            ...state.jiraState,
            history: currentState.jiraState.history,
        },
        uiState: currentState.uiState
    };

    // Get final state for logging
    const finalTeam = state.jiraState.teams.find(t => t.name === 'Data Integrators');
    const finalAuthTicket = state.jiraState.tickets.find(t => t.id === authTicket.id);
    const finalLoginTicket = state.jiraState.tickets.find(t => t.id === loginTicket.id);
    const finalOtpTicket = state.jiraState.tickets.find(t => t.id === otpTicket.id);
    const finalComments = state.jiraState.comments.filter(c =>
        c.content === '@Data Integrators'
    );

    console.log('📊 Final state:', {
        teamName: finalTeam?.name,
        teamMemberCount: finalTeam?.members?.length || 0,
        authTicketAssignee: finalAuthTicket?.assignee?.name,
        loginTicketAssignee: finalLoginTicket?.assignee?.name,
        otpTicketAssignee: finalOtpTicket?.assignee?.name,
        commentsWithMentionsCount: finalComments.length,
    });

    console.log('🔍 Starting state comparison...');

    // Compare the resulting state with the current state
    const [matching, report] = deepCompareIdsOnly(state, currentState);

    if (!matching) {
        console.log('❌ States do not match. Difference report:');
        console.log(report);
    } else {
        console.log('✅ States match successfully! Team creation and ticket assignment workflow completed correctly.');
    }

    return {
        success: matching,
        differenceReport: matching ? undefined : report,
    };
}

export const description = 'Create a new team named Data Integrators for a cross-project analytics initiative. Add two members, Emily Carter and Liam Johnson, who currently work in different projects. Assign the team to three high-priority tickets: Implement user authentication and Login page design to Emily Carter, and Design OTP Screen to Liam Johnson. Tag the team in a comment "@Data Integrators" on each of these tickets to notify them of the change.';
