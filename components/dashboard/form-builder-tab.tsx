'use client';

import { useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAppState } from '@/hooks/use-app-state';
import { TicketType } from '@/hooks/types';
import FormBuilder from '@/components/forms/form-builder';

export default function FormBuilderTab() {
  const { state, dispatch } = useAppState();
  const searchParams = useSearchParams();

  // Initialize form builder state when component mounts
  useEffect(() => {
    if (!state.uiState.formBuilder.isOpen) {
      // Check if a form was already set by the card click
      if (state.uiState.formBuilder.currentForm) {
        // Form is already loaded, just ensure it's open
        dispatch({
          type: 'OPEN_FORM_BUILDER',
          payload: { 
            type: state.uiState.formBuilder.currentForm.type, 
            form: state.uiState.formBuilder.currentForm 
          }
        });
      } else {
        // No form pre-loaded, check URL parameters
        const typeParam = searchParams.get('type');
        const formIdParam = searchParams.get('formId');
        const selectedType = typeParam ? (typeParam as TicketType) : TicketType.Task;

        // If formId is provided, find and pass the specific form
        if (formIdParam) {
          const specificForm = state.jiraState.forms.find(form => form.id === formIdParam);
          if (specificForm) {
            dispatch({
              type: 'OPEN_FORM_BUILDER',
              payload: { type: selectedType, form: specificForm }
            });
          } else {
            dispatch({
              type: 'OPEN_FORM_BUILDER',
              payload: { type: selectedType }
            });
          }
        } else {
          // No specific form requested
          dispatch({
            type: 'OPEN_FORM_BUILDER',
            payload: { type: selectedType }
          });
        }
      }
    }
  }, [dispatch, state.uiState.formBuilder.isOpen, searchParams, state.jiraState.forms]);

  return (
    <div className="flex-1 bg-neutral-50 overflow-hidden">
      <FormBuilder isPage={true} />
    </div>
  );
} 