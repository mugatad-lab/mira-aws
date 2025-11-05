import { redirect } from 'next/navigation';

export default function FormBuilderRedirect() {
  // Redirect to the default project form-builder
  // Using PRJ-1 as default project ID
  redirect('/projects/PRJ-1/forms/form-builder');
} 