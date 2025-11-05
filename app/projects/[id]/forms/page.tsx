'use client';

import React, { use } from 'react';
import FormsTab from '@/components/dashboard/forms-tab';

interface FormsPageProps {
  params: { id: string };
}

export default function FormsPage({ params }: FormsPageProps) {
  // Get project ID from URL params
  const resolvedParams = use(params as any) as { id: string };
  const projectId = resolvedParams.id;
  
  // Content-only forms tab; layout is handled by the forms layout wrapper
  return <FormsTab />;
} 