'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { generateNextId } from '@/lib/utils/id';
import {
  ArrowLeft,
  Lock,
  Share,
  ExternalLink,
  MoreHorizontal,
  Check,
  X,
  ChevronDown, GripVertical,
  User,
  Paperclip,
  Calendar,
  Hash,
  Tag,
  Users,
  Target, Zap,
  Square,
  CheckSquare,
  BookOpen,
  Bug,
  PlusSquare,
  ToggleLeft,
  ToggleRight, Edit,
  Plus,
  Type,
  AlignLeft,
  Clock,
  List,
  Calendar as CalendarIcon,
  Calculator,
  Tags,
  Loader2,
  Trash2,
  Ban,
  Power
} from 'lucide-react';
import { useAppState } from '@/hooks/use-app-state';
import {
  TicketType,
  FormField,
  CustomField,
  FIELD_TYPES,
  CREATE_FIELD_TYPES,
  TICKET_TYPE_OPTIONS,
  FieldTypeOption,
  CreateFieldTypeOption,
  TicketTypeOption
} from '@/hooks/types';
import { defaultSummaryField } from '@/hooks/ini-jira-state';

// Icon mapping for field types
const getFieldIcon = (label: string) => {
  const iconMap: { [key: string]: React.ComponentType<any> } = {
    'Assignee': User,
    'Attachment': Paperclip,
    'Description': MoreHorizontal,
    'Due date': Calendar,
    'Labels': Tag,
    'Parent': MoreHorizontal,
    'Priority': Target,
    'Sprint': MoreHorizontal,
    'Start date': Calendar,
    'Story point estimate': Hash,
    'Team': Users,
  };
  return iconMap[label] || MoreHorizontal;
};

const getCreateFieldIcon = (label: string) => {
  const iconMap: { [key: string]: React.ComponentType<any> } = {
    'Short text': Type,
    'Paragraph': AlignLeft,
    'Timestamp': Clock,
    'Dropdown': List,
    'Date': CalendarIcon,
    'Number': Calculator,
    'Labels': Tags,
  };
  return iconMap[label] || List;
};

const getTicketTypeIcon = (label: string) => {
  const iconMap: { [key: string]: React.ComponentType<any> } = {
    'Epic': Zap,
    'Task': CheckSquare,
    'Story': BookOpen,
    'Bug': Bug,
    'Subtask': PlusSquare,
    'Request': Target,
    'Feature': Tags,
  };
  return iconMap[label] || CheckSquare;
};

// Create full field type arrays with icons
const workTypeOptions: TicketTypeOption[] = TICKET_TYPE_OPTIONS.map(option => ({
  ...option,
  icon: getTicketTypeIcon(option.label)
}));

// Field types will be loaded from state inside the component

const createFieldTypes: CreateFieldTypeOption[] = CREATE_FIELD_TYPES.map(field => ({
  ...field,
  icon: getCreateFieldIcon(field.label)
}));

interface FormBuilderProps {
  isPage?: boolean; // New prop to determine if it's used as a page or modal
}

