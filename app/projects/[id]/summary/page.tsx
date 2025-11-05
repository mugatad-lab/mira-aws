import SummaryTab from '@/components/dashboard/summary-tab';

interface PageProps {
  params: { id: string };
}

export default function ProjectSummaryPage({ params }: PageProps) {
  // SummaryTab reads current project from context set by layout
  return <SummaryTab />;
}


