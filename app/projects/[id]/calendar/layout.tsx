'use client';

import { ReactNode, use } from 'react';
import { useAppState } from '@/hooks/use-app-state';
import Header from '@/components/dashboard/header';
import Sidebar from '@/components/dashboard/sidebar';
import ProjectHeader from '@/components/dashboard/project-header';

interface CalendarLayoutProps {
  children: ReactNode;
  params: { id: string };
}

export default function CalendarLayout({ children, params }: CalendarLayoutProps) {
  const resolvedParams = use(params as any) as { id: string };
  const projectId = resolvedParams.id;
  const { state } = useAppState();
  
  // Get the project name from the global state
  const project = state.jiraState.projects.find(p => p.id === projectId);
  const projectName = project?.name || 'Mira Clone';

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Project Header with Calendar tab active */}
      <ProjectHeader activeTab="calendar" projectName={projectName} />
      
      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {children}
      </div>
    </div>
  );
}
