"use client";

import { useState, use } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ChevronLeft,
  Plus,
  Trash2,
  MoreHorizontal,
  UserPlus,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useAppState } from "@/hooks/use-app-state";
import { type User, UserRole } from "@/hooks/types";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useGetProjectQuery } from "@/hooks/apis/projects/queries";

interface PageProps {
  params: {
    id: string;
  };
}

export default function ProjectMembersPage({ params }: PageProps) {
  const resolvedParams = use(params as any) as { id: string };
  const projectId = resolvedParams.id;
  const router = useRouter();
  const { state, dispatch } = useAppState();

  // Fetch full project details (includes members array)
  const {
    data: apiProject,
    isLoading: isLoadingProject,
    error: projectError,
  } = useGetProjectQuery(projectId);

  // Use API project data (has full members), fallback to state
  const project =
    apiProject ||
    state.jiraState.projects.find((p) => p.id === projectId) ||
    state.uiState.currentProject;

  const isLoading = isLoadingProject || state.uiState.loading.projects;
  const error = projectError || state.uiState.errors.projects;
  const isRemoving = false;

  const [selectedUserId, setSelectedUserId] = useState("");
  const [role, setRole] = useState<"admin" | "member" | "viewer">("member");
  const [memberToRemove, setMemberToRemove] = useState<User | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isAdding, setIsAdding] = useState(false);

  // Get users that are not already members of this project
  const existingMemberIds = new Set(
    project?.members?.map((m) => String(m.id)) || []
  );
  const availableUsers = (state.jiraState.users || []).filter(
    (user) => !existingMemberIds.has(String(user.id))
  );

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId || !role || !project) return;

    const selectedUser = state.jiraState.users.find(
      (u) => String(u.id) === selectedUserId
    );
    if (!selectedUser) return;

    setIsAdding(true);
    try {
      const member: User = {
        ...selectedUser,
        role: role as any,
      };
      dispatch({
        type: "ADD_MEMBER_TO_PROJECT",
        payload: { projectId: project.id, member },
      });
      // Reset form
      setSelectedUserId("");
      setRole("member");
    } catch (error) {
      console.error("Failed to add member:", error);
    } finally {
      setIsAdding(false);
    }
  };

  const handleRemoveMember = async (member: User) => {
    setMemberToRemove(member);
    setIsDialogOpen(true);
  };

  const confirmRemoveMember = async () => {
    if (memberToRemove) {
      try {
        if (project) {
          dispatch({
            type: "REMOVE_MEMBER_FROM_PROJECT",
            payload: { projectId: project.id, memberId: memberToRemove.id },
          });
        }
        setIsDialogOpen(false);
        setMemberToRemove(null);
      } catch (error) {
        console.error("Failed to remove member:", error);
      }
    }
  };

  if (isLoading) {
    return <div className="p-8 text-center">Loading project details...</div>;
  }

  if (error || !project) {
    return (
      <div className="p-8 text-center text-red-500">Error loading project</div>
    );
  }

  return (
    <div className="h-screen flex flex-col">
      <header className="border-b border-border-primary p-4 bg-white flex items-center">
        <button
          onClick={() => router.back()}
          className="flex items-center text-primary-400 hover:text-primary-500"
        >
          <ChevronLeft className="h-4 w-4 mr-2" />
          <span>Back to Projects</span>
        </button>
        <h1 className="text-xl font-semibold ml-6">Project Members</h1>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Main content */}
        <div className="flex-1 p-6 overflow-auto">
          <div className="max-w-4xl mx-auto">
            <div className="bg-white rounded-md border border-border-primary overflow-hidden">
              <div className="p-4 border-b border-border-primary bg-neutral-50 flex items-center justify-between">
                <h2 className="font-medium">People with access</h2>
                <div className="flex gap-2">
                  <TooltipProvider delayDuration={0}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex items-center cursor-not-allowed opacity-60"
                          onClick={(e) => e.preventDefault()}
                        >
                          <UserPlus className="h-4 w-4 mr-2" />
                          Invite by email
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="bottom">
                        <p>This feature is not yet implemented</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
              </div>

              <div className="p-6">
                <form
                  onSubmit={handleAddMember}
                  className="grid grid-cols-4 gap-4 mb-6"
                >
                  <div className="space-y-2 col-span-2">
                    <Label htmlFor="user">Select User</Label>
                    <Select
                      value={selectedUserId}
                      onValueChange={setSelectedUserId}
                    >
                      <SelectTrigger id="user">
                        <SelectValue placeholder="Select a user to add" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectLabel>Available Users</SelectLabel>
                          {availableUsers.length === 0 ? (
                            <div className="px-2 py-1.5 text-sm text-gray-500">
                              No available users
                            </div>
                          ) : (
                            availableUsers.map((user) => (
                              <SelectItem key={user.id} value={String(user.id)}>
                                <div className="flex items-center gap-2">
                                  <span>{user.name}</span>
                                  <span className="text-gray-400">
                                    ({user.email})
                                  </span>
                                </div>
                              </SelectItem>
                            ))
                          )}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2 col-span-1">
                    <Label htmlFor="role">Role</Label>
                    <Select
                      value={role}
                      onValueChange={(value) => setRole(value as any)}
                    >
                      <SelectTrigger id="role">
                        <SelectValue placeholder="Select a role" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectLabel>Roles</SelectLabel>
                          <SelectItem value="admin">Administrator</SelectItem>
                          <SelectItem value="member">Member</SelectItem>
                          <SelectItem value="viewer">Viewer</SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="col-span-1 flex items-end">
                    <Button
                      type="submit"
                      disabled={isAdding || !selectedUserId}
                      className="w-full"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      {isAdding ? "Adding..." : "Add member"}
                    </Button>
                  </div>
                </form>

                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Member</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead className="w-[80px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {project.members.map((member) => (
                      <TableRow key={member.id}>
                        <TableCell>
                          <div className="flex items-center">
                            <Avatar className="h-8 w-8 mr-3">
                              <AvatarImage
                                src={member.avatar}
                                alt={member.name}
                              />
                              <AvatarFallback>{member.initials}</AvatarFallback>
                            </Avatar>
                            <div>
                              <div className="font-medium">{member.name}</div>
                              {member.id === project.lead.id && (
                                <div className="text-xs text-gray-500">
                                  Project Lead
                                </div>
                              )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Select
                            defaultValue={
                              member.role === UserRole.Admin
                                ? "Admin"
                                : member.role === UserRole.Viewer
                                ? "Viewer"
                                : "Member"
                            }
                            onValueChange={(val) => {
                              const newRole =
                                val === "Admin"
                                  ? UserRole.Admin
                                  : val === "Viewer"
                                  ? UserRole.Viewer
                                  : UserRole.Member;
                              dispatch({
                                type: "UPDATE_USER_ROLE_IN_PROJECT",
                                payload: {
                                  projectId: project.id,
                                  userId: member.id,
                                  newRole,
                                },
                              });
                            }}
                          >
                            <SelectTrigger className="w-[110px] h-8">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Member">Member</SelectItem>
                              <SelectItem value="Admin">Admin</SelectItem>
                              <SelectItem value="Viewer">Viewer</SelectItem>
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell>{member.email}</TableCell>
                        <TableCell>
                          {member.id !== project.lead.id && (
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
                            </DropdownMenu>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          </div>
        </div>
      </div>

      <AlertDialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <AlertDialogContent className="bg-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Remove member</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove {memberToRemove?.name} from this
              project? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700"
              onClick={confirmRemoveMember}
              disabled={isRemoving}
            >
              {isRemoving ? "Removing..." : "Remove"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
