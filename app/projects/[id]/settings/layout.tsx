"use client";

import { ReactNode, use, useEffect } from "react";
import { ClientOnly } from "@/components/ui/client-only";
import { useAppState } from "@/hooks/use-app-state";
import { useAccessControl } from "@/hooks/use-access-control";
import AccessDenied from "@/components/access-control/access-denied";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { usePathname } from "next/navigation";

interface SettingsLayoutProps {
  children: ReactNode;
  params: { id: string };
}

export default function SettingsLayout({
  children,
  params,
}: SettingsLayoutProps) {
  // Get project ID from URL params
  const resolvedParams = use(params as any) as { id: string };
  const projectId = resolvedParams.id;
  const { state, dispatch } = useAppState();
  const pathname = usePathname();

  // Get project information
  const project =
    state.jiraState.projects.find((p) => p.id === projectId) ||
    state.uiState.currentProject;

  console.log("Project:", { p: state.jiraState.projects });

  // Check project access with real-time monitoring
  const {
    isLoading: isAccessLoading,
    hasAccess,
    reason,
    canPerformAction,
  } = useAccessControl({
    projectId,
    redirectOnNoAccess: false, // We'll handle the redirect ourselves
  });

  // Update context with the selected project
  useEffect(() => {
    if (projectId) {
      const proj =
        state.jiraState.projects.find((p) => p.id === projectId) || null;
      dispatch({ type: "SET_CURRENT_PROJECT", payload: proj });
    }
  }, [projectId, state.jiraState.projects]);

  // Show loading state while checking access
  if (isAccessLoading) {
    return (
      <ClientOnly
        fallback={
          <div className="flex h-screen items-center justify-center">
            Loading...
          </div>
        }
      >
        <div className="flex h-screen items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Checking project access...</p>
          </div>
        </div>
      </ClientOnly>
    );
  }

  // Show access denied if user doesn't have project access or can't access settings
  if (!hasAccess || !canPerformAction("change_settings")) {
    const accessReason = !hasAccess
      ? reason
      : "You need administrator permissions to access project settings";

    return (
      <ClientOnly
        fallback={
          <div className="flex h-screen items-center justify-center">
            Loading...
          </div>
        }
      >
        <AccessDenied
          reason={accessReason}
          projectName={project?.name}
          accessLevel={project?.access}
          showBackButton={true}
        />
      </ClientOnly>
    );
  }

  return (
    <ClientOnly
      fallback={
        <div className="flex h-screen items-center justify-center">
          Loading settings...
        </div>
      }
    >
      <div className="flex flex-col h-screen bg-white">
        {/* Top breadcrumb navigation */}
        <div className="px-6 py-4 border-b border-gray-200 flex items-center">
          <div className="flex items-center">
            <Link
              href={`/projects/${projectId}/board`}
              className="flex items-center text-blue-600 text-sm"
            >
              <ChevronLeft className="h-4 w-4 mr-1" />
              <span>Back to project</span>
            </Link>
            <div className="mx-4 text-gray-400 text-sm flex items-center">
              <span>Projects</span>
              <span className="mx-2">/</span>
              <span>{project?.name || "Project"}</span>
              <span className="mx-2">/</span>
              <span className="font-medium">Project settings</span>
            </div>
          </div>
        </div>

        {/* Main content area with sidebar */}
        <div className="flex flex-1 overflow-hidden">
          {/* Settings sidebar */}
          <div className="w-64 border-r border-gray-200 overflow-auto">
            <div className="p-4">
              <div className="flex items-center mb-4">
                {project?.key && (
                  <div className="w-10 h-10 rounded bg-blue-600 flex items-center justify-center text-white font-bold mr-2">
                    {project?.key.substring(0, 2)}
                  </div>
                )}
                <div>
                  <h2 className="font-medium text-base">
                    {project?.name || "Project"}
                  </h2>
                  <p className="text-xs text-gray-500">Software project</p>
                </div>
              </div>
            </div>

            <nav className="space-y-1">
              <Link
                href={`/projects/${projectId}/settings`}
                className={`block px-4 py-2 ${
                  !pathname?.includes("/access")
                    ? "bg-blue-50 border-l-2 border-blue-600 text-blue-600 font-medium"
                    : "hover:bg-gray-50 text-gray-700"
                }`}
              >
                Details
              </Link>
              <Link
                href={`/projects/${projectId}/settings/access`}
                className={`block px-4 py-2 ${
                  pathname?.includes("/access")
                    ? "bg-blue-50 border-l-2 border-blue-600 text-blue-600 font-medium"
                    : "hover:bg-gray-50 text-gray-700"
                }`}
              >
                Access
              </Link>
            </nav>
          </div>

          {/* Main content */}
          <div className="flex-1 overflow-auto p-6">{children}</div>
        </div>
      </div>
    </ClientOnly>
  );
}
