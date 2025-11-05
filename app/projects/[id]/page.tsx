import JiraReplica from '@/components/dashboard/dashboard';
import { ClientOnly } from '@/components/ui/client-only';

interface ProjectPageProps {
  params: { id: string };
}

export default function ProjectPage({ params }: ProjectPageProps) {
  return (
    <ClientOnly fallback={<div className="flex h-screen items-center justify-center">Loading...</div>}>
      <JiraReplica projectId={params.id} />
    </ClientOnly>
  );
}