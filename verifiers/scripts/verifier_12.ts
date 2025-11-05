import { TicketType, AppState } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompareIdsOnly } from '../compare';

/**
 * Verifier 12
 * Tests the complete workflow:
 * 1. Click on the 'Forms' tab
 * 2. Click on 'Create form' button
 * 3. Choose the form type Epic
 * 4. Click on 'Create new field'
 * 5. In the Create a field form, fill in the field name as "Business Impact", select the field type as Dropdown, add the options High, Medium, and Low. When this is done, either drag the field to the form or click on the ellipsis-like buttons at the front and click on "Add to Form"
 */
export async function verifier_12(initialState: AppState, currentState: AppState): Promise<{ success: boolean; differenceReport?: string }> {
  console.log('🔄 Starting Verifier 12: Create Epic Form with Custom Field Workflow');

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

  const selectedWorkType = TicketType.Epic;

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
  console.log('🔄 Step 1: Creating Epic form...');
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

  // Step 3: Create custom dropdown field "Business Impact" with options High, Medium, Low
  console.log('🔄 Step 3: Creating custom Business Impact field...');
  // This simulates creating the field in the form builder
  const customFieldId = `FIELD-${currentProject.key}-1`;
  const businessImpactField = {
    id: customFieldId,
    type: 'dropdown',
    label: 'Business Impact',
    description: '',
    options: ['High', 'Medium', 'Low'],
  };

  // Step 4: Add the custom field to the form (simulates "Add to Form" action)
  console.log('🔄 Step 4: Adding custom field to form...');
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

  // Step 5: Update the form with the new field
  console.log('🔄 Step 5: Updating form with custom field...');
  // The form should now have the default summary field (added by OPEN_FORM_BUILDER) plus the custom field
  const summaryField = {
    id: `${formId}-field-summary`,
    label: 'Summary',
    description: '',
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
      id: formId, // Use form ID to update existing form
      name: expectedFormName,
      description: expectedFormDescription,
      type: selectedWorkType,
      project: currentProject,
      fields: [summaryField, newFormField],
    }
  });

  // Step 6: Form creation workflow completed
  // Note: Navigation validation already happened above
  console.log('🔄 Step 6: Form creation workflow completed');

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
    console.log('✅ States match successfully! Epic form with custom field creation workflow completed correctly.');
  }

  return {
    success: matching,
    differenceReport: matching ? undefined : report
  };
}

export const description =
  'Click on the Forms tab, click Create form button, choose Epic type, create new field "Business Impact" with dropdown type and options High/Medium/Low, then add it to the form'; 