export default function FormBuilder({ isPage = false }: FormBuilderProps) {
  const { state, dispatch } = useAppState();
  const { formBuilder } = state.uiState;
  const { currentProject } = state.uiState;

  // Load field types from state
  const fieldTypes: FieldTypeOption[] = state.jiraState.availableFieldTypes.map(field => ({
    ...field,
    icon: getFieldIcon(field.label)
  }));

  // Use only local created fields (no duplication with global state)

  // Initialize form name and description based on current project and selected type
  const getFormName = () => {
    if (currentProject && formBuilder.selectedType) {
      return `${currentProject.name} - ${formBuilder.selectedType} Form`;
    }
    return 'New Form';
  };

  const getFormDescription = () => {
    if (currentProject) {
      return `${currentProject.description || 'Add help text and instructions to fill in this form'}`;
    }
    return 'Add help text and instructions to fill in this form';
  };

  const [formName, setFormName] = useState(getFormName());
  const [formDescription, setFormDescription] = useState(getFormDescription());
  const [summaryValue, setSummaryValue] = useState('');
  const [descriptionValue, setDescriptionValue] = useState('');
  const [showTypeDropdown, setShowTypeDropdown] = useState(false);

  const [summaryExpanded, setSummaryExpanded] = useState(false);
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);
  const [summaryRequired, setSummaryRequired] = useState(true); // Default required is true
  const [descriptionRequired, setDescriptionRequired] = useState(false);
  const [summaryDescText, setSummaryDescText] = useState('');
  const [descriptionDescText, setDescriptionDescText] = useState('');
  const [isEditingSummaryDesc, setIsEditingSummaryDesc] = useState(false);
  const [isEditingDescriptionDesc, setIsEditingDescriptionDesc] = useState(false);
  const [summaryLabel, setSummaryLabel] = useState('Summary');
  const [isEditingSummaryLabel, setIsEditingSummaryLabel] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showSavedIndicator, setShowSavedIndicator] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isSavingField, setIsSavingField] = useState(false);

  // Create field modal state
  const [showCreateFieldModal, setShowCreateFieldModal] = useState(false);
  const [selectedFieldType, setSelectedFieldType] = useState('');
  const [fieldName, setFieldName] = useState('');
  const [fieldDescription, setFieldDescription] = useState('');
  const [isCreatingField, setIsCreatingField] = useState(false);
  const [fieldCreationMode, setFieldCreationMode] = useState<'create' | 'edit'>('create');
  const [showFieldTypeDropdown, setShowFieldTypeDropdown] = useState(false);
  const [fieldOptions, setFieldOptions] = useState(['Option 1']);
  const [createdFields, setCreatedFields] = useState<any[]>([]);
  const [showAddToFormMenu, setShowAddToFormMenu] = useState<string | null>(null);

  // Three-dot menu state
  const [showActionsMenu, setShowActionsMenu] = useState(false);
  const showDeleteModal = state.uiState.modals.deleteForm;
  const showDeactivateModal = state.uiState.modals.deactivateForm;
  const actionsMenuRef = useRef<HTMLDivElement>(null);

  // Field deletion confirmation state
  const [showDeleteFieldModal, setShowDeleteFieldModal] = useState(false);
  const [fieldToDelete, setFieldToDelete] = useState<string | null>(null);

  // Use only local created fields (no duplication with global state)
  const allCustomFields = createdFields;

  // Filter out fields that are already added to the form
  const getAddedFieldLabels = () => {
    return formBuilder.formFields.map(field => field.label);
  };

  const availableFieldTypes = useMemo(() => {
    const addedLabels = getAddedFieldLabels();
    return fieldTypes.filter(field => !addedLabels.includes(field.label));
  }, [fieldTypes, formBuilder.formFields]);

  const availableCustomFields = useMemo(() => {
    const addedLabels = getAddedFieldLabels();
    return allCustomFields.filter(field => !addedLabels.includes(field.label));
  }, [allCustomFields, formBuilder.formFields]);

  // Load existing field options when editing a dropdown field
  useEffect(() => {
    if (showCreateFieldModal && selectedFieldType && fieldName && fieldCreationMode === 'edit') {
      const existingField = allCustomFields.find(f => f.type === selectedFieldType && f.label === fieldName);
      if (existingField && existingField.options && existingField.type === 'dropdown') {
        setFieldOptions(existingField.options);
      }
    }
  }, [showCreateFieldModal, selectedFieldType, fieldName, fieldCreationMode, allCustomFields]);

  // Auto-save changes with debounce to avoid input reset
  useEffect(() => {
    if (fieldCreationMode === 'edit') {
      const timeoutId = setTimeout(() => {
        handleUpdateLocalField();
      }, 500); // 500ms debounce

      return () => clearTimeout(timeoutId);
    }
  }, [fieldOptions, fieldDescription, fieldCreationMode]);

  // Auto-save form name and description changes
  useEffect(() => {
    if (formBuilder.currentForm && (formName !== formBuilder.currentForm.name || formDescription !== formBuilder.currentForm.description)) {
      const timeoutId = setTimeout(() => {
        console.log('🔧 Form Builder - Auto-saving form metadata changes');
        handleSave();
      }, 1000); // 1 second debounce for form metadata

      return () => clearTimeout(timeoutId);
    }
  }, [formName, formDescription]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [expandedFields, setExpandedFields] = useState<Set<string>>(new Set());
  const [editingFieldLabels, setEditingFieldLabels] = useState<Set<string>>(new Set());
  const [editingFieldDescriptions, setEditingFieldDescriptions] = useState<Set<string>>(new Set());
  const dropdownRef = useRef<HTMLDivElement>(null);
  const summaryLabelRef = useRef<HTMLInputElement>(null);
  const summaryDescRef = useRef<HTMLInputElement>(null);

  const currentFormId = useMemo(() => {
    if (currentProject && formBuilder.selectedType) {
      const existingForms = state.jiraState.forms.filter(form =>
        form.project.id === currentProject.id
      );

      const existingNumbers = existingForms
        .map(form => {
          const match = form.id.match(/-(\d+)$/);
          return match ? parseInt(match[1]) : 0;
        })
        .filter(num => !isNaN(num));

      const nextNumber = existingNumbers.length > 0 ? Math.max(...existingNumbers) + 1 : 1;
      return `FORM-${currentProject.key}-${nextNumber}`;
    }
    return null;
  }, [currentProject, formBuilder.selectedType, state.jiraState.forms]);

  const existingForm = useMemo(() => {
    if (formBuilder.currentForm) {
      return formBuilder.currentForm;
    }
    return state.jiraState.forms.find(form =>
      form.project.id === currentProject?.id &&
      form.type === formBuilder.selectedType
    );
  }, [formBuilder.currentForm, state.jiraState.forms, currentProject, formBuilder.selectedType]);

  const showSaveAnimation = () => {
    setIsSaving(true);
    setTimeout(() => {
      setIsSaving(false);
      setShowSavedIndicator(true);
      setTimeout(() => {
        setShowSavedIndicator(false);
      }, 2000);
    }, 500);
  };

  // Update form name and description when project or type changes
  useEffect(() => {
    setFormName(getFormName());
    setFormDescription(getFormDescription());
  }, [currentProject, formBuilder.selectedType]);

  // Form and fields are now automatically created by OPEN_FORM_BUILDER action
  // No need for manual field creation here

  // Load existing form data if editing
  useEffect(() => {
    if (existingForm && !isEditing) {
      setFormName(existingForm.name);
      setFormDescription(existingForm.description || getFormDescription());
      setIsEditing(true);

      // Load existing fields into form builder state immediately
      dispatch({
        type: 'SET_FORM_BUILDER_CURRENT_FORM',
        payload: existingForm
      });

      // Load existing fields into local state
      const summaryField = existingForm.fields.find(field => field.id.includes('field-summary'));
      if (summaryField) {
        setSummaryLabel(summaryField.label);
        setSummaryDescText(summaryField.description);
        setSummaryRequired(summaryField.required);
      }

      console.log('🔧 Form Builder - Loading existing form for editing:', existingForm);
      console.log('🔧 Form Builder - Loaded fields into form builder state:', existingForm.fields);
    }
  }, [existingForm, isEditing]);

  // Watch for form activation/deactivation changes in global state
  useEffect(() => {
    const currentForm = formBuilder.currentForm;
    if (currentForm) {
      const updatedForm = state.jiraState.forms.find(f => f.id === currentForm.id);
      if (updatedForm && updatedForm.isActive !== currentForm.isActive) {
        dispatch({
          type: 'SET_FORM_BUILDER_CURRENT_FORM',
          payload: updatedForm
        });
      }
    }
  }, [state.jiraState.forms, formBuilder.currentForm]);

  // Handle click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowTypeDropdown(false);
      }
      // Close add to form menu when clicking outside
      if (showAddToFormMenu) {
        const target = event.target as HTMLElement;
        if (!target.closest('.relative')) {
          setShowAddToFormMenu(null);
        }
      }
      // Close actions menu when clicking outside
      if (actionsMenuRef.current && !actionsMenuRef.current.contains(event.target as Node)) {
        setShowActionsMenu(false);
      }
    };

    if (showTypeDropdown || showAddToFormMenu || showActionsMenu) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [showTypeDropdown, showAddToFormMenu, showActionsMenu]);

  // If it's a page, always show. If it's a modal, check if it's open
  if (!isPage && !formBuilder.isOpen) return null;

  const handleClose = () => {
    if (isPage) {
      // If it's a page, navigate back to forms
      window.history.back();
    } else {
      // If it's a modal, close it
      dispatch({ type: 'CLOSE_FORM_BUILDER' });
    }
  };

  const logFormState = (action: string, formData: any) => {
    console.log(`🔧 Form Builder - ${action}:`);
    console.log('📊 Current Form State:', {
      formId: currentFormId,
      formName,
      formDescription,
      selectedType: formBuilder.selectedType,
      currentProject: currentProject?.name,
      formFields: formBuilder.formFields,
      isEditing,
      existingForm: existingForm?.id
    });
    console.log('📝 Form Data:', JSON.stringify(formData, null, 2));
    console.log('🗂️ All Forms in State:', state.jiraState.forms.map(f => ({
      id: f.id,
      name: f.name,
      type: f.type,
      fieldsCount: f.fields.length
    })));
  };



  // Debug function to show current state
  const debugCurrentState = (context: string) => {
    console.log(`🔧 Form Builder - DEBUG ${context}:`, {
      summaryLabel,
      summaryDescText,
      summaryRequired,
      fromLabelRef: summaryLabelRef.current?.value,
      fromDescRef: summaryDescRef.current?.value,
      formBuilderFields: formBuilder.formFields,
      isEditing,
      currentFormId
    });
  };

  // Create complete form field with current state values
  const createCompleteFormField = (): FormField => {
    // Create complete form field with current state values
    const fieldId = existingForm?.id ? `${existingForm.id}-field-summary` : `${currentFormId}-field-summary`;
    return createFormField(
      fieldId,
      summaryLabel,
      summaryDescText,
      summaryRequired,
      'text',
      0,
      false
    );
  };

  // Save complete form field to formBuilder state and then save form
  const saveCompleteFormField = (context: string) => {
    console.log(`🔧 Form Builder - ${context} - Creating complete form field`);
    console.log(`🔧 Form Builder - ${context} - Current state values:`, {
      summaryLabel,
      summaryDescText,
      summaryRequired,
      currentFormId,
      existingFormId: existingForm?.id
    });


    const completeField = createCompleteFormField();
    console.log(`🔧 Form Builder - ${context} - Complete field:`, completeField);

    // First, update the field in formBuilder state
    const existingField = formBuilder.formFields.find(f => f.id === completeField.id);
    console.log(`🔧 Form Builder - ${context} - Existing field in formBuilder:`, existingField);
    console.log(`🔧 Form Builder - ${context} - Field comparison:`, {
      existing: existingField,
      new: completeField,
      requiredChanged: existingField?.required !== completeField.required,
      labelChanged: existingField?.label !== completeField.label,
      descriptionChanged: existingField?.description !== completeField.description
    });

    let updatedFields: FormField[];

    if (existingField) {
      console.log(`🔧 Form Builder - ${context} - Updating existing field`);
      dispatch({ type: 'UPDATE_FORM_FIELD', payload: completeField });
      // Create updated fields array for immediate use
      updatedFields = formBuilder.formFields.map(f => f.id === completeField.id ? completeField : f);
    } else {
      console.log(`🔧 Form Builder - ${context} - Adding new field`);
      dispatch({ type: 'ADD_FORM_FIELD', payload: completeField });
      // Create updated fields array for immediate use
      updatedFields = [...formBuilder.formFields, completeField];
    }


    // Save the complete form immediately with the updated fields
    setTimeout(() => {
      console.log(`🔧 Form Builder - ${context} - Calling handleCreateWithFields with fields:`, updatedFields);
      handleCreateWithFields(updatedFields);
    }, 50);
  };

  // Modified handleCreate that accepts fields parameter
  const handleCreateWithFields = (fieldsToSave: FormField[]) => {
    if (!currentProject || !currentFormId) {
      console.log('🔧 Form Builder - handleCreateWithFields: No current project or form ID');
      return;
    }

    const formPayload = {
      id: existingForm?.id || currentFormId,
      name: formName,
      description: formDescription,
      type: (formBuilder.selectedType as TicketType) || TicketType.Task,
      project: currentProject,
      fields: fieldsToSave, // Use the provided fields instead of formBuilder.formFields
    };

    console.log('🔧 Form Builder - handleCreateWithFields: Form fields being saved:', JSON.stringify(fieldsToSave, null, 2));
    console.log('🔧 Form Builder - handleCreateWithFields: Each field properties:');
    fieldsToSave.forEach((field, index) => {
      console.log(`  Field ${index}:`, {
        id: field.id,
        label: field.label,
        description: field.description,
        required: field.required,
        hasRequired: field.hasOwnProperty('required')
      });
    });

    logFormState('CREATE/UPDATE FORM - BEFORE', formPayload);

    dispatch({
      type: 'CREATE_FORM',
      payload: formPayload,
    });

    // The form is now created, set it as current form immediately
    setTimeout(() => {
      const updatedForm = state.jiraState.forms.find(f => f.id === formPayload.id);
      if (updatedForm) {
        console.log('🔧 Form Builder - Setting created form as current form:', updatedForm.id);
        dispatch({
          type: 'SET_FORM_BUILDER_CURRENT_FORM',
          payload: updatedForm
        });
      }

      logFormState('CREATE/UPDATE FORM - AFTER', updatedForm);

      console.log('✅ Form successfully created/updated with ID:', formPayload.id);
      console.log('🔄 State comparison:', {
        before: {
          formsCount: state.jiraState.forms.length,
          formFields: fieldsToSave.length
        },
        after: {
          formsCount: state.jiraState.forms.length,
          updatedForm: updatedForm ? {
            id: updatedForm.id,
            name: updatedForm.name,
            fieldsCount: updatedForm.fields.length
          } : 'Not found'
        }
      });
    }, 50);

    showSaveAnimation();
  };



  // Specific handlers for each save button - save complete field
  const handleSaveLabelField = () => {
    if (isSavingField) return;
    setIsSavingField(true);

    const currentLabelValue = summaryLabelRef.current?.value || summaryLabel;
    setSummaryLabel(currentLabelValue);
    setIsEditingSummaryLabel(false);
    showSaveAnimation();

    const fieldId = existingForm?.id ? `${existingForm.id}-field-summary` : `${currentFormId}-field-summary`;
    const completeField = createFormField(
      fieldId,
      currentLabelValue,
      summaryDescText,
      summaryRequired
    );

    // Update the field in the form builder UI state
    const existingField = formBuilder.formFields.find(f => f.id === completeField.id);
    if (existingField) {
      dispatch({ type: 'UPDATE_FORM_FIELD', payload: completeField });
    } else {
      dispatch({ type: 'ADD_FORM_FIELD', payload: completeField });
    }

    // Update the form in the global Jira state
    if (formBuilder.currentForm) {
      const updatedFields = formBuilder.currentForm.fields.map(f =>
        f.id === completeField.id ? completeField : f
      );

      const updatedForm = {
        ...formBuilder.currentForm,
        fields: updatedFields,
        updatedAt: new Date().toISOString(),
      };

      dispatch({ type: 'CREATE_FORM', payload: updatedForm });
    }

    setTimeout(() => setIsSavingField(false), 200);
  };

  const handleSaveDescriptionField = () => {
    if (isSavingField) return;
    setIsSavingField(true);

    const currentDescValue = summaryDescRef.current?.value || summaryDescText;
    setSummaryDescText(currentDescValue);
    setIsEditingSummaryDesc(false);
    showSaveAnimation();

    const fieldId = existingForm?.id ? `${existingForm.id}-field-summary` : `${currentFormId}-field-summary`;
    const completeField = createFormField(
      fieldId,
      summaryLabel,
      currentDescValue,
      summaryRequired
    );

    // Update the field in the form builder UI state
    const existingField = formBuilder.formFields.find(f => f.id === completeField.id);
    if (existingField) {
      dispatch({ type: 'UPDATE_FORM_FIELD', payload: completeField });
    } else {
      dispatch({ type: 'ADD_FORM_FIELD', payload: completeField });
    }

    // Update the form in the global Jira state
    if (formBuilder.currentForm) {
      const updatedFields = formBuilder.currentForm.fields.map(f =>
        f.id === completeField.id ? completeField : f
      );

      const updatedForm = {
        ...formBuilder.currentForm,
        fields: updatedFields,
        updatedAt: new Date().toISOString(),
      };

      dispatch({ type: 'CREATE_FORM', payload: updatedForm });
    }

    setTimeout(() => setIsSavingField(false), 200);
  };

  // Save handler for required toggle
  const handleSaveRequiredToggle = (newRequired: boolean) => {
    console.log('🔧 Form Builder - REQUIRED TOGGLE: Starting save process, newRequired:', newRequired);

    // Update local state
    setSummaryRequired(newRequired);
    showSaveAnimation();

    // Create the complete field with the current values
    const fieldId = existingForm?.id ? `${existingForm.id}-field-summary` : `${currentFormId}-field-summary`;
    const completeField = createFormField(
      fieldId,
      summaryLabel,
      summaryDescText,
      newRequired
    );

    console.log('🔧 Form Builder - REQUIRED TOGGLE: Complete field to save:', completeField);

    // Update the field in the form builder UI state
    const existingField = formBuilder.formFields.find(f => f.id === completeField.id);
    if (existingField) {
      dispatch({ type: 'UPDATE_FORM_FIELD', payload: completeField });
    } else {
      dispatch({ type: 'ADD_FORM_FIELD', payload: completeField });
    }

    // Update the form in the global Jira state
    if (formBuilder.currentForm) {
      const updatedFields = formBuilder.currentForm.fields.map(f =>
        f.id === completeField.id ? completeField : f
      );

      const updatedForm = {
        ...formBuilder.currentForm,
        fields: updatedFields,
        updatedAt: new Date().toISOString(),
      };

      console.log('🔧 Form Builder - REQUIRED TOGGLE: Saving form to jiraState.forms:', updatedForm);
      dispatch({ type: 'CREATE_FORM', payload: updatedForm });
    }
  };

  const handleCreate = () => {
    // Use the current formBuilder.formFields
    handleCreateWithFields(formBuilder.formFields);
  };

  const handleSave = () => {
    if (!currentProject || !currentFormId) {
      console.log('🔧 Form Builder - handleSave: No current project or form ID');
      return;
    }

    console.log('🔧 Form Builder - handleSave: currentProject:', currentProject);
    console.log('🔧 Form Builder - handleSave: formBuilder.selectedType:', formBuilder.selectedType);
    console.log('🔧 Form Builder - handleSave: currentFormId:', currentFormId);
    console.log('🔧 Form Builder - handleSave: formBuilder state:', formBuilder);

    const formPayload = {
      id: existingForm?.id || currentFormId, // Use existing form ID if editing
      name: formName,
      description: formDescription,
      type: (formBuilder.selectedType as TicketType) || TicketType.Task,
      project: currentProject,
      fields: formBuilder.formFields, // Use the fields from form builder state
    };

    console.log('🔧 Form Builder - handleSave called with payload:', JSON.stringify(formPayload, null, 2));

    dispatch({
      type: 'CREATE_FORM',
      payload: formPayload,
    });

    showSaveAnimation();
  };

  // Handle immediate save when Enter is pressed
  const handleImmediateSave = () => {
    console.log('🔧 Form Builder - Immediate save triggered by Enter key');
    handleSave();
  };

  // Handle form activation
  const handleActivateForm = () => {
    if (existingForm) {
      dispatch({ type: 'ACTIVATE_FORM', payload: existingForm.id });

      // Force a re-render by updating the form builder state
      setTimeout(() => {
        const updatedForm = state.jiraState.forms.find(f => f.id === existingForm.id);
        if (updatedForm) {
          dispatch({
            type: 'SET_FORM_BUILDER_CURRENT_FORM',
            payload: updatedForm
          });
        }
      }, 100);
    }
  };

  const handleEdit = () => {
    if (!existingForm) {
      console.log('🔧 Form Builder - handleEdit: No existing form to edit');
      return;
    }

    console.log('🔧 Form Builder - Starting edit mode for form:', existingForm.id);

    // Set the current form in form builder state
    dispatch({
      type: 'SET_FORM_BUILDER_CURRENT_FORM',
      payload: existingForm
    });

    setIsEditing(true);
    logFormState('EDIT MODE ACTIVATED', existingForm);
  };

  const handleTypeChange = (type: TicketType) => {
    // 1. Update form builder state FIRST to ensure immediate UI response
    dispatch({
      type: 'SET_FORM_BUILDER_TYPE',
      payload: type,
    });
    
    // 2. Generate updated form name
    const updatedFormName = currentProject ? `${currentProject.name} - ${type} Form` : 'New Form';
    
    // 3. Update local state
    setFormName(updatedFormName);
    
    // 4. Update existing form if it exists
    if (existingForm) {
      const updatedForm = {
        ...existingForm,
        type: type,
        name: updatedFormName,
        updatedAt: new Date().toISOString(),
      };
      
      dispatch({ type: 'CREATE_FORM', payload: updatedForm });
      dispatch({
        type: 'SET_FORM_BUILDER_CURRENT_FORM',
        payload: updatedForm
      });
    }
    
    setShowTypeDropdown(false);
    showSaveAnimation();
  };

  // Three-dot menu handlers
  const handleActionsMenuClick = () => {
    setShowActionsMenu(!showActionsMenu);
  };

  const handleDeleteForm = () => {
    setShowActionsMenu(false);
    dispatch({ type: 'SET_MODAL_OPEN', payload: { modal: 'deleteForm', isOpen: true } });
  };

  const handleToggleFormStatus = () => {
    setShowActionsMenu(false);
    if (existingForm?.isActive) {
      dispatch({ type: 'SET_MODAL_OPEN', payload: { modal: 'deactivateForm', isOpen: true } });
    } else {
      handleActivateForm();
    }
  };

  const confirmDelete = () => {
    if (existingForm) {
      dispatch({ type: 'DELETE_FORM', payload: existingForm.id });
      dispatch({ type: 'SET_MODAL_OPEN', payload: { modal: 'deleteForm', isOpen: false } });
      handleClose(); // Navigate back to forms list
    }
  };

  const cancelDelete = () => {
    dispatch({ type: 'SET_MODAL_OPEN', payload: { modal: 'deleteForm', isOpen: false } });
  };

  const confirmDeactivate = () => {
    if (existingForm) {
      dispatch({ type: 'DEACTIVATE_FORM', payload: existingForm.id });
      dispatch({ type: 'SET_MODAL_OPEN', payload: { modal: 'deactivateForm', isOpen: false } });
    }
  };

  const cancelDeactivate = () => {
    dispatch({ type: 'SET_MODAL_OPEN', payload: { modal: 'deactivateForm', isOpen: false } });
  };

  // Create field modal handlers
  const handleCreateNewField = () => {
    setShowCreateFieldModal(true);
    setFieldCreationMode('create');
  };

  // Edit existing field
  const handleEditExistingField = (field: any) => {
    setSelectedFieldType(field.type);
    setFieldName(field.label);
    setFieldDescription(field.description || '');
    setFieldOptions(field.options || ['Option 1']);
    setFieldCreationMode('edit');
    setShowCreateFieldModal(true);
  };

  // Update field in local state when changes are made
  const handleUpdateLocalField = () => {
    if (fieldCreationMode === 'edit') {
      setCreatedFields(prev => prev.map(field =>
        field.type === selectedFieldType && field.label === fieldName
          ? { ...field, description: fieldDescription, options: selectedFieldType === 'dropdown' ? fieldOptions : undefined }
          : field
      ));
    }
  };

  const handleCloseCreateFieldModal = () => {
    setShowCreateFieldModal(false);
    setSelectedFieldType('');
    setFieldName('');
    setFieldDescription('');
    setFieldOptions(['Option 1']);
    setShowFieldTypeDropdown(false);
    setFieldCreationMode('create'); // Reset to create mode
  };

  const handleFieldTypeSelect = (type: string) => {
    setSelectedFieldType(type);
    setShowFieldTypeDropdown(false);
    // Set default field name based on type
    const selectedType = createFieldTypes.find(t => t.type === type);
    if (selectedType) {
      setFieldName(selectedType.label);
    }
  };

  const handleAddOption = () => {
    setFieldOptions([...fieldOptions, `Option ${fieldOptions.length + 1}`]);
  };

  const handleOptionChange = (index: number, value: string) => {
    const newOptions = [...fieldOptions];
    newOptions[index] = value;
    setFieldOptions(newOptions);
  };

  const handleDeleteOption = (index: number) => {
    if (fieldOptions.length > 1) {
      const newOptions = fieldOptions.filter((_, i) => i !== index);
      setFieldOptions(newOptions);
    }
  };



  const handleSaveNewField = async () => {
    if (!fieldName.trim() || !selectedFieldType) return;

    setIsCreatingField(true);

    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1500));

    // Create field for local state only with stable ID using utility function
    const projectKey = currentProject?.key || 'JC';
    const fieldPrefix = `FIELD-${projectKey}`;
    const existingFieldIds = createdFields.map(field => field.id);
    const newFieldId = generateNextId(fieldPrefix, existingFieldIds);

    const localField = {
      id: newFieldId,
      type: selectedFieldType,
      label: fieldName,
      description: fieldDescription,
      options: selectedFieldType === 'dropdown' ? fieldOptions : undefined,
    };

    setCreatedFields([...createdFields, localField]);
    setIsCreatingField(false);

    // Transition to edit mode - keep modal open and show edit interface
    setFieldCreationMode('edit');
  };

  const handleDeleteCreatedField = (fieldId: string) => {
    setCreatedFields(createdFields.filter(field => field.id !== fieldId));
  };

  const handleAddToForm = (field: any) => {
    // Map field types to icon names
    const getIconName = (fieldType: string, fieldLabel: string, isCustomField = false) => {
      // For custom fields, map by type
      if (isCustomField) {
        const customFieldMapping: { [key: string]: string } = {
          'text': 'Type',
          'textarea': 'AlignLeft',
          'timestamp': 'Clock',
          'dropdown': 'List',
          'date': 'CalendarIcon',
          'number': 'Calculator',
          'labels': 'Tags',
        };
        return customFieldMapping[fieldType] || 'List';
      }

      // For regular fields, map by label
      const fieldMapping: { [key: string]: string } = {
        'Assignee': 'User',
        'Attachment': 'Paperclip',
        'Description': 'MoreHorizontal',
        'Due date': 'Calendar',
        'Labels': 'Tag',
        'Parent': 'MoreHorizontal',
        'Priority': 'Target',
        'Sprint': 'MoreHorizontal',
        'Start date': 'Calendar',
        'Story point estimate': 'Hash',
        'Team': 'Users',
      };
      return fieldMapping[fieldLabel] || 'MoreHorizontal';
    };

    // Check if this is a custom field
    const isCustomField = allCustomFields.some(f => f.id === field.id);

    // Generate stable form field ID
    const currentFormId = formBuilder.currentForm?.id || 'FORM-JC-1';
    const existingFormFieldIds = formBuilder.formFields.map(f => f.id);
    const formFieldId = generateNextId(`${currentFormId}-field`, existingFormFieldIds);

    const newFormField: FormField = {
      id: formFieldId,
      label: field.label,
      description: field.description || '',
      required: false,
      type: field.type,
      options: field.options,
      order: formBuilder.formFields.length,
      isCustom: isCustomField,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Add the field to the form builder state
    dispatch({ type: 'ADD_FORM_FIELD', payload: newFormField });

    // Add the field to the global Jira state
    if (formBuilder.currentForm) {
      const updatedFields = [...formBuilder.currentForm.fields, newFormField];

      const updatedForm = {
        ...formBuilder.currentForm,
        fields: updatedFields,
        updatedAt: new Date().toISOString(),
      };

      dispatch({ type: 'CREATE_FORM', payload: updatedForm });
    }

    setShowAddToFormMenu(null);
  };

  const handleToggleFieldExpanded = (fieldId: string) => {
    setExpandedFields(prev => {
      const newSet = new Set(prev);
      if (newSet.has(fieldId)) {
        newSet.delete(fieldId);
      } else {
        newSet.add(fieldId);
      }
      return newSet;
    });
  };

  const handleToggleFieldRequired = (fieldId: string) => {
    // Find the field and update it in the form builder state
    const fieldToUpdate = formBuilder.formFields.find(f => f.id === fieldId);
    if (fieldToUpdate) {
      const updatedField = { ...fieldToUpdate, required: !fieldToUpdate.required };
      dispatch({ type: 'UPDATE_FORM_FIELD', payload: updatedField });
    }
  };

  const handleDeleteFormField = (fieldId: string) => {
    // Remove from form builder state
    dispatch({ type: 'REMOVE_FORM_FIELD', payload: fieldId });

    // Remove from global Jira state
    if (formBuilder.currentForm) {
      const updatedFields = formBuilder.currentForm.fields.filter(f => f.id !== fieldId);

      const updatedForm = {
        ...formBuilder.currentForm,
        fields: updatedFields,
        updatedAt: new Date().toISOString(),
      };

      dispatch({ type: 'CREATE_FORM', payload: updatedForm });
    }
  };

  const handleEditFieldLabel = (fieldId: string) => {
    setEditingFieldLabels(prev => new Set([...prev, fieldId]));
  };

  const handleSaveFieldLabel = (fieldId: string, newLabel: string) => {
    const fieldToUpdate = formBuilder.formFields.find(f => f.id === fieldId);
    if (fieldToUpdate) {
      const updatedField = { ...fieldToUpdate, label: newLabel, updatedAt: new Date().toISOString() };
      dispatch({ type: 'UPDATE_FORM_FIELD', payload: updatedField });

      // Update the form in the global Jira state
      if (formBuilder.currentForm) {
        const updatedFields = formBuilder.currentForm.fields.map(f =>
          f.id === fieldId ? updatedField : f
        );

        const updatedForm = {
          ...formBuilder.currentForm,
          fields: updatedFields,
          updatedAt: new Date().toISOString(),
        };

        dispatch({ type: 'CREATE_FORM', payload: updatedForm });
      }
    }
    setEditingFieldLabels(prev => {
      const newSet = new Set(prev);
      newSet.delete(fieldId);
      return newSet;
    });
  };

  const handleEditFieldDescription = (fieldId: string) => {
    setEditingFieldDescriptions(prev => new Set([...prev, fieldId]));
  };

  const handleSaveFieldDescription = (fieldId: string, newDescription: string) => {
    const fieldToUpdate = formBuilder.formFields.find(f => f.id === fieldId);
    if (fieldToUpdate) {
      const updatedField = { ...fieldToUpdate, description: newDescription, updatedAt: new Date().toISOString() };
      dispatch({ type: 'UPDATE_FORM_FIELD', payload: updatedField });

      // Update the form in the global Jira state
      if (formBuilder.currentForm) {
        const updatedFields = formBuilder.currentForm.fields.map(f =>
          f.id === fieldId ? updatedField : f
        );

        const updatedForm = {
          ...formBuilder.currentForm,
          fields: updatedFields,
          updatedAt: new Date().toISOString(),
        };

        dispatch({ type: 'CREATE_FORM', payload: updatedForm });
      }
    }
    setEditingFieldDescriptions(prev => {
      const newSet = new Set(prev);
      newSet.delete(fieldId);
      return newSet;
    });
  };

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);

    try {
      const fieldData = JSON.parse(e.dataTransfer.getData('text/plain'));

      let originalField;

      if (fieldData.isCustom) {
        // Find custom field by ID
        originalField = allCustomFields.find(f => f.id === fieldData.customFieldId);
      } else {
        // Find regular field by label
        originalField = fieldTypes.find(f => f.label === fieldData.label);
      }

      if (originalField) {
        handleAddToForm(originalField);
      }
    } catch (error) {
      console.error('Error parsing dropped data:', error);
    }
  };

  // Helper function to get icon component from name
  const getIconComponent = (iconName: string) => {
    const iconMap: { [key: string]: React.ComponentType<any> } = {
      User,
      Paperclip,
      MoreHorizontal,
      Calendar,
      Tag,
      Target,
      Hash,
      Users,
      Type,
      AlignLeft,
      Clock,
      List,
      CalendarIcon,
      Calculator,
      Tags,
    };
    return iconMap[iconName] || MoreHorizontal;
  };

  // Helper function to create complete FormField
  const createFormField = (
    id: string,
    label: string,
    description: string,
    required: boolean,
    type: string = 'text',
    order: number = 0,
    isCustom: boolean = false,
    options?: string[]
  ): FormField => {
    return {
      id,
      label,
      description,
      required,
      type,
      options,
      order,
      isCustom,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  };

  // Use single source of truth: prioritize form builder state for immediate updates
  const selectedType = formBuilder.selectedType || existingForm?.type || TicketType.Task;
  const selectedTypeOption = workTypeOptions.find(opt => opt.value === selectedType);

  return (
    <div className={`${isPage ? 'h-full' : 'fixed inset-0 z-50'} bg-white flex`}>
      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="bg-white px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClose}
                className="text-gray-600 hover:text-gray-900"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center space-x-2">

              {existingForm && !isEditing && (
                <Button
                  onClick={handleEdit}
                  variant="outline"
                  className="border-gray-300"
                >
                  <Edit className="w-4 h-4 mr-2" />
                  Edit Form
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Form Content */}
        <div className="flex-1 p-8 bg-gray-50 overflow-y-auto">
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Deactivation Notice Banner */}
            {existingForm && !existingForm.isActive && (
              <div className="bg-gray-200 border-b border-gray-200 px-6 py-6">
                <div className="flex items-start space-x-3 flex-column">
                  <Ban className="w-5 h-5 text-gray-600" />
                  <div className="flex-1">
                    <p className="text-xl font-bold text-gray-900">This form has been deactivated</p>
                    <p className="text-lg text-gray-600">
                      You can edit this form, but it won't be able to accept responses until you activate it again.
                    </p>
                    <button
                      onClick={handleActivateForm}
                      className="text-sm font-medium text-blue-600 hover:text-blue-700 hover:underline mt-4"
                    >
                      Activate form
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Project Header Component */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className={`border-t-8 ${existingForm && !existingForm.isActive ? 'border-gray-400' : 'border-red-400'} -mt-6 -mx-6 mb-6 pt-6 px-6`}>
                <div className="flex items-center justify-between mb-4">
                  {/* Left side - Type selector and status */}
                  <div className="flex items-center space-x-4">
                    <div className="relative" ref={dropdownRef}>
                      <button
                        onClick={() => setShowTypeDropdown(!showTypeDropdown)}
                        className="flex items-center space-x-2 px-3 py-2 border border-gray-300 rounded-md hover:border-gray-400 transition-colors"
                      >
                        {selectedTypeOption && <selectedTypeOption.icon className={`w-4 h-4 ${selectedTypeOption.color}`} />}
                        <span className="text-sm font-medium">{selectedTypeOption?.label}</span>
                        <ChevronDown className="w-4 h-4" />
                      </button>

                      {showTypeDropdown && (
                        <div className="absolute top-full mt-2 left-0 w-64 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
                          <div className="p-3">
                            <div className="text-xs text-gray-600 mb-3">
                              Receive different types of work. Each type will have different form fields depending on what kind of information you want to collect.{' '}
                              <a href="#" className="text-blue-600 hover:underline">How to create a form</a>
                            </div>
                            <div className="text-xs font-medium text-gray-900 mb-2">Types</div>
                            <div className="space-y-1">
                              {workTypeOptions.map((option) => {
                                const IconComponent = option.icon;
                                return (
                                  <button
                                    key={option.value}
                                    onClick={() => handleTypeChange(option.value)}
                                    className="w-full flex items-center space-x-2 px-2 py-2 rounded hover:bg-gray-100 text-left"
                                  >
                                    <IconComponent className={`w-4 h-4 ${option.color}`} />
                                    <span className="text-sm">{option.label}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center space-x-1 text-sm text-green-600">
                      {isSaving ? (
                        <>
                          <div className="w-4 h-4 border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
                          <span>Saving...</span>
                        </>
                      ) : showSavedIndicator ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>All changes saved</span>
                        </>
                      ) : (
                        <>
                          <Check className="w-4 h-4" />
                          <span>All changes saved</span>
                        </>
                      )}
                    </div>

                  </div>

                  {/* Right side - Action buttons */}
                  <div className="flex items-center space-x-2">
                    <div className="relative" ref={actionsMenuRef}>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="border border-gray-300"
                        onClick={handleActionsMenuClick}
                      >
                        <MoreHorizontal className="w-4 h-4" />
                      </Button>

                      {/* Actions Menu */}
                      {showActionsMenu && existingForm && (
                        <div className="absolute right-0 top-full mt-2 w-48 bg-white border border-gray-200 rounded-md shadow-lg z-50">
                          <button
                            onClick={handleToggleFormStatus}
                            className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center space-x-3"
                          >
                            <Power className="w-4 h-4" />
                            <span>{existingForm.isActive ? 'Deactivate form' : 'Activate form'}</span>
                          </button>
                          <button
                            onClick={handleDeleteForm}
                            className="w-full text-left px-4 py-2 text-sm flex items-center space-x-3"
                          >
                            <Trash2 className="w-4 h-4" />
                            <span>Delete form</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Project Title */}
                <div className="mb-2">
                  <Input
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleImmediateSave();
                        (e.target as HTMLInputElement).blur();
                      }
                    }}
                    className="text-xl font-semibold border-none shadow-none px-1 py-1 bg-transparent hover:bg-gray-50 focus:bg-white focus:border-gray-300"
                    placeholder="Enter form name"
                  />
                </div>

                {/* Project Description */}
                <div>
                  <Input
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleImmediateSave();
                        (e.target as HTMLInputElement).blur();
                      }
                    }}
                    className="text-sm text-gray-600 border-none shadow-none px-1 py-1 bg-transparent hover:bg-gray-50 focus:bg-white focus:border-gray-300"
                    placeholder="Enter form description"
                  />
                </div>
              </div>
            </div>

            {/* Summary field is now rendered from formBuilder.formFields below */}

            {/* Added Form Fields */}
            {formBuilder.formFields.map((field) => {
              // Get icon component based on field label (we'll need to map this)
              const getFieldIcon = (label: string) => {
                const fieldMapping: { [key: string]: string } = {
                  'Assignee': 'User',
                  'Attachment': 'Paperclip',
                  'Description': 'MoreHorizontal',
                  'Due date': 'Calendar',
                  'Labels': 'Tag',
                  'Parent': 'MoreHorizontal',
                  'Priority': 'Target',
                  'Sprint': 'MoreHorizontal',
                  'Start date': 'Calendar',
                  'Story point estimate': 'Hash',
                  'Team': 'Users',
                };
                return getIconComponent(fieldMapping[label] || 'MoreHorizontal');
              };
              const IconComponent = getFieldIcon(field.label);
              return (
                <div
                  key={field.id}
                  className="bg-white rounded-lg border border-gray-200 pt-6 cursor-pointer"
                  onClick={(e) => {
                    const target = e.target as HTMLElement;
                    if (!target.closest('button') && !target.closest('input') && !target.closest('a')) {
                      handleToggleFieldExpanded(field.id);
                    }
                  }}
                >
                  <div className="flex items-center space-x-2 mb-2 px-1">
                    <GripVertical className="w-4 h-4 text-gray-400" />
                    {editingFieldLabels.has(field.id) ? (
                      <div className="flex items-center space-x-2 flex-1">
                        <Input
                          defaultValue={field.label}
                          className="text-sm px-2 py-0"
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              handleSaveFieldLabel(field.id, (e.target as HTMLInputElement).value);
                            }
                            if (e.key === 'Escape') {
                              setEditingFieldLabels(prev => {
                                const newSet = new Set(prev);
                                newSet.delete(field.id);
                                return newSet;
                              });
                            }
                          }}
                          onBlur={(e) => {
                            handleSaveFieldLabel(field.id, e.target.value);
                          }}
                        />
                      </div>
                    ) : (
                      <h3
                        className="text-sm font-medium text-gray-900 cursor-pointer hover:bg-gray-50 px-1 py-0.5 rounded"
                        onClick={() => handleEditFieldLabel(field.id)}
                      >
                        {field.label}{field.required && <span className="text-red-500">*</span>}
                      </h3>
                    )}
                  </div>

                  <div className="mb-4 ml-2">
                    {editingFieldDescriptions.has(field.id) ? (
                      <Input
                        defaultValue={field.description}
                        placeholder="Add a description"
                        className="text-sm px-2 py-0"
                        autoFocus
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            handleSaveFieldDescription(field.id, (e.target as HTMLInputElement).value);
                          }
                          if (e.key === 'Escape') {
                            setEditingFieldDescriptions(prev => {
                              const newSet = new Set(prev);
                              newSet.delete(field.id);
                              return newSet;
                            });
                          }
                        }}
                        onBlur={(e) => {
                          handleSaveFieldDescription(field.id, e.target.value);
                        }}
                      />
                    ) : (
                      <Button
                        className="text-sm hover:underline rounded-lg relative text-gray-400"
                        onClick={() => handleEditFieldDescription(field.id)}
                      >
                        {field.description || 'Add a description'}
                      </Button>
                    )}
                  </div>

                  <div className="bg-gray-50 px-4 rounded-lg relative">
                    {field.type === 'dropdown' && field.options ? (
                      <div className="bg-gray-100 rounded-lg p-4 mb-4">
                        <div className="text-sm font- text-gray-500 mb-3">Options</div>
                        <div className="space-y-2">
                          {field.options.map((option, index) => (
                            <div key={index} className="text-lg text-gray-400">
                              {option}
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="text-sm text-gray-400 border border-gray-200 px-2 py-4 rounded-xl mb-4">
                        Answer will be written here
                      </div>
                    )}
                  </div>

                  {expandedFields.has(field.id) && (
                    <div className="mt-4 flex items-center justify-between px-4 py-3 border border-gray-200 rounded-lg bg-white">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleFieldRequired(field.id);
                          }}
                          className="cursor-pointer"
                        >
                          {field.required ? (
                            <ToggleRight className="w-6 h-6 text-black" />
                          ) : (
                            <ToggleLeft className="w-6 h-6 text-black" />
                          )}
                        </button>
                        <span className="text-sm font-medium text-gray-900">Required</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-gray-400 hover:text-red-500 p-1"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteFormField(field.id);
                        }}
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}

            {/* Drop Zone */}
            <div
              className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${isDragOver
                ? 'border-blue-400 bg-blue-50'
                : 'border-gray-300 bg-gray-50'
                }`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <div className="text-gray-500 text-sm">
                {isDragOver ? 'Drop field here' : 'Drag another field here'}
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* Right Sidebar - Fields Panel */}
      <div className="w-80 bg-white shadow flex flex-col mt-8 overflow-scroll">
        <div className="p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-2">Fields</h2>
          <p className="text-sm text-gray-600 mb-1">
            Drag fields to build your custom form.
          </p>
        </div>

        <div className="flex-1 px-6">
          <div className="space-y-1">
            {availableFieldTypes.map((field, index) => {
              const IconComponent = field.icon;
              const fieldKey = `${field.type}-${field.label}`;
              return (
                <div key={index} className="relative">
                  <div
                    className="flex items-center space-x-3 p-3 py-1 border border-gray-200 rounded-lg hover:border-gray-300 hover:bg-gray-50 cursor-grab active:cursor-grabbing transition-colors"
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('text/plain', JSON.stringify({
                        type: field.type,
                        label: field.label,
                        isCustom: false
                      }));
                    }}
                  >
                    <div
                      className="flex items-center justify-center w-5 h-5 cursor-pointer hover:bg-gray-200 rounded"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowAddToFormMenu(showAddToFormMenu === fieldKey ? null : fieldKey);
                      }}
                    >
                      <GripVertical className="w-4 h-4 text-gray-400" />
                    </div>
                    <IconComponent className="w-4 h-4 text-gray-600" />
                    <span className="text-sm font-medium text-gray-900 flex-1">
                      {field.label}
                    </span>
                  </div>

                  {/* Add to form menu */}
                  {showAddToFormMenu === fieldKey && (
                    <div className="absolute left-0 top-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg z-50 min-w-32">
                      <button
                        onClick={() => handleAddToForm(field)}
                        className="w-full px-3 py-2 text-left text-sm hover:bg-gray-50 rounded-md"
                      >
                        Add to form
                      </button>
                      {/* <button
                        onClick={() => {
                          handleEditExistingField(field);
                          setShowAddToFormMenu(null);
                        }}
                        className="w-full px-3 py-2 text-left text-sm hover:bg-gray-50 rounded-md border-t border-gray-100"
                      >
                        Edit field
                      </button> */}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Created custom fields */}
            {availableCustomFields.map((field) => {
              const fieldTypeConfig = createFieldTypes.find(t => t.type === field.type);
              const IconComponent = fieldTypeConfig?.icon || List;
              const fieldKey = `custom-${field.id}`;
              return (
                <div key={field.id} className="relative">
                  <div
                    className="flex items-center space-x-3 p-3 py-1 border border-gray-200 rounded-lg hover:border-gray-300 hover:bg-gray-50 cursor-grab active:cursor-grabbing transition-colors"
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('text/plain', JSON.stringify({
                        type: field.type,
                        label: field.label,
                        isCustom: true,
                        customFieldId: field.id
                      }));
                    }}
                  >
                    <div
                      className="flex items-center justify-center w-5 h-5 cursor-pointer hover:bg-gray-200 rounded"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowAddToFormMenu(showAddToFormMenu === fieldKey ? null : fieldKey);
                      }}
                    >
                      <GripVertical className="w-4 h-4 text-gray-400" />
                    </div>
                    <IconComponent className="w-4 h-4 text-gray-600" />
                    <span className="text-sm font-medium text-gray-900 flex-1">
                      {field.label}
                    </span>
                  </div>

                  {/* Add to form menu */}
                  {showAddToFormMenu === fieldKey && (
                    <div className="absolute left-0 top-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg z-50 min-w-32">
                      <button
                        onClick={() => handleAddToForm(field)}
                        className="w-full px-3 py-2 text-left text-sm hover:bg-gray-50 rounded-md"
                      >
                        Add to form
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-6">
            <Button
              className="w-full bg-blue-600 hover:bg-blue-700 text-white"
              onClick={handleCreateNewField}
            >
              <Plus className="w-4 h-4 mr-2" />
              Create new field
            </Button>
          </div>
        </div>
      </div>

      {/* Create Field Modal */}
      {showCreateFieldModal && (
        <div className="w-96 bg-white shadow-xl border-l border-gray-200 flex flex-col overflow-scroll mt-8">
          <div className="flex flex-col h-full">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">
                {fieldCreationMode === 'edit' ? 'Edit field' : 'Create a field'}
              </h2>
              <div className="flex items-center space-x-2">
                {fieldCreationMode === 'edit' && (
                  <div className="flex items-center space-x-1 text-sm text-green-600">
                    <Check className="w-4 h-4" />
                    <span>All changes saved</span>
                  </div>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleCloseCreateFieldModal}
                  className="p-1"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Modal Content */}
            <div className="flex-1 p-6 overflow-y-auto">
              <div className="space-y-6">
                <div className="text-sm text-gray-600">
                  Required fields are marked with an asterisk *
                </div>

                {/* Field Type */}
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Field type *
                  </label>
                  <div className="relative">
                    <button
                      onClick={() => setShowFieldTypeDropdown(!showFieldTypeDropdown)}
                      className="w-full flex items-center justify-between px-3 py-2 border border-gray-300 rounded-md hover:border-gray-400 transition-colors"
                      disabled={isCreatingField}
                    >
                      <div className="flex items-center space-x-2">
                        {selectedFieldType ? (
                          <>
                            {(() => {
                              const selectedType = createFieldTypes.find(t => t.type === selectedFieldType);
                              const IconComponent = selectedType?.icon || List;
                              return <IconComponent className="w-4 h-4 text-gray-600" />;
                            })()}
                            <span className="text-sm">
                              {createFieldTypes.find(t => t.type === selectedFieldType)?.label || 'Select field type'}
                            </span>
                          </>
                        ) : (
                          <span className="text-sm text-gray-500">Select field type</span>
                        )}
                      </div>
                      <ChevronDown className="w-4 h-4 text-gray-400" />
                    </button>

                    {showFieldTypeDropdown && (
                      <div className="absolute top-full mt-1 left-0 right-0 bg-white border border-gray-200 rounded-md shadow-lg z-50 max-h-60 overflow-y-auto">
                        {createFieldTypes.map((type) => {
                          const IconComponent = type.icon;
                          return (
                            <button
                              key={type.type}
                              onClick={() => handleFieldTypeSelect(type.type)}
                              className="w-full flex items-center space-x-2 px-3 py-2 hover:bg-gray-50 text-left"
                            >
                              <IconComponent className="w-4 h-4 text-gray-600" />
                              <span className="text-sm">{type.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Field Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Field name *
                  </label>
                  <Input
                    value={fieldName}
                    onChange={(e) => setFieldName(e.target.value)}
                    placeholder="Enter field name"
                    disabled={isCreatingField}
                  />

                  {/* Buttons right below field name - only show in create mode */}
                  {fieldCreationMode === 'create' && (
                    <div className="flex space-x-3 mt-4">
                      <Button
                        onClick={handleSaveNewField}
                        disabled={!fieldName.trim() || !selectedFieldType || isCreatingField}
                        className="bg-blue-600 hover:bg-blue-700 text-white disabled:bg-gray-300 disabled:text-gray-500 px-4 py-2 text-sm font-medium rounded-md"
                      >
                        {isCreatingField ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Creating...
                          </>
                        ) : (
                          'Create'
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={handleCloseCreateFieldModal}
                        disabled={isCreatingField}
                        className="text-gray-600 hover:text-gray-800 px-4 py-2 text-sm font-medium"
                      >
                        Cancel
                      </Button>
                    </div>
                  )}
                </div>



                {/* Options for Dropdown - only show in edit mode */}
                {fieldCreationMode === 'edit' && selectedFieldType === 'dropdown' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2">
                      Options
                    </label>
                    <div className="space-y-2">
                      {fieldOptions.map((option, index) => (
                        <div key={index} className="flex items-center space-x-2">
                          <Hash className="w-4 h-4 text-gray-400" />
                          <Input
                            value={option}
                            onChange={(e) => handleOptionChange(index, e.target.value)}
                            className="flex-1"
                          />
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteOption(index)}
                            className="p-1 text-gray-400 hover:text-red-500"
                            disabled={fieldOptions.length <= 1}
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      ))}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleAddOption}
                        className="text-blue-600 hover:text-blue-700"
                      >
                        <Plus className="w-4 h-4 mr-1" />
                        Add option
                      </Button>
                    </div>
                  </div>
                )}

                {/* Delete Field Button (only in edit mode) */}
                {fieldCreationMode === 'edit' && (
                  <div className="pt-4 border-t border-gray-200">
                    <Button
                      variant="ghost"
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      onClick={() => {
                        const field = allCustomFields.find(f => f.type === selectedFieldType && f.label === fieldName);
                        if (field) {
                          handleDeleteCreatedField(field.id);
                          handleCloseCreateFieldModal();
                        }
                      }}
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete field
                    </Button>
                  </div>
                )}
              </div>
            </div>


          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-start justify-center pt-20 z-50">
          <div className="bg-white rounded-lg p-6 max-w-xl w-full mx-4 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center">
                  <Trash2 className="w-4 h-4 text-red-600" />
                </div>
                <h3 className="text-lg font-medium text-gray-900">Delete form?</h3>
              </div>
              <button
                onClick={cancelDelete}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="mb-6">
              <p className="text-sm text-gray-900 mb-2">
                You're about to permanently delete <strong>{existingForm?.name}</strong>. Work you have already received through this form will not be affected.
              </p>
              <p className="text-sm text-gray-600">
                People you've shared this form with won't be able to use this form anymore.
              </p>
            </div>
            <div className="flex justify-end space-x-3">
              <Button
                variant="outline"
                onClick={cancelDelete}
                className="px-4 py-2"
              >
                Cancel
              </Button>
              <Button
                onClick={confirmDelete}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white"
              >
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Deactivate Confirmation Modal */}
      {showDeactivateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-start justify-center pt-20 z-50">
          <div className="bg-white rounded-lg p-6 max-w-xl w-full mx-4 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 flex items-center justify-center">
                  <span className="text-orange-600 text-lg">⚠️</span>
                </div>
                <h3 className="text-lg font-medium text-gray-900">Deactivate this form?</h3>
              </div>
              <button
                onClick={cancelDeactivate}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-gray-600 mb-6">
              Deactivating a form means it can't be accessed by anyone, even users with the link. You can activate it again at any time.
            </p>
            <div className="flex justify-end space-x-3">
              <Button
                variant="outline"
                onClick={cancelDeactivate}
                className="px-4 py-2"
              >
                Cancel
              </Button>
              <Button
                onClick={confirmDeactivate}
                className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white"
              >
                Deactivate
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
} 