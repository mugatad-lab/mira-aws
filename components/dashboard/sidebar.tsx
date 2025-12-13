"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Star,
  FileText,
  Grid3X3,
  ClipboardList,
  Plus,
  MoreHorizontal,
  ChevronRight,
  ChevronDown,
  User,
  Clock,
  Folder,
  BarChart3,
  Settings,
  Users,
  ExternalLink,
} from "lucide-react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useAppState } from "@/hooks/use-app-state";
import { useGetProjectsQuery } from "@/hooks/apis/projects";
import ProjectItem from "./project-item";
import StarredProject from "./starred-project";

interface SidebarProps {
  collapsed: boolean;
}

export default function Sidebar({ collapsed }: SidebarProps) {
  const [projectsExpanded, setProjectsExpanded] = useState(true); // Default expanded
  const [projectsHovered, setProjectsHovered] = useState(false);
  const { state, dispatch } = useAppState();

  // Fetch projects from API
  const { data: projectsData, isLoading: isProjectsLoading } =
    useGetProjectsQuery();

  // Use API data if available, fallback to local state
  const projects = projectsData?.projects || state.jiraState.projects;

  const selectedProjectId = state.uiState.currentProject?.id || "PRJ-1";
  const project =
    state.uiState.currentProject ||
    projects.find((p) => p.id === selectedProjectId) ||
    null;
  const router = useRouter();
  const pathname = usePathname();

  // Sync API data to app state when it changes (only if data is different)
  useEffect(() => {
    if (projectsData?.projects && projectsData.projects.length > 0) {
      // Only dispatch if the projects list has actually changed
      const currentIds = state.jiraState.projects.map((p) => p.id).join(",");
      const newIds = projectsData.projects.map((p) => p.id).join(",");
      if (currentIds !== newIds) {
        dispatch({ type: "SET_PROJECTS", payload: projectsData.projects });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectsData, dispatch]);

  // Extract current project ID from path if available
  const pathSegments = pathname.split("/");
  const projectPathIndex = pathSegments.findIndex(
    (segment) => segment === "projects"
  );
  const pathProjectId =
    projectPathIndex >= 0 && pathSegments.length > projectPathIndex + 1
      ? pathSegments[projectPathIndex + 1]
      : null;

  // Sync the AppState current project with the URL when the path changes
  useEffect(() => {
    if (pathProjectId && pathProjectId !== selectedProjectId) {
      const proj = projects.find((p) => p.id === pathProjectId) || null;
      dispatch({ type: "SET_CURRENT_PROJECT", payload: proj });
    }
  }, [pathname, dispatch, pathProjectId, selectedProjectId, projects]);

  // If on home page and no current project, default to the most recently created project
  useEffect(() => {
    if (
      !pathProjectId &&
      !state.uiState.currentProject &&
      projects.length > 0
    ) {
      const lastProject = projects[projects.length - 1];
      dispatch({ type: "SET_CURRENT_PROJECT", payload: lastProject });
    }
  }, [pathProjectId, state.uiState.currentProject, projects, dispatch]);

  return (
    <div
      className={`${
        collapsed ? "w-0" : "w-64"
      } border-r border-border-primary bg-white transition-all duration-300 overflow-hidden flex-shrink-0`}
    >
      <div className="p-4 flex flex-col h-full overflow-y-auto">
        {/* Global Navigation */}
        <nav className="space-y-1 mb-6">
          <div className="text-xs text-text-tertiary uppercase tracking-wide mb-2">
            For you
          </div>
          {/* <Button
            variant="ghost"
            className="w-full justify-start text-text-secondary hover:bg-neutral-50 px-2 py-1.5 h-8 rounded-sm"
          >
            <User className="w-4 h-4 mr-2" />
            For you
          </Button>

          <Button
            variant="ghost"
            className="w-full justify-start text-text-secondary hover:bg-neutral-50 px-2 py-1.5 h-8 rounded-sm"
          >
            <Clock className="w-4 h-4 mr-2" />
            Recent
            <ChevronRight className="w-4 h-4 ml-auto" />
          </Button>

          <Button
            variant="ghost"
            className="w-full justify-start text-text-secondary hover:bg-neutral-50 px-2 py-1.5 h-8 rounded-sm"
          >
            <Star className="w-4 h-4 mr-2" />
            Starred
            <ChevronRight className="w-4 h-4 ml-auto" />
          </Button>

          <Button
            variant="ghost"
            className="w-full justify-start text-text-secondary hover:bg-neutral-50 px-2 py-1.5 h-8 rounded-sm"
          >
            <Grid3X3 className="w-4 h-4 mr-2" />
            Apps
          </Button>

          <Button
            variant="ghost"
            className="w-full justify-start text-text-secondary hover:bg-neutral-50 px-2 py-1.5 h-8 rounded-sm"
          >
            <FileText className="w-4 h-4 mr-2" />
            Plans
          </Button> */}

          <div>
            <div className="flex">
              <Button
                variant="ghost"
                className="flex-grow justify-start text-text-secondary hover:bg-neutral-50 px-2 py-1.5 h-8 rounded-sm group relative"
                onClick={() => setProjectsExpanded(!projectsExpanded)}
                onMouseEnter={() => setProjectsHovered(true)}
                onMouseLeave={() => setProjectsHovered(false)}
              >
                <div className="flex items-center w-full">
                  <Folder
                    className={`w-4 h-4 mr-2 ${
                      projectsHovered || projectsExpanded
                        ? "opacity-0 absolute"
                        : "opacity-100"
                    }`}
                  />
                  <div
                    className={`w-4 h-4 mr-2 ${
                      projectsHovered || projectsExpanded
                        ? "opacity-100"
                        : "opacity-0 absolute"
                    }`}
                  >
                    {projectsExpanded ? (
                      <ChevronDown className="w-4 h-4" />
                    ) : (
                      <ChevronRight className="w-4 h-4" />
                    )}
                  </div>
                  <span>Projects</span>
                </div>
              </Button>
              <Link href="/projects/templates">
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-8 h-8 p-0 flex items-center justify-center rounded-sm hover:bg-neutral-50"
                >
                  <Plus className="w-4 h-4" />
                </Button>
              </Link>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-8 h-8 p-0 flex items-center justify-center rounded-sm hover:bg-neutral-50"
                  >
                    <MoreHorizontal className="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  side="right"
                  align="start"
                  className="w-56"
                >
                  <Link href="/projects/manage">
                    <DropdownMenuItem className="cursor-pointer">
                      <Settings className="w-4 h-4 mr-2" />
                      Manage projects
                    </DropdownMenuItem>
                  </Link>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            {projectsExpanded && (
              <div className="ml-6 mt-1">
                <div className="text-xs text-text-tertiary tracking-wide mb-2 ml-2">
                  Recent
                </div>
                {isProjectsLoading ? (
                  <div className="text-xs text-text-tertiary py-1 px-2">
                    Loading projects...
                  </div>
                ) : projects && projects.length > 0 ? (
                  projects.map((project) => (
                    <ProjectItem
                      key={project.id}
                      project={project}
                      selectedProjectId={selectedProjectId}
                    />
                  ))
                ) : (
                  <div className="text-xs text-text-tertiary py-1 px-2">
                    No projects found
                  </div>
                )}
              </div>
            )}
          </div>
        </nav>

        {/* Project-Specific Navigation */}
        <nav className="space-y-1 mb-6">
          <div className="text-xs text-text-tertiary uppercase tracking-wide mb-2">
            Starred
          </div>
          {/* <Button
            variant="ghost"
            className="w-full justify-start text-text-secondary hover:bg-neutral-50 px-2 py-1.5 h-8 rounded-sm"
          >
            <Star className="w-4 h-4 mr-2" />
            Starred
          </Button> */}

          {/* Show selected project in the starred section */}
          {/* {!isProjectsLoading && project && (
            <StarredProject project={project} projectId={selectedProjectId} />
          )} */}

          {/* <Button
            variant="ghost"
            className="w-full justify-start text-text-secondary hover:bg-neutral-50 hover:text-primary-400 px-2 py-1.5 h-8 rounded-sm"
          >
            <ClipboardList className="w-4 h-4 mr-2" />
            View all projects
          </Button> */}
          <Link href={"/teams"}>
            <Button
              variant="ghost"
              className="w-full justify-start text-text-secondary hover:bg-neutral-50 hover:text-primary-400 px-2 py-1.5 h-8 rounded-sm"
            >
              <Users className="w-4 h-4 mr-2" />
              Teams
            </Button>
          </Link>
          <Link href={"/users"}>
            <Button
              variant="ghost"
              className="w-full justify-start text-text-secondary hover:bg-neutral-50 hover:text-primary-400 px-2 py-1.5 h-8 rounded-sm"
            >
              <User className="w-4 h-4 mr-2" />
              Users
            </Button>
          </Link>
          {/* <Button
            variant="ghost"
            className="w-full justify-start text-text-secondary hover:bg-neutral-50 hover:text-primary-400 px-2 py-1.5 h-8 rounded-sm"
          >
            <div className="w-4 h-4 mr-2 bg-blue-500 rounded-sm flex items-center justify-center">
              <span className="text-xs font-bold text-white">C</span>
            </div>
            Confluence
            <ExternalLink className="w-3 h-3 ml-auto" />
          </Button>

          <Button
            variant="ghost"
            className="w-full justify-start text-text-secondary hover:bg-neutral-50 hover:text-primary-400 px-2 py-1.5 h-8 rounded-sm"
          >
            <Folder className="w-4 h-4 mr-2" />
            Projects
            <ExternalLink className="w-3 h-3 ml-auto" />
          </Button> */}
        </nav>

        {/* Bottom Section */}
        {/* <div className="mt-auto">
          <Button
            variant="ghost"
            className="w-full justify-start text-text-secondary hover:bg-neutral-50 hover:text-primary-400 px-2 py-1.5 h-8 rounded-sm"
          >
            <MoreHorizontal className="w-4 h-4 mr-2" />
            More
          </Button>

          <Button
            variant="ghost"
            className="w-full justify-start text-text-secondary hover:bg-neutral-50 hover:text-primary-400 px-2 py-1.5 h-8 rounded-sm"
          >
            <BarChart3 className="w-4 h-4 mr-2" />
            Give feedback on the ne...
          </Button>
        </div> */}
      </div>
    </div>
  );
}
