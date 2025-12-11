import JiraReplica from "@/components/dashboard/dashboard";
import { ClientOnly } from "@/components/ui/client-only";

export default async function ProjectPage({
  params,
}: {
  params: { id: string };
}) {
  const projectId = await params.id;
  return (
    <ClientOnly
      fallback={
        <div className="flex h-screen items-center justify-center">
          Loading...
        </div>
      }
    >
      <JiraReplica projectId={projectId} />
    </ClientOnly>
  );
}
