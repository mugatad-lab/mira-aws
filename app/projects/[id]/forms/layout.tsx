'use client';

import { ReactNode, useState, use } from 'react';
import ProjectHeader from '@/components/dashboard/project-header';
import { useAppState } from '@/hooks/use-app-state';

interface FormsLayoutProps {
  children: ReactNode;
  params: { id: string };
}

export default function FormsLayout({ children, params }: FormsLayoutProps) {
  // Get project ID from URL params
  const resolvedParams = use(params as any) as { id: string };
  const projectId = resolvedParams.id;
  
  // Get project information from context
  const { state } = useAppState();
  const project = state.jiraState.projects.find(p => p.id === projectId) || state.uiState.currentProject;
  
  return (
    <>
      {/* Project Header */}
      <ProjectHeader activeTab="forms" projectName={project?.name} />
      
      {/* Forms Content (children) */}
      {children}
    </>
  );
} 