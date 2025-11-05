import { AppState, TicketType, UserRole } from '../../hooks/types';
import { appReducer } from '../../hooks/use-app-state';
import { deepCompareIdsOnly } from '../compare';

/**
 * Verifier 109: Create a Task form with the summary 'Optimize Database Queries' and the description 'Review and improve slow database queries to enhance application performance'. Create a new custom field named "Business Impact" in the Task form. Set the field type to Dropdown and include the options High, Medium, and Low. Add the field to the form.
 * 
 * User flow:
 * 1. Navigate to Forms tab
 * 2. Click on 'Create form' button
 * 3. Choose the form type Task
 * 4. Fill in the Summary field as "Optimize Database Queries" and Description field as "Review and improve slow database queries to enhance application performance"
 * 5. Create a new custom field named "Business Impact" with dropdown type and options High, Medium, Low
 * 6. Add the custom field to the form
 * 7. Return to boards view
 */
export async function verifier_109(
    initialState: AppState,
    currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
    console.log('🔄 Starting Verifier 109: Task Form Creation with Custom Field Workflow');

    // Get required entities from initial state
    const currentUser = initialState.jiraState.users[0];
    if (!currentUser) {
        console.error('❌ No user found in initial state');
        return {
            success: false,
            differenceReport: 'No user found in initial state',
        };
    }

    // Find the current project to create the form for
    const currentProject = initialState.uiState.currentProject || initialState.jiraState.projects[0];
    if (!currentProject) {
        console.error('❌ No current project found in initial UI state');
        return {
            success: false,
            differenceReport: 'No current project found in initial UI state',
        };
    }

    console.log('📋 Found required entities:', {
        project: currentProject.name,
        projectKey: currentProject.key,
        user: currentUser.name,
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

    const selectedWorkType = TicketType.Task;

    // Validate that the current state has the correct work type selected
    if (currentState.uiState.formBuilder.selectedType !== selectedWorkType) {
        return {
            success: false,
            differenceReport: `Expected work type '${selectedWorkType}' is not selected. Please ensure you select the correct work type.`
        };
    }

    // CRITICAL: Validate that user stayed in form builder page BEFORE simulating any actions
    // This ensures we catch navigation issues immediately
    console.log('🔄 Validating user stayed in form builder page...');
    if (!currentState.uiState.formBuilder.isOpen) {
        return {
            success: false,
            differenceReport: 'User navigated away from form builder. Expected to stay in form builder page after completing the form.'
        };
    }

    // Find existing forms for this project to generate incremental ID (matches forms-tab.tsx logic)
    const existingForms = initialState.jiraState.forms.filter(form =>
        form.project.id === currentProject.id
    );

    // Extract numbers from existing form IDs and find the highest
    const existingNumbers = existingForms
        .map(form => {
            const match = form.id.match(/-(\d+)$/);
            return match ? parseInt(match[1]) : 0;
        })
        .filter(num => !isNaN(num));

    const nextNumber = existingNumbers.length > 0 ? Math.max(...existingNumbers) + 1 : 1;

    const formId = `FORM-${currentProject.key}-${nextNumber}`;
    const expectedFormName = `${currentProject.name} - ${selectedWorkType} Form`;
    const expectedFormDescription = currentProject.description || 'Add help text and instructions to fill in this form';

    // Step 1: Create form immediately when work type is selected (matches forms-tab.tsx)
    console.log('🔄 Step 1: Creating Task form...');
    const newFormPayload = {
        id: formId,
        name: expectedFormName,
        description: expectedFormDescription,
        type: selectedWorkType,
        project: currentProject,
        fields: [],
        isActive: true,
        submissionCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    state = appReducer(state, {
        type: 'CREATE_FORM',
        payload: {
            ...newFormPayload,
            project: currentProject,
        },
    });

    // Step 2: Open form builder with the newly created form (matches app behavior)
    console.log('🔄 Step 2: Opening form builder...');
    state = appReducer(state, {
        type: 'OPEN_FORM_BUILDER',
        payload: { type: selectedWorkType, form: newFormPayload }
    });

    const expectedLabel = "Optimize Database Queries";
    const expectedDescription = "Review and improve slow database queries to enhance application performance";

    // Step 3: Create Task form with summary and description
    console.log('🔄 Step 3: Creating Task form with summary and description...');
    const summaryField = {
        id: `${formId}-field-summary`,
        label: expectedLabel,
        description: expectedDescription,
        required: true,
        type: 'text',
        order: 0,
        isCustom: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    state = appReducer(state, {
        type: 'CREATE_FORM',
        payload: {
            id: formId,
            name: expectedFormName,
            description: expectedFormDescription,
            type: selectedWorkType,
            project: currentProject,
            fields: [summaryField],
        }
    });

    // Step 4: Create custom "Business Impact" field
    console.log('🔄 Step 4: Creating custom Business Impact field...');
    const customFieldId = `FIELD-${currentProject.key}-1`;
    const businessImpactField = {
        id: customFieldId,
        type: 'dropdown',
        label: 'Business Impact',
        description: '',
        options: ['High', 'Medium', 'Low'],
    };

    // Step 5: Add the field to the form
    console.log('🔄 Step 5: Adding custom field to form...');
    const formFieldId = `${formId}-field-1`;
    const newFormField = {
        id: formFieldId,
        label: 'Business Impact',
        description: '',
        required: false,
        type: 'dropdown',
        options: ['High', 'Medium', 'Low'],
        order: 1, // After the summary field (order 0)
        isCustom: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    state = appReducer(state, {
        type: 'ADD_FORM_FIELD',
        payload: newFormField
    });

    // Step 6: Update the form with both fields
    console.log('🔄 Step 6: Updating form with both fields...');
    state = appReducer(state, {
        type: 'CREATE_FORM',
        payload: {
            id: formId,
            name: expectedFormName,
            description: expectedFormDescription,
            type: selectedWorkType,
            project: currentProject,
            fields: [summaryField, newFormField],
        }
    });

    // Step 7: Form creation workflow completed
    // Note: Navigation validation already happened above
    console.log('🔄 Step 7: Form creation workflow completed');

    // Simulate toast delays (matching app behavior where toasts have delays)
    console.log('🔄 Simulating toast delays...');
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Handle access control if present in current state
    

    // Step 8: Ensure we're on boards view (default view)
    console.log('🔄 Step 8: Ensuring boards view is active...');
    // No action needed as boards view is the default view

    console.log('🔍 Starting state comparison...');

    // Compare the states using deepCompare with ID-only normalization
    const [matching, report] = deepCompareIdsOnly(state, currentState);

    if (!matching) {
        console.log('❌ States do not match. Difference report:');
        console.log(report);
    } else {
        console.log('✅ States match successfully! Task form creation with custom field workflow completed correctly.');
    }

    return {
        success: matching,
        differenceReport: matching ? undefined : report,
    };
}

export const description = 'Create a Task form with the summary "Optimize Database Queries" and the description "Review and improve slow database queries to enhance application performance", create a new custom field named "Business Impact" in the Task form with dropdown type and options High, Medium, and Low, then return to boards view.';
