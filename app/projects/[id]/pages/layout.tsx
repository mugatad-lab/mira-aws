'use client';

import { use, useState } from 'react';
import { useAppState } from '@/hooks/use-app-state';
import ProjectHeader from '@/components/dashboard/project-header';

interface PagesLayoutProps {
  children: React.ReactNode;
  params: { id: string };
}

export default function PagesLayout({ children, params }: PagesLayoutProps) {
  // Get project ID from URL params
  const resolvedParams = use(params as any) as { id: string };
  const projectId = resolvedParams.id;

  // Get project information from context
  const { state } = useAppState();
  const project = state.jiraState.projects.find(p => p.id === projectId) || state.uiState.currentProject;


  return (
    <>
      {/* Project Header */}
      <ProjectHeader activeTab="pages" projectName={project?.name} />

      {/* Pages Content (children) */}
      {children}
    </>
  );
} 