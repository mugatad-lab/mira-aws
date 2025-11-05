import { redirect } from 'next/navigation';

export default function FormsRedirect() {
  // Redirect to the default project forms
  // Using PRJ-1 as default project ID
  redirect('/projects/PRJ-1/forms');
} 