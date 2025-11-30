'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { MoreHorizontal, Settings, Trash2, UserPlus } from 'lucide-react';
import { useAppState } from '@/hooks/use-app-state';
import { type Project } from '@/hooks/types';
import DeleteProjectModal from '@/components/ticket/delete-project-modal';
import AddPeopleModal from '@/components/ticket/add-people-modal';
import { 
  getUserRoleInProject, 
  canUserAccessProjectSettings, 
  canUserManageProjectMembers, 
  canUserDeleteProject 
} from '@/lib/utils/access-control';

interface ProjectItemProps {
  project: Project;
  selectedProjectId: string;
}

export default function ProjectItem({ project, selectedProjectId }: ProjectItemProps) {
  const { state, dispatch } = useAppState();
  const router = useRouter();
  const [showDropdown, setShowDropdown] = useState(false);
  const isAddPeopleModalOpen = state.uiState.modals.addPeople && state.uiState.pendingAddPeopleProjectId === project.id;
  const isDeleteModalOpen = state.uiState.modals.deleteProject && state.uiState.pendingDeleteProjectId === project.id;
  const [isDeleting, setIsDeleting] = useState(false);

  // Get current user and their role in this project
  const currentUser = state.jiraState.users[0]; // In a real app, this would come from auth
  const userRole = getUserRoleInProject(project, currentUser?.id);
  
  // Check permissions
  const canAccessSettings = userRole ? canUserAccessProjectSettings(userRole) : false;
  const canManageMembers = userRole ? canUserManageProjectMembers(userRole) : false;
  const canDeleteProj = userRole ? canUserDeleteProject(userRole) : false;
  
  // Only show dropdown if user has any permissions
  const hasAnyPermissions = canAccessSettings || canManageMembers || canDeleteProj;
  
  const handleDeleteProject = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dispatch({ type: 'SET_PENDING_DELETE_PROJECT_ID', payload: project.id });
    dispatch({ type: 'SET_MODAL_OPEN', payload: { modal: 'deleteProject', isOpen: true } });
    setShowDropdown(false);
  };
  
  const handleAddPeople = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dispatch({ type: 'SET_PENDING_ADD_PEOPLE_PROJECT_ID', payload: project.id });
    dispatch({ type: 'SET_MODAL_OPEN', payload: { modal: 'addPeople', isOpen: true } });
    setShowDropdown(false);
  };
  
  const confirmDeleteProject = async () => {
    setIsDeleting(true);
    try {
      // Compute next project route before deletion
      const projects = state.jiraState.projects;
      const deletedIndex = projects.findIndex(p => p.id === project.id);
      const remaining = projects.filter(p => p.id !== project.id);
      const nextId = remaining.length > 0
        ? remaining[Math.min(Math.max(deletedIndex, 0), remaining.length - 1)].id
        : null;

      dispatch({ type: 'DELETE_PROJECT', payload: project.id });

      // Navigate to next project's board if available
      if (nextId) {
        router.push(`/projects/${nextId}/board`);
      } else {
        router.push('/projects/manage');
      }
    } catch (error) {
      console.error('Failed to delete project:', error);
    } finally {
      setIsDeleting(false);
      dispatch({ type: 'SET_PENDING_DELETE_PROJECT_ID', payload: null });
      dispatch({ type: 'SET_MODAL_OPEN', payload: { modal: 'deleteProject', isOpen: false } });
    }
  };

  
  return (
    <div className="relative">
      <div className="flex items-center">
        <Link 
          href={`/projects/${project.id}/board`} 
          onClick={() => dispatch({ type: 'SET_CURRENT_PROJECT', payload: project })}
          className="flex-1"
        >
          <div className={`flex items-center px-2 py-1.5 rounded-sm hover:bg-neutral-50 ${selectedProjectId === project.id ? 'bg-neutral-100' : ''}`}>
            <div className="w-5 h-5 rounded-sm bg-primary-100 flex items-center justify-center mr-2">
              <span className="text-xs font-medium text-primary-600">
                {project.key.substring(0, 1)}
              </span>
            </div>
            <span className="text-sm text-text-secondary">
              {project.name}
            </span>
          </div>
        </Link>
        {hasAnyPermissions && (
          <Button
            variant="ghost"
            size="sm"
            className="w-6 h-6 p-0 flex items-center justify-center rounded-sm hover:bg-neutral-50"
            onClick={(e) => {
              e.stopPropagation();
              setShowDropdown(!showDropdown);
            }}
          >
            <MoreHorizontal className="w-3 h-3" />
          </Button>
        )}
      </div>
      
      {/* Dropdown menu */}
      {showDropdown && hasAnyPermissions && (
        <div 
          className="absolute right-0 mt-1 py-1 bg-white rounded-md shadow-lg border border-border-primary z-50 w-40"
          onMouseLeave={() => setShowDropdown(false)}
        >
          {/* {canAccessSettings && (
            <Link href={`/projects/${project.id}/settings`}>
              <div className="flex items-center px-3 py-1.5 hover:bg-neutral-50 cursor-pointer">
                <Settings className="w-3 h-3 mr-2" />
                <span className="text-xs">Project Settings</span>
              </div>
            </Link>
          )} */}
          {canManageMembers && (
            <div 
              className="flex items-center px-3 py-1.5 hover:bg-neutral-50 cursor-pointer"
              onClick={handleAddPeople}
            >
              <UserPlus className="w-3 h-3 mr-2" />
              <span className="text-xs">Add people</span>
            </div>
          )}
          {canDeleteProj && (
            <div 
              className="flex items-center px-3 py-1.5 hover:bg-neutral-50 cursor-pointer text-red-500 hover:text-red-600"
              onClick={handleDeleteProject}
            >
              <Trash2 className="w-3 h-3 mr-2" />
              <span className="text-xs">Delete Project</span>
            </div>
          )}
        </div>
      )}
      
      <DeleteProjectModal
        isOpen={isDeleteModalOpen}
        onClose={() => {
          dispatch({ type: 'SET_PENDING_DELETE_PROJECT_ID', payload: null });
          dispatch({ type: 'SET_MODAL_OPEN', payload: { modal: 'deleteProject', isOpen: false } });
        }}
        onConfirm={confirmDeleteProject}
        project={project}
        isDeleting={isDeleting}
      />
      
      <AddPeopleModal
        isOpen={isAddPeopleModalOpen}
        onClose={() => { 
          dispatch({ type: 'SET_MODAL_OPEN', payload: { modal: 'addPeople', isOpen: false } }); 
          dispatch({ type: 'SET_PENDING_ADD_PEOPLE_PROJECT_ID', payload: null }); 
        }}
        project={project}
      />

    </div>
  );
}