'use client';

import React, { use } from 'react';
import MainDashboard from '@/components/dashboard/main-dashboard';

interface BoardPageProps {
  params: { id: string };
}

export default function BoardPage({ params }: BoardPageProps) {
  // Get project ID from URL params
  const resolvedParams = use(params as any) as { id: string };
  const projectId = resolvedParams.id;
  // Content-only dashboard; layout is handled by the board layout wrapper
  return <MainDashboard />;
}