'use client';

import { use } from 'react';
import ProjectHeader from '@/components/dashboard/project-header';
import AllWorkTable from '@/components/dashboard/all-work-table';
import { useAppState } from '@/hooks/use-app-state';

interface PageProps { params: { id: string } }

export default function AllWorkPage({ params }: PageProps) {
  const resolved = use(params as any) as { id: string };
  const projectId = resolved.id;
  const { state } = useAppState();
  const project = state.jiraState.projects.find(p => p.id === projectId) || state.uiState.currentProject;

  const tickets = (state.jiraState.tickets || []).filter(t => t.projectId === projectId);

  return (
    <div className="flex flex-col h-full">
      <ProjectHeader activeTab="allwork" projectName={project?.name} />
      <div className="flex-1 overflow-auto p-6">
        <AllWorkTable tickets={tickets} />
      </div>
    </div>
  );
}


