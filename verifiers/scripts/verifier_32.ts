import { AppState, Ticket, Label, HistoryAction } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompareComprehensive } from '../compare';

/**
 * Verifier 32: Remove label "frontend" from task "Login page design" and add "ui/ux" label
 * 
 * Golden Path:
 * 1. Find the "Login page design" task
 * 2. Create "ui/ux" label if it doesn't exist (with history)
 * 3. Remove the "frontend" label from the task (with history)
 * 4. Add the "ui/ux" label to the task (with history)
 * 5. Return to boards view
 */
export async function verifier_32(
    initialState: AppState,
    currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
    console.log('🔄 Starting Verifier 32: Label Management for Login Page Design Task');

    // Get required entities from initial state
    const currentUser = initialState.jiraState.users[0];
    if (!currentUser) {
        console.error('❌ No user found in initial state');
        return {
            success: false,
            differenceReport: 'No user found in initial state',
        };
    }

    // Find the "Login page design" task
    const loginPageTask = initialState.jiraState.tickets.find(
        ticket => ticket.title === 'Login page design'
    );

    if (!loginPageTask) {
        console.error('❌ Task "Login page design" not found in initial state');
        return {
            success: false,
            differenceReport: 'Task "Login page design" not found in initial state',
        };
    }

    // Find the "frontend" label to remove
    const frontendLabel = initialState.jiraState.labels.find(
        label => label.name === 'frontend'
    );

    if (!frontendLabel) {
        console.error('❌ Label "frontend" not found in initial state');
        return {
            success: false,
            differenceReport: 'Label "frontend" not found in initial state',
        };
    }

    // Get required entities
    const currentProject = initialState.uiState.currentProject || initialState.jiraState.projects[0];
    const currentBoard = initialState.uiState.currentBoard || initialState.jiraState.boards[0];

    if (!currentProject || !currentBoard) {
        console.error('❌ No project or board found in initial state');
        return {
            success: false,
            differenceReport: 'No project or board found in initial state',
        };
    }

    console.log('📋 Found required entities:', {
        currentUser: currentUser.name,
        project: currentProject.name,
        board: currentBoard.name,
        task: loginPageTask.title,
        taskId: loginPageTask.id,
        frontendLabel: frontendLabel.name,
        frontendLabelId: frontendLabel.id,
        currentLabels: loginPageTask.labels?.map(l => l.name) || [],
    });

    // Simulate the sequence of actions using reducer actions
    let state = { ...initialState };

    // Step 1: Remove the "frontend" label from the task
    console.log('🔄 Step 1: Removing "frontend" label from task...');
    state = appReducer(state, {
        type: 'REMOVE_LABEL_FROM_TICKET',
        payload: {
            ticketId: loginPageTask.id,
            labelId: frontendLabel.id,
        },
    });

    // Step 1.5: Add history item for removing the label
    console.log('🔄 Step 1.5: Adding history item for label removal...');
    state = appReducer(state, {
        type: 'ADD_HISTORY_ITEM',
        payload: {
            action: 'update' as any,
            field: 'labels',
            oldValue: 'frontend',
            newValue: '',
            ticket: loginPageTask,
            author: loginPageTask.assignee || currentUser,
        },
    });

    // Step 2: Add the "ui/ux" label to the task
    console.log('🔄 Step 2: Adding "ui/ux" label to task...');
    state = appReducer(state, {
        type: 'ADD_LABEL_TO_TICKET',
        payload: {
            ticketId: loginPageTask.id,
            label: {
                id: "ui/ux",
                name: "ui/ux",
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            } as any,
        },
    });

    const ticketForSecondHistory = {
        ...loginPageTask,
        labels: [],
    };

    // Step 2.5: Add history item for adding the label
    console.log('🔄 Step 2.5: Adding history item for label addition...');
    state = appReducer(state, {
        type: 'ADD_HISTORY_ITEM',
        payload: {
            action: 'update' as any,
            field: 'labels',
            oldValue: '',
            newValue: 'ui/ux',
            ticket: ticketForSecondHistory,
            author: loginPageTask.assignee || currentUser,
        },
    });

    // Step 3: Return to boards view (default view)
    console.log('🔄 Step 3: Returning to boards view...');
    // No action needed as boards view is the default view

    // Get final state for logging
    const updatedTask = state.jiraState.tickets.find(t => t.id === loginPageTask.id);
    const finalLabels = updatedTask?.labels || [];

    console.log('📊 Final state:', {
        taskLabels: finalLabels.map(l => l.name),
        labelsCount: finalLabels.length,
        frontendLabelRemoved: !finalLabels.some(l => l.name === 'frontend'),
        uiuxLabelAdded: finalLabels.some(l => l.name === 'ui/ux'),
        historyItemsCount: state.jiraState.history.length,
        toastsCount: state.uiState.toasts.length,
    });

    console.log('🔍 Starting state comparison...');

    // Compare the resulting state with the current state
    const [matching, report] = deepCompareComprehensive(state, currentState);

    if (!matching) {
        console.log('❌ States do not match. Difference report:');
        console.log(report);
    } else {
        console.log('✅ States match successfully! Label management completed correctly.');
    }

    return {
        success: matching,
        differenceReport: matching ? undefined : report,
    };
}

export const description = 'Remove label "frontend" from task "Login page design" and add "ui/ux" label, then return to boards view.';
