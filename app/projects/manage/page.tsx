"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  ChevronLeft,
  MoreHorizontal,
  Search,
  Plus,
  Settings,
  Users,
  Trash2,
  ChevronDown,
  Star,
  ChevronRight,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAppState } from "@/hooks/use-app-state";

export default function ManageProjectsPage() {
  const router = useRouter();
  const { state, dispatch } = useAppState();

  // Projects come from the centralized state (populated by API in use-app-state)
  const projects = state.jiraState.projects;
  const isLoading = state.uiState.loading.projects;
  const error = state.uiState.errors.projects;

  const [searchTerm, setSearchTerm] = useState("");
  const [page, setPage] = useState(1);
  const [starredProjects, setStarredProjects] = useState<string[]>([]);
  const [isStarredLoaded, setIsStarredLoaded] = useState(false);

  // Load starred projects from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem("starredProjects");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setStarredProjects(parsed);
        }
      }
    } catch (e) {
      console.error("Failed to parse starred projects from localStorage:", e);
    }
    setIsStarredLoaded(true);
  }, []);

  // Persist starred projects to localStorage when changed (only after initial load)
  useEffect(() => {
    if (isStarredLoaded) {
      localStorage.setItem("starredProjects", JSON.stringify(starredProjects));
    }
  }, [starredProjects, isStarredLoaded]);

  // Delete modal state
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Filter projects based on search term and product filter
  const filteredProjects = projects?.filter((project) => {
    // Search filter
    const matchesSearch =
      project.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      project.key.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesSearch;
  });

  const handleNavigateToSettings = (projectId: string) => {
    router.push(`/projects/${projectId}/settings`);
  };

  const handleNavigateToMembers = (projectId: string) => {
    router.push(`/projects/${projectId}/members`);
  };

  const toggleStar = (projectId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    setStarredProjects((prev) =>
      prev.includes(projectId)
        ? prev.filter((id) => id !== projectId)
        : [...prev, projectId]
    );
  };

  // Check if all filtered projects are starred
  const allProjectsStarred =
    filteredProjects &&
    filteredProjects.length > 0 &&
    filteredProjects.every((p) => starredProjects.includes(p.id));

  const toggleAllStars = () => {
    if (!filteredProjects || filteredProjects.length === 0) return;

    if (allProjectsStarred) {
      // Unstar all filtered projects
      const filteredIds = filteredProjects.map((p) => p.id);
      setStarredProjects((prev) =>
        prev.filter((id) => !filteredIds.includes(id))
      );
    } else {
      // Star all filtered projects
      const filteredIds = filteredProjects.map((p) => p.id);
      setStarredProjects((prev) => [...new Set([...prev, ...filteredIds])]);
    }
  };

  const handleOpenDeleteDialog = (projectId: string) => {
    setProjectToDelete(projectId);
    setIsDeleteDialogOpen(true);
  };

  const handleDeleteProject = async () => {
    if (!projectToDelete) return;

    try {
      setIsDeleting(true);
      await dispatch({ type: "DELETE_PROJECT", payload: projectToDelete });
      setIsDeleteDialogOpen(false);
      setProjectToDelete(null);
      dispatch({
        type: "ADD_TOAST",
        payload: {
          id: `toast-${Date.now()}`,
          title: "Project deleted",
          description: "The project has been moved to trash.",
          open: true,
        },
      });
    } catch (error) {
      console.error("Failed to delete project:", error);
      dispatch({
        type: "ADD_TOAST",
        payload: {
          id: `toast-${Date.now()}`,
          title: "Failed to delete",
          description: "Could not delete the project. Please try again.",
          variant: "destructive",
          open: true,
        },
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="h-screen flex flex-col">
      <header className="border-b border-border-primary p-4 bg-white flex items-center justify-between">
        <div className="flex items-center">
          <Button
            variant="ghost"
            size="sm"
            className="p-1 h-auto text-blue-600 hover:text-blue-700"
            onClick={() => router.push("/")}
          >
            <ChevronLeft className="w-4 h-4 mr-1" />
            <span>Back to board</span>
          </Button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Settings sidebar */}
        <div className="w-64 border-r border-gray-200 overflow-auto bg-white">
          <div className="p-4">
            <div className="flex items-center mb-4">
              <div>
                <h2 className="font-medium text-base flex items-center">
                  <div className="w-6 h-6 mr-2 flex items-center justify-center">
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M19 21H5a2 2 0 0 1-2-2V5c0-1.1.9-2 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2z"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M9 7h6M9 12h6M9 17h6"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                  Projects
                </h2>
              </div>
            </div>
          </div>

          <nav className="space-y-0.5">
            <Link
              href="/projects/manage"
              className="block px-4 py-2 bg-blue-50 border-l-2 border-blue-600 text-blue-600 font-medium"
            >
              Manage projects
            </Link>
          </nav>
        </div>

        {/* Main content area */}
        <div className="flex-1 p-6 overflow-auto">
          <div className="max-w-7xl mx-auto">
            <div className="mb-6 flex items-center justify-between">
              <h1 className="text-2xl font-semibold">Manage Projects</h1>
              <div className="flex gap-3">
                <Link href="/projects/templates">
                  <Button
                    variant="outline"
                    className="px-6 py-2 h-10 border-blue-400 text-blue-600"
                  >
                    Templates
                  </Button>
                </Link>
                <Link href="/projects/create">
                  <Button className="bg-blue-600 text-white hover:bg-blue-700 px-6 py-2 h-10 font-medium rounded-md shadow-sm transition-all duration-200 hover:shadow-md flex items-center gap-1.5">
                    <Plus className="h-4 w-4" /> Create project
                  </Button>
                </Link>
              </div>
            </div>

            <div className="mb-4 flex gap-4">
              <div className="relative w-full">
                <Search className="h-4 w-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <Input
                  placeholder="Search projects"
                  className="pl-10 h-11 border-gray-300"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              <TooltipProvider delayDuration={0}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button className="w-72 h-11 px-3 border border-gray-300 rounded-md bg-white flex items-center justify-between text-sm cursor-not-allowed opacity-60">
                      <span>Filter by product</span>
                      <ChevronDown className="h-4 w-4 text-gray-400" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom">
                    <p>This feature is not yet implemented</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>

            <div className="bg-white border border-gray-200 rounded-sm overflow-hidden">
              {isLoading ? (
                <div className="p-8 text-center">Loading projects...</div>
              ) : error ? (
                <div className="p-8 text-center text-red-500">
                  Error loading projects
                </div>
              ) : filteredProjects && filteredProjects.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gray-50 border-b border-gray-200">
                      <TableHead className="w-10">
                        <button
                          onClick={toggleAllStars}
                          className="focus:outline-none hover:scale-110 transition-transform"
                          title={
                            allProjectsStarred
                              ? "Unstar all projects"
                              : "Star all projects"
                          }
                        >
                          <Star
                            className={`h-4 w-4 ${
                              allProjectsStarred
                                ? "text-yellow-400 fill-yellow-400"
                                : "text-gray-400 hover:text-yellow-400"
                            }`}
                          />
                        </button>
                      </TableHead>
                      <TableHead>
                        <div className="flex items-center">
                          Name <ChevronDown className="ml-1 h-4 w-4" />
                        </div>
                      </TableHead>
                      <TableHead>Key</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Lead</TableHead>
                      <TableHead>Last work update</TableHead>
                      <TableHead>Project URL</TableHead>
                      <TableHead className="w-[50px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredProjects.map((project) => (
                      <TableRow
                        key={project.id}
                        className="border-b border-gray-100"
                      >
                        <TableCell className="pl-4">
                          <button
                            onClick={(e) => toggleStar(project.id, e)}
                            className="focus:outline-none"
                          >
                            <Star
                              className={`h-4 w-4 ${
                                starredProjects.includes(project.id)
                                  ? "text-yellow-400 fill-yellow-400"
                                  : "text-gray-300"
                              }`}
                            />
                          </button>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center">
                            <div className="w-6 h-6 bg-blue-100 rounded-sm mr-2 flex items-center justify-center">
                              <span className="text-xs text-blue-700 font-medium">
                                {project.key.charAt(0)}
                              </span>
                            </div>
                            <span className="font-medium text-blue-700">
                              {project.name}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>{project.key}</TableCell>
                        <TableCell>
                          <span>Team-managed software</span>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center">
                            <Avatar className="h-6 w-6 mr-2 bg-orange-400">
                              <AvatarImage
                                src={project.lead?.avatar}
                                alt={project.lead?.name || "Jordan"}
                              />
                              <AvatarFallback>J</AvatarFallback>
                            </Avatar>
                            <span className="text-sm">Jordan</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          {project.updatedAt ? (
                            <div className="text-sm">
                              {new Date(
                                project.updatedAt
                              ).toLocaleDateString() ===
                              new Date().toLocaleDateString()
                                ? "Yesterday"
                                : new Date(
                                    project.updatedAt
                                  ).toLocaleDateString()}
                            </div>
                          ) : (
                            <div className="text-sm">No issues</div>
                          )}
                        </TableCell>
                        <TableCell>
                          <Link
                            href={`/projects/${project.id}`}
                            className="text-blue-600 hover:underline"
                          >
                            {typeof window !== "undefined"
                              ? window.location.origin
                              : ""}
                            /projects/{project.id}
                          </Link>
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0"
                              >
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                className="cursor-pointer"
                                onClick={() =>
                                  handleNavigateToSettings(project.id)
                                }
                              >
                                <Settings className="h-4 w-4 mr-2" />
                                Project settings
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="cursor-pointer"
                                onClick={() =>
                                  handleNavigateToMembers(project.id)
                                }
                              >
                                <Users className="h-4 w-4 mr-2" />
                                Manage members
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                className="text-red-600 cursor-pointer"
                                onClick={() =>
                                  handleOpenDeleteDialog(project.id)
                                }
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Delete project
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="p-8 text-center text-gray-500">
                  No projects found{searchTerm ? " matching your search" : ""}
                </div>
              )}

              {filteredProjects && filteredProjects.length > 0 && (
                <div className="flex justify-center items-center p-4 border-t border-gray-100">
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8 p-0 border-gray-300"
                      disabled
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 w-8 p-0 bg-blue-50 text-blue-600 border-blue-200"
                    >
                      1
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8 p-0 border-gray-300"
                      disabled
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Delete confirmation dialog */}
      <AlertDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
      >
        <AlertDialogContent className="max-w-md bg-white">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-semibold">
              Move to trash?
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="flex items-start">
                <div className="shrink-0 mr-4 text-red-600">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"></path>
                    <path d="M12 9v4"></path>
                    <path d="M12 17h.01"></path>
                  </svg>
                </div>
                <div className="flex-1">
                  <p className="mb-4 text-gray-700">
                    The project along with its work items, Mira components,
                    attachments, and versions will be available in the trash for
                    60 days after which it will be permanently deleted.
                  </p>
                  <p className="mb-4 text-gray-700">
                    Only Mira admins can restore the project from the trash.
                  </p>
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <button
            className="absolute top-4 right-4 text-gray-500 hover:text-gray-700"
            onClick={() => setIsDeleteDialogOpen(false)}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M18 6L6 18"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M6 6L18 18"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <AlertDialogFooter>
            <div className="flex justify-end gap-3 mt-6">
              <Button
                variant="outline"
                onClick={() => setIsDeleteDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                className="bg-red-600 hover:bg-red-700 text-white"
                onClick={handleDeleteProject}
                disabled={isDeleting}
              >
                {isDeleting ? "Moving..." : "Move"}
              </Button>
            </div>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
