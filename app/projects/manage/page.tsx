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
import { useGetProjectsQuery } from "@/hooks/apis/projects";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function ManageProjectsPage() {
  const router = useRouter();
  const { state, dispatch } = useAppState();

  // Fetch projects from API
  const { data: projectsData, isLoading, error } = useGetProjectsQuery();
  const projects = projectsData?.projects || [];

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
  const [searchTerm, setSearchTerm] = useState("");
  const [productFilter, setProductFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [starredProjects, setStarredProjects] = useState<string[]>([]);

  // Filter projects based on search term and product filter
  const filteredProjects = projects?.filter((project) => {
    // Search filter
    const matchesSearch =
      project.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      project.key.toLowerCase().includes(searchTerm.toLowerCase());

    // Product filter - currently all projects are "Team-managed software"
    const matchesProduct =
      productFilter === "all" || productFilter === "team-managed"; // All current projects are team-managed

    return matchesSearch && matchesProduct;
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

              <Select value={productFilter} onValueChange={setProductFilter}>
                <SelectTrigger className="w-72 border-gray-300 h-11">
                  <div className="flex items-center">
                    <span>Filter by product</span>
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All products</SelectItem>
                  <SelectItem value="team-managed">
                    Team-managed software
                  </SelectItem>
                  <SelectItem value="product">Product Discovery</SelectItem>
                </SelectContent>
              </Select>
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
                        <Star className="h-4 w-4 text-gray-400" />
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
                              <Link
                                href={`/projects/${project.id}/settings`}
                                className="w-full"
                              >
                                <DropdownMenuItem className="text-red-600 cursor-pointer">
                                  <Trash2 className="h-4 w-4 mr-2" />
                                  Delete project
                                </DropdownMenuItem>
                              </Link>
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
    </div>
  );
}
