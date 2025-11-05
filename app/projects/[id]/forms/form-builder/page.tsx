'use client';

import React, { use } from 'react';
import FormBuilderTab from '@/components/dashboard/form-builder-tab';

interface FormBuilderPageProps {
  params: { id: string };
}

export default function FormBuilderPage({ params }: FormBuilderPageProps) {
  // Get project ID from URL params
  const resolvedParams = use(params as any) as { id: string };
  const projectId = resolvedParams.id;
  
  // Content-only form builder tab; layout is handled by the forms layout wrapper
  return <FormBuilderTab />;
} 