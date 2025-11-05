import { TicketType, AppState } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompareComprehensive, deepCompareIdsOnly } from '../compare';

/**
 * Verifier 11
 * Tests the complete workflow:
 * 1. Click on the 'Forms' tab
 * 2. Click on the 'Create form' button
 * 3. Choose the 'Task' type
 * 4. Fill in the Summary field as "Optimize Database Queries" and the Description field as "Review and improve slow database queries to enhance application performance."
 */
export async function verifier_11(initialState: AppState, currentState: AppState): Promise<{ success: boolean; differenceReport?: string }> {
  console.log('🔄 Starting Verifier 11: Create Task Form Workflow');

  // Find the current project to create the form for
  const currentProject = initialState.uiState.currentProject;

  if (!currentProject) {
    console.error('❌ No current project found in initial UI state');
    return { success: false, differenceReport: 'No current project found in initial UI state' };
  }

  console.log('📋 Found required entities:', {
    project: currentProject.name,
    projectKey: currentProject.key,
  });

  // Simulate the sequence of actions using reducer actions
  let state = { ...initialState };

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
  console.log('🔄 Step 1: Creating form...');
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
  const expectedDescription = "Review and improve slow database queries to enhance application performance.";

  // Step 3: Update the default summary field with the expected values
  // Note: OPEN_FORM_BUILDER automatically creates a default summary field with ID `${formId}-field-summary`
  console.log('🔄 Step 3: Updating summary field...');
  const updatedFormField = {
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
    type: 'UPDATE_FORM_FIELD',
    payload: updatedFormField
  });

  // Step 4: Save the form with the updated field
  console.log('🔄 Step 4: Saving form with updated field...');
  state = appReducer(state, {
    type: 'CREATE_FORM',
    payload: {
      id: formId, // Use form ID to update existing form
      name: expectedFormName,
      description: expectedFormDescription,
      type: selectedWorkType,
      project: currentProject,
      fields: [updatedFormField], // Use the updated field
    }
  });

  // Step 5: Form creation workflow completed
  // Note: Navigation validation already happened above
  console.log('🔄 Step 5: Form creation workflow completed');

  // Simulate toast delays (matching app behavior where toasts have delays)
  console.log('🔄 Simulating toast delays...');
  // Add a delay to simulate toast timing (client-side only)
  if (typeof window !== 'undefined') {
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  console.log('🔍 Starting state comparison...');

  state = {
    jiraState: {
      ...state.jiraState,
      history: currentState.jiraState.history,
    },
    uiState: currentState.uiState
  };

  // Compare the states using deepCompare with ID-only normalization
  // This preserves business values and timestamps while normalizing dynamic IDs
  const [matching, report] = deepCompareComprehensive(state, currentState);

  if (!matching) {
    console.log('❌ States do not match. Difference report:');
    console.log(report);
  } else {
    console.log('✅ States match successfully! Task form creation workflow completed correctly.');
  }

  return {
    success: matching,
    differenceReport: matching ? undefined : report
  };
}

export const description =
  'Click on the Forms tab, click Create form button, choose Task type, fill in Summary field as "Optimize Database Queries" and Description field as "Review and improve slow database queries to enhance application performance", then stay in form builder page'; 