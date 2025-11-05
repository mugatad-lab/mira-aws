'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { MoreHorizontal, Settings, Trash2 } from 'lucide-react';
import { useAppState } from '@/hooks/use-app-state';
import { type Project } from '@/hooks/types';
import DeleteProjectModal from '@/components/ticket/delete-project-modal';

interface StarredProjectProps {
  project: Project;
  projectId: string;
}

export default function StarredProject({ project, projectId }: StarredProjectProps) {
  const { state, dispatch } = useAppState();
  const router = useRouter();
  const [showDropdown, setShowDropdown] = useState(false);
  const isDeleteModalOpen = state.uiState.modals.deleteProject && state.uiState.pendingDeleteProjectId === project.id;
  const [isDeleting, setIsDeleting] = useState(false);
  
  const handleDeleteProject = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dispatch({ type: 'SET_PENDING_DELETE_PROJECT_ID', payload: project.id });
    dispatch({ type: 'SET_MODAL_OPEN', payload: { modal: 'deleteProject', isOpen: true } });
    setShowDropdown(false);
  };
  
  const confirmDeleteProject = async () => {
    setIsDeleting(true);
    try {
      // Compute next project route before deletion
      const projects = state.jiraState.projects;
      const deletedIndex = projects.findIndex(p => p.id === projectId);
      const remaining = projects.filter(p => p.id !== projectId);
      const nextId = remaining.length > 0
        ? remaining[Math.min(Math.max(deletedIndex, 0), remaining.length - 1)].id
        : null;

      dispatch({ type: 'DELETE_PROJECT', payload: projectId });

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
    <div className="relative flex items-center">
      <Link 
        href={`/projects/${projectId}/board`} 
        onClick={() => dispatch({ type: 'SET_CURRENT_PROJECT', payload: project })}
        className="flex-1"
      >
        <Button
          variant="ghost"
          className={`w-full justify-start text-primary-400 hover:bg-neutral-50 hover:text-primary-500 px-2 py-1.5 h-8 rounded-sm bg-primary-50`}
        >
          <div className="w-4 h-4 mr-2 bg-primary-400 rounded-sm flex items-center justify-center">
            <span className="text-xs font-bold text-white">{project?.key?.substring(0, 1) || 'P'}</span>
          </div>
          {project?.name}
        </Button>
      </Link>
      {/* <Button
        variant="ghost"
        size="sm"
        className="w-6 h-6 p-0 flex items-center justify-center rounded-sm hover:bg-neutral-50"
        onClick={(e) => {
          e.stopPropagation();
          setShowDropdown(!showDropdown);
        }}
      >
        <MoreHorizontal className="w-3 h-3" />
      </Button> */}
      
      {/* Dropdown menu */}
      {showDropdown && (
        <div 
          className="absolute right-0 top-8 py-1 bg-white rounded-md shadow-lg border border-border-primary z-50 w-40"
          onMouseLeave={() => setShowDropdown(false)}
        >
          <Link href={`/projects/${projectId}/settings`}>
            <div className="flex items-center px-3 py-1.5 hover:bg-neutral-50 cursor-pointer">
              <Settings className="w-3 h-3 mr-2" />
              <span className="text-xs">Project Settings</span>
            </div>
          </Link>
          <div 
            className="flex items-center px-3 py-1.5 hover:bg-neutral-50 cursor-pointer text-red-500 hover:text-red-600"
            onClick={handleDeleteProject}
          >
            <Trash2 className="w-3 h-3 mr-2" />
            <span className="text-xs">Delete Project</span>
          </div>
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
    </div>
  );
}