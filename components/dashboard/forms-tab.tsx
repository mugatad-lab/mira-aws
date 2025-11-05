'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Plus, Zap, Square, BookOpen, Bug, PlusSquare, CheckSquare, MoreHorizontal, Power, Trash2, X, Ban, Target, Tags } from 'lucide-react';
import { useAppState } from '@/hooks/use-app-state';
import { TicketType, Form } from '@/hooks/types';
import { useRouter } from 'next/navigation';

// Work type options matching the create ticket modal
const workTypeOptions: Array<{
  value: TicketType
  label: string
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>
  color: string
}> = [
    { value: TicketType.Epic, label: 'Epic', icon: Zap, color: 'text-purple-600' },
    { value: TicketType.Task, label: 'Task', icon: Square, color: 'text-blue-600' },
    { value: TicketType.Story, label: 'Story', icon: BookOpen, color: 'text-green-600' },
    { value: TicketType.Bug, label: 'Bug', icon: Bug, color: 'text-red-600' },
    { value: TicketType.Subtask, label: 'Subtask', icon: PlusSquare, color: 'text-green-600' },
    { value: TicketType.Request, label: 'Request', icon: Target, color: 'text-orange-600' },
    { value: TicketType.Feature, label: 'Feature', icon: Tags, color: 'text-indigo-600' },
  ];

// Form card component
function FormCard({ form }: { form: Form }) {
  const router = useRouter();
  const { state, dispatch } = useAppState();
  const [showContextMenu, setShowContextMenu] = useState(false);
  const showDeactivateModal = state.uiState.modals.deactivateForm;
  const showDeleteModal = state.uiState.modals.deleteForm;
  const contextMenuRef = useRef<HTMLDivElement>(null);

  const getTypeIcon = (type: TicketType) => {
    const option = workTypeOptions.find(opt => opt.value === type);
    return option ? option.icon : Square;
  };

  const getTypeColor = (type: TicketType) => {
    const option = workTypeOptions.find(opt => opt.value === type);
    return option ? option.color : 'text-blue-600';
  };

  const getBackgroundColor = (type: TicketType) => {
    switch (type) {
      case TicketType.Epic:
        return 'bg-purple-100';
      case TicketType.Task:
        return 'bg-blue-100';
      case TicketType.Story:
        return 'bg-green-100';
      case TicketType.Bug:
        return 'bg-red-100';
      case TicketType.Subtask:
        return 'bg-green-100';
      case TicketType.Request:
        return 'bg-orange-100';
      case TicketType.Feature:
        return 'bg-indigo-100';
      default:
        return 'bg-blue-100';
    }
  };

  const TypeIcon = getTypeIcon(form.type);
  const typeColor = getTypeColor(form.type);
  const backgroundColor = getBackgroundColor(form.type);

  const handleFormClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('.context-menu')) {
      return;
    }

    console.log('🔧 FormCard - Clicked form:', form.id, form.name);

    // Directly dispatch the form to open it in the form builder
    dispatch({
      type: 'OPEN_FORM_BUILDER',
      payload: { type: form.type, form: form }
    });

    // Navigate to form builder (URL is for navigation only)
    router.push(`/projects/${form.project.id}/forms/form-builder?type=${form.type}&formId=${form.id}`);
  };

  const handleContextMenuClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowContextMenu(!showContextMenu);
  };

  const handleToggleFormStatus = () => {
    setShowContextMenu(false);
    if (form.isActive) {
      dispatch({ type: 'SET_MODAL_OPEN', payload: { modal: 'deactivateForm', isOpen: true } });
    } else {
      dispatch({ type: 'ACTIVATE_FORM', payload: form.id });
    }
  };

  const handleDeleteForm = () => {
    setShowContextMenu(false);
    dispatch({ type: 'SET_MODAL_OPEN', payload: { modal: 'deleteForm', isOpen: true } });
  };

  const confirmDeactivate = () => {
    dispatch({ type: 'DEACTIVATE_FORM', payload: form.id });
    dispatch({ type: 'SET_MODAL_OPEN', payload: { modal: 'deactivateForm', isOpen: false } });
  };

  const cancelDeactivate = () => {
    dispatch({ type: 'SET_MODAL_OPEN', payload: { modal: 'deactivateForm', isOpen: false } });
  };

  const confirmDelete = () => {
    dispatch({ type: 'DELETE_FORM', payload: form.id });
    dispatch({ type: 'SET_MODAL_OPEN', payload: { modal: 'deleteForm', isOpen: false } });
  };

  const cancelDelete = () => {
    dispatch({ type: 'SET_MODAL_OPEN', payload: { modal: 'deleteForm', isOpen: false } });
  };

  // Handle click outside to close context menu
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (contextMenuRef.current && !contextMenuRef.current.contains(event.target as Node)) {
        setShowContextMenu(false);
      }
    };

    if (showContextMenu) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [showContextMenu]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = now.getTime() - date.getTime();

    // Create the relative time formatter
    const rtf = new Intl.RelativeTimeFormat('en', {
      numeric: 'auto',
      style: 'long'
    });

    // Calculate time differences
    const diffSeconds = Math.floor(diffTime / 1000);
    const diffMinutes = Math.floor(diffTime / (1000 * 60));
    const diffHours = Math.floor(diffTime / (1000 * 60 * 60));
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    const diffWeeks = Math.floor(diffDays / 7);
    const diffMonths = Math.floor(diffDays / 30);
    const diffYears = Math.floor(diffDays / 365);

    // Return appropriate relative time format
    if (Math.abs(diffSeconds) < 60) {
      return rtf.format(-diffSeconds, 'second');
    } else if (Math.abs(diffMinutes) < 60) {
      return rtf.format(-diffMinutes, 'minute');
    } else if (Math.abs(diffHours) < 24) {
      return rtf.format(-diffHours, 'hour');
    } else if (Math.abs(diffDays) < 7) {
      return rtf.format(-diffDays, 'day');
    } else if (Math.abs(diffWeeks) < 4) {
      return rtf.format(-diffWeeks, 'week');
    } else if (Math.abs(diffMonths) < 12) {
      return rtf.format(-diffMonths, 'month');
    } else {
      return rtf.format(-diffYears, 'year');
    }
  };

  return (
    <div className="relative">
      <div
        className={`border border-gray-200 rounded-lg overflow-hidden hover:shadow-md transition-shadow cursor-pointer bg-white ${!form.isActive ? 'opacity-60 grayscale' : ''
          }`}
        onClick={handleFormClick}
      >
        {/* Form type header with colored background */}
        <div className={`h-36 ${!form.isActive ? 'bg-gray-200' : backgroundColor} flex items-center justify-center relative`}>
          <div className="bg-white p-3 rounded-lg shadow-sm">
            <img
              src="/form-descr.svg"
              alt="Form"
              className="w-24 h-15"
            />
          </div>
          {/* Disabled icon overlay for deactivated forms */}
          {!form.isActive && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="bg-white rounded-full p-1 shadow-md">
                <Ban className="w-6 h-6 text-gray-500" />
              </div>
            </div>
          )}
        </div>

        {/* Form details */}
        <div className="p-4">
          <div className="flex items-start justify-between mb-2">
            <h3 className="font-medium text-gray-900 text-sm truncate flex-1 mr-2">
              {form.name}
            </h3>
          </div>

          <p className="text-xs text-gray-500 mb-3">
            Last edited {formatDate(form.updatedAt)} by you
          </p>

          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <TypeIcon className={`w-4 h-4 ${typeColor}`} />
              <span className="text-xs font-medium text-gray-700 capitalize">{form.type}</span>
            </div>
            <div className="flex items-center space-x-1">
              {!form.isActive && (
                <div className="inset-0 flex items-center justify-center">
                  <div className="bg-white rounded-full p-1">
                    <Ban className="w-4 h-4 text-gray-500" />
                  </div>
                </div>
              )}

              <button
                className="text-gray-400 hover:text-gray-600 p-1 border border-gray-300"
                onClick={handleContextMenuClick}
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Context Menu positioned below the card */}
      <div className="relative" ref={contextMenuRef}>
        {showContextMenu && (
          <div className="context-menu absolute right-0 top-2 w-48 bg-white border border-gray-200 rounded-md shadow-lg z-10">
            <button
              onClick={handleToggleFormStatus}
              className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center space-x-3"
            >
              <Ban className="w-4 h-4" />
              <span>{form.isActive ? 'Deactivate form' : 'Activate form'}</span>
            </button>
            <button
              onClick={handleDeleteForm}
              className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 flex items-center space-x-3"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete form</span>
            </button>
          </div>
        )}
      </div>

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
                You're about to permanently delete <strong>{form.name}</strong>. Work you have already received through this form will not be affected.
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
    </div>
  );
}

