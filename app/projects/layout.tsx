'use client';

import { ReactNode } from 'react';
import { ClientOnly } from '@/components/ui/client-only';

interface ProjectsLayoutProps {
  children: ReactNode;
}

export default function ProjectsLayout({ children }: ProjectsLayoutProps) {
  return (
    <ClientOnly fallback={<div className="flex h-screen items-center justify-center">Loading...</div>}>
      {children}
    </ClientOnly>
  );
}