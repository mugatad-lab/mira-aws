import { redirect } from 'next/navigation';

export default function BacklogRedirect() {
  // Redirect to the default project backlog
  // Using PRJ-1 as default project ID
  redirect('/projects/PRJ-1/backlog');
}