export default function FormsTab() {
  const { state, dispatch } = useAppState();
  const { forms } = state.jiraState;
  const router = useRouter();

  // Local state for UI controls
  const [showTypeDropdown, setShowTypeDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Filter forms for current project
  const currentProject = state.uiState.currentProject;
  const projectForms = forms.filter(form =>
    currentProject && form.project.id === currentProject.id
  );

  // Handle click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowTypeDropdown(false);
      }
    };

    if (showTypeDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [showTypeDropdown]);

  const handleCreateForm = () => {
    setShowTypeDropdown(true);
  };

  const handleTypeSelect = (type: TicketType) => {
    const currentProject = state.uiState.currentProject;

    if (!currentProject) {
      console.error('No current project available');
      return;
    }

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
    const formId = `FORM-${currentProject.key}-${nextNumber}`;
    const formName = `${currentProject.name} - ${type} Form`;
    const formDescription = currentProject.description || 'Add help text and instructions to fill in this form';

    const newForm = {
      id: formId,
      name: formName,
      description: formDescription,
      type: type,
      project: currentProject,
      fields: [],
      isActive: true,
      submissionCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    dispatch({
      type: 'CREATE_FORM',
      payload: newForm,
    });

    dispatch({
      type: 'OPEN_FORM_BUILDER',
      payload: { type: type, form: newForm }
    });

    router.push(`/projects/${currentProject.id}/forms/form-builder?type=${type}`);

    setShowTypeDropdown(false);
  };

  // Show forms grid if forms exist, otherwise show empty state
  if (projectForms.length > 0) {
    return (
      <div className="flex-1 bg-neutral-50 overflow-auto">
        <div className="h-full flex flex-col p-8">
          {/* Header Section - Left Aligned */}
          <div className="flex items-end justify-between mb-8">
            <div className="text-left">
            </div>

            {/* Create Form Button */}
            <div className="relative" ref={dropdownRef}>
              <Button
                onClick={handleCreateForm}
                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-md flex items-center space-x-2 text-base"
              >
                <Plus className="w-5 h-5" />
                <span>Create form</span>
              </Button>

              {/* Type Selection Dropdown */}
              {showTypeDropdown && (
                <div className="absolute top-full right-0 mt-2 w-80 bg-white border border-gray-200 rounded-md shadow-lg z-10">
                  <div className="p-4">
                    <div className="mb-4">
                      <p className="text-sm text-gray-600 mb-2">
                        Receive different types of work. Each type will have different form fields
                        depending on what kind of information you want to collect.{' '}
                        <a href="#" className="text-blue-600 hover:underline">How to create a form</a>
                      </p>
                    </div>

                    <div className="mb-4">
                      <h4 className="text-sm font-medium text-gray-900 mb-3">Types</h4>
                      <div className="space-y-2">
                        {workTypeOptions.map((option) => {
                          const Icon = option.icon;
                          const isTask = option.value === TicketType.Task;
                          return (
                            <button
                              key={option.value}
                              onClick={() => handleTypeSelect(option.value)}
                              className={`w-full flex items-center space-x-3 p-3 border rounded-lg transition-colors text-left border-gray-200 hover:border-blue-300 hover:bg-blue-50`}
                            >
                              {isTask ? (
                                <CheckSquare className="w-4 h-4 text-blue-600" />
                              ) : (
                                <Icon className={`w-4 h-4 ${option.color}`} />
                              )}
                              <span className="text-sm font-medium text-gray-900">{option.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Forms Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6">
            {projectForms.map((form) => (
              <FormCard key={form.id} form={form} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Empty state (original implementation)
  return (
    <div className="flex-1 bg-neutral-50 overflow-auto">
      <div className="h-full flex flex-col p-8">
        {/* Header Section - Left Aligned */}
        <div className="text-left">
          <h1 className="text-3xl font-semibold text-gray-600 mb-2">
            The simple way to collect and track work requests
          </h1>
          <p className="text-gray-600">
            Use forms to seamlessly create work from stakeholder requests.
          </p>
        </div>

        {/* Centered Content Container */}
        <div className="flex-1 flex flex-col items-center justify-center mb-40">

          {/* SVG Illustration */}
          <div className="mb-12">
            <img
              src="/forms-instructions-jira.svg"
              alt="Forms workflow illustration"
              className="w-full max-w-2xl h-auto"
            />
          </div>

          {/* Feature Cards */}
          <div className="flex items-center justify-center space-x-16 mb-12">
            {/* Capture Details Card */}
            <div className="text-center">
              <h3 className="font-medium text-gray-900 mb-1">Capture key details</h3>
              <p className="text-sm text-gray-600">and raise requests</p>
            </div>

            {/* Prioritize Work Card */}
            <div className="text-center">
              <h3 className="font-medium text-gray-900 mb-1">Prioritize work</h3>
              <p className="text-sm text-gray-600">on your board or list</p>
            </div>
          </div>

          {/* Create Form Button with Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <Button
              onClick={handleCreateForm}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-md flex items-center space-x-2 text-base"
            >
              <Plus className="w-5 h-5" />
              <span>Create form</span>
            </Button>

            {/* Type Selection Dropdown */}
            {showTypeDropdown && (
              <div className="absolute bottom-full left-1/8 transform -translate-x-1 mb-2 w-80 bg-white border border-gray-200 rounded-md shadow-lg z-10">
                <div className="p-4">
                  <div className="mb-4">
                    <p className="text-sm text-gray-600 mb-2">
                      Receive different types of work. Each type will have different form fields
                      depending on what kind of information you want to collect.{' '}
                      <a href="#" className="text-blue-600 hover:underline">How to create a form</a>
                    </p>
                  </div>

                  <div className="mb-4">
                    <h4 className="text-sm font-medium text-gray-900 mb-3">Types</h4>
                    <div className="space-y-2">
                      {workTypeOptions.map((option) => {
                        const Icon = option.icon;
                        const isTask = option.value === TicketType.Task;
                        return (
                          <button
                            key={option.value}
                            onClick={() => handleTypeSelect(option.value)}
                            className={`w-full flex items-center space-x-3 p-3 border rounded-lg transition-colors text-left border-gray-200 hover:border-blue-300 hover:bg-blue-50`}
                          >
                            {isTask ? (
                              <CheckSquare className="w-4 h-4 text-blue-600" />
                            ) : (
                              <Icon className={`w-4 h-4 ${option.color}`} />
                            )}
                            <span className="text-sm font-medium text-gray-900">{option.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
} 