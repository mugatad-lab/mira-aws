"use client";

import { useState, use } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { Info, Lock, ChevronDown, Search, Users, Unlock } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useAppState } from "@/hooks/use-app-state";
import { UserRole, type User } from "@/hooks/types";
import AddPeopleModal from "@/components/ticket/add-people-modal";
import { useGetProjectQuery } from "@/hooks/apis/projects/queries";
import { updateMemberRole, updateProject } from "@/hooks/apis/projects/project";
import { useQueryClient } from "@tanstack/react-query";
import { projectKeys } from "@/hooks/apis/projects/keys";

interface PageProps {
  params: {
    id: string;
  };
}

export default function ProjectAccessPage({ params }: PageProps) {
  const resolvedParams = use(params as any) as { id: string };
  const projectId = resolvedParams.id;
  const { state, dispatch } = useAppState();
  const queryClient = useQueryClient();

  // Fetch project details including members using the API hook
  const { data: project, isLoading: isProjectLoading } =
    useGetProjectQuery(projectId);
  const isLoading = isProjectLoading;

  const [searchQuery, setSearchQuery] = useState("");
  const isAddPeopleModalOpen =
    state.uiState.modals.addPeople &&
    state.uiState.pendingAddPeopleProjectId === projectId;
  const [isRemovingId, setIsRemovingId] = useState<string | null>(null);
  const [changingRoleForId, setChangingRoleForId] = useState<string | null>(
    null
  );
  const [roleFilter, setRoleFilter] = useState<
    "all" | "admin" | "member" | "viewer"
  >("all");

  const members = project?.members || [];

  // Access modal state
  const [isAccessModalOpen, setIsAccessModalOpen] = useState(false);
  const [isUpdatingAccess, setIsUpdatingAccess] = useState(false);
  // Normalize access value to lowercase (backend might return uppercase)
  const currentAccess: "private" | "limited" | "open" =
    (project?.access?.toLowerCase() as "private" | "limited" | "open") ||
    "open";
  const [selectedAccess, setSelectedAccess] = useState<
    "private" | "limited" | "open"
  >(currentAccess);

  const currentUser = state.jiraState.currentUser;

  const applyAccessChange = async () => {
    if (!project || selectedAccess === currentAccess) return;

    setIsUpdatingAccess(true);
    try {
      await updateProject({
        projectId: project.id,
        access: selectedAccess,
        userId: currentUser?.id, // Required for admin authorization
      });

      // Invalidate the project query to refetch updated data
      queryClient.invalidateQueries({ queryKey: projectKeys.get(projectId) });

      setIsAccessModalOpen(false);

      // Show success toast
      dispatch({
        type: "ADD_TOAST",
        payload: {
          id: `access-change-${Date.now()}`,
          title: "Access level updated",
          description: `Project access changed to ${selectedAccess}`,
          open: true,
        },
      });
    } catch (error) {
      console.error("Failed to update access level:", error);
      dispatch({
        type: "ADD_TOAST",
        payload: {
          id: `access-change-error-${Date.now()}`,
          title: "Error",
          description: "Failed to update project access level",
          open: true,
          variant: "destructive",
        },
      });
    } finally {
      setIsUpdatingAccess(false);
    }
  };

  const filteredMembers = members
    .filter((m) =>
      roleFilter === "all" ? true : String(m.role).toLowerCase() === roleFilter
    )
    .filter(
      (m) =>
        m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        String(m.role).toLowerCase().includes(searchQuery.toLowerCase())
    );

  const handleRemove = (memberId: string) => {
    if (!project) return;
    setIsRemovingId(memberId);
    dispatch({
      type: "REMOVE_MEMBER_FROM_PROJECT",
      payload: { projectId: project.id, memberId },
    });
    setIsRemovingId(null);
  };

  const roleFilterLabel =
    roleFilter === "all"
      ? "All roles"
      : roleFilter === "admin"
      ? "Administrator"
      : roleFilter.charAt(0).toUpperCase() + roleFilter.slice(1);

  const handleChangeRole = async (
    member: User,
    newLabel: "Administrator" | "Member" | "Viewer"
  ) => {
    if (!project) return;
    const newRole: UserRole =
      newLabel === "Administrator"
        ? UserRole.Admin
        : newLabel === "Viewer"
        ? UserRole.Viewer
        : UserRole.Member;

    // Don't do anything if the role is the same
    if (String(member.role).toLowerCase() === newRole.toLowerCase()) return;

    setChangingRoleForId(member.id);
    try {
      await updateMemberRole({
        projectId: project.id,
        userId: member.id,
        role: newRole,
      });

      // Invalidate the project query to refetch updated data
      queryClient.invalidateQueries({ queryKey: projectKeys.get(projectId) });

      // Show success toast
      dispatch({
        type: "ADD_TOAST",
        payload: {
          id: `role-change-${Date.now()}`,
          title: "Role updated",
          description: `${member.name}'s role changed to ${newLabel}`,
          open: true,
        },
      });
    } catch (error) {
      console.error("Failed to change role:", error);
      dispatch({
        type: "ADD_TOAST",
        payload: {
          id: `role-change-error-${Date.now()}`,
          title: "Error",
          description: "Failed to update member role",
          open: true,
          variant: "destructive",
        },
      });
    } finally {
      setChangingRoleForId(null);
    }
  };

  if (isLoading) {
    return <div className="p-8 text-center">Loading access settings...</div>;
  }

  if (!project) {
    return (
      <div className="p-8 text-center text-red-500">Error loading project</div>
    );
  }

  return (
    <div className="max-w-5xl">
      {/* Header */}
      <h1 className="text-2xl font-semibold mb-6">Access</h1>

      {/* Project access section */}
      <div className="mb-8">
        <h2 className="text-lg font-medium mb-4">Project access</h2>
        <div className="flex items-center">
          <div className="flex items-center">
            <Badge className="mr-3 bg-gray-200 text-gray-700 hover:bg-gray-200">
              STANDARD
            </Badge>
            <div className="flex items-center">
              {currentAccess === "private" && (
                <Lock className="h-5 w-5 mr-2 text-gray-500" />
              )}
              {currentAccess === "limited" && (
                <Users className="h-5 w-5 mr-2 text-gray-500" />
              )}
              {currentAccess === "open" && (
                <Unlock className="h-5 w-5 mr-2 text-gray-500" />
              )}
              <span className="capitalize">{currentAccess}</span>
            </div>
          </div>

          <Button
            variant="outline"
            className="ml-4"
            onClick={() => {
              setSelectedAccess(currentAccess);
              setIsAccessModalOpen(true);
            }}
          >
            Change project access
          </Button>

          <div className="ml-6 flex items-center">
            <Info className="h-5 w-5 text-blue-500 mr-2" />
            <p className="text-gray-600">
              Anyone with access to the &quot;{project.name}&quot; Mira site can
              search for, view, create and edit this project&apos;s issues.
            </p>
          </div>
        </div>
      </div>

      {/* User access section */}
      <div>
        {/* Search and actions row */}
        <div className="flex justify-between items-center mb-4">
          <div className="relative w-64">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search roles"
              className="pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="flex space-x-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">
                  {roleFilterLabel}
                  <ChevronDown className="h-4 w-4 ml-2" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setRoleFilter("all")}>
                  All roles
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setRoleFilter("admin")}>
                  Administrator
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setRoleFilter("member")}>
                  Member
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setRoleFilter("viewer")}>
                  Viewer
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Button
              className="bg-blue-600 text-white hover:bg-blue-700"
              onClick={() => {
                dispatch({
                  type: "SET_PENDING_ADD_PEOPLE_PROJECT_ID",
                  payload: project.id,
                });
                dispatch({
                  type: "SET_MODAL_OPEN",
                  payload: { modal: "addPeople", isOpen: true },
                });
              }}
            >
              Add people
            </Button>
          </div>
        </div>

        {/* Users table */}
        <div className="border border-gray-200 rounded-sm overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                >
                  Name
                </th>
                <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                >
                  Email
                </th>
                <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                >
                  Role
                </th>
                <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                >
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredMembers.map((member) => (
                <tr key={member.id}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <Avatar className={`h-8 w-8`}>
                        <AvatarImage src={member.avatar} alt={member.name} />
                        <AvatarFallback>{member.initials}</AvatarFallback>
                      </Avatar>
                      <div className="ml-3">
                        <div className="text-sm font-medium text-gray-900">
                          {member.name}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{member.email}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          className="text-sm font-medium text-gray-900 flex items-center"
                          disabled={changingRoleForId === member.id}
                        >
                          {changingRoleForId === member.id ? (
                            "Updating..."
                          ) : (
                            <>
                              {String(member.role).toLowerCase() === "admin"
                                ? "Administrator"
                                : String(member.role).charAt(0).toUpperCase() +
                                  String(member.role).slice(1)}
                              <ChevronDown className="ml-2 h-4 w-4" />
                            </>
                          )}
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent>
                        <DropdownMenuItem
                          onClick={() =>
                            handleChangeRole(member, "Administrator")
                          }
                        >
                          Administrator
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleChangeRole(member, "Member")}
                        >
                          Member
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleChangeRole(member, "Viewer")}
                        >
                          Viewer
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {member.id !== project.lead.id && (
                      <Button
                        variant="link"
                        className="text-blue-600 hover:text-blue-800"
                        onClick={() => handleRemove(member.id)}
                        disabled={isRemovingId === member.id}
                      >
                        {isRemovingId === member.id ? "Removing..." : "Remove"}
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add People Modal */}
      {project && (
        <AddPeopleModal
          isOpen={isAddPeopleModalOpen}
          onClose={() => {
            dispatch({
              type: "SET_MODAL_OPEN",
              payload: { modal: "addPeople", isOpen: false },
            });
            dispatch({
              type: "SET_PENDING_ADD_PEOPLE_PROJECT_ID",
              payload: null,
            });
          }}
          project={project}
        />
      )}

      {/* Change Project Access Modal */}
      <Dialog open={isAccessModalOpen} onOpenChange={setIsAccessModalOpen}>
        <DialogContent className="bg-white sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Change project access</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <button
              className={`w-full text-left p-3 rounded-md border ${
                selectedAccess === "private"
                  ? "border-blue-500 bg-blue-50"
                  : "border-border-primary hover:bg-neutral-50"
              }`}
              onClick={() => setSelectedAccess("private")}
            >
              <div className="flex items-start gap-3">
                <Lock className="w-5 h-5 mt-0.5 text-gray-600" />
                <div>
                  <div className="font-medium">Private</div>
                  <div className="text-sm text-text-secondary">
                    Only admins and people you add to the project can search
                    for, view, create, or edit its issues.
                  </div>
                </div>
              </div>
            </button>
            <button
              className={`w-full text-left p-3 rounded-md border ${
                selectedAccess === "limited"
                  ? "border-blue-500 bg-blue-50"
                  : "border-border-primary hover:bg-neutral-50"
              }`}
              onClick={() => setSelectedAccess("limited")}
            >
              <div className="flex items-start gap-3">
                <Users className="w-5 h-5 mt-0.5 text-gray-600" />
                <div>
                  <div className="font-medium">Limited</div>
                  <div className="text-sm text-text-secondary">
                    Anyone with access to this Mira site can search for, view,
                    and comment on this project's issues. Only people you add to
                    the project can create and edit its issues.
                  </div>
                </div>
              </div>
            </button>
            <button
              className={`w-full text-left p-3 rounded-md border ${
                selectedAccess === "open"
                  ? "border-blue-500 bg-blue-50"
                  : "border-border-primary hover:bg-neutral-50"
              }`}
              onClick={() => setSelectedAccess("open")}
            >
              <div className="flex items-start gap-3">
                <Unlock className="w-5 h-5 mt-0.5 text-gray-600" />
                <div>
                  <div className="font-medium">Open</div>
                  <div className="text-sm text-text-secondary">
                    Anyone with access to this Mira site can search for, view,
                    create and edit this project's issues.
                  </div>
                </div>
              </div>
            </button>
          </div>
          <DialogFooter className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => setIsAccessModalOpen(false)}
              disabled={isUpdatingAccess}
            >
              Cancel
            </Button>
            <Button
              onClick={applyAccessChange}
              disabled={selectedAccess === currentAccess || isUpdatingAccess}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {isUpdatingAccess ? "Updating..." : "Change"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
