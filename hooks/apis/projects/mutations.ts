import { useMutation } from "@tanstack/react-query";
import { getQueryClient } from "@/lib/query-client";
import { projectKeys } from "./keys";
import {
  createProject,
  CreateProjectRequest,
  addMemberToProject,
  AddMemberToProjectRequest,
  removeMemberFromProject,
  RemoveMemberFromProjectRequest,
  updateProject,
  UpdateProjectRequest,
  deleteProject,
  updateMemberRole,
  UpdateMemberRoleRequest,
} from "./project";

/**
 * Hook to create a new project.
 * @returns The mutation result for creating a project.
 */
export const useCreateProjectMutation = () => {
  const queryClient = getQueryClient();

  return useMutation({
    mutationFn: (request: CreateProjectRequest) => createProject(request),
    onSuccess: () => {
      // Invalidate projects list to refetch with the new project
      queryClient.invalidateQueries({ queryKey: projectKeys.all });
    },
  });
};

/**
 * Hook to update a project member's role.
 * @returns The mutation result for updating a member's role.
 */
export const useUpdateProjectMemberRoleMutation = () => {
  const queryClient = getQueryClient();

  return useMutation({
    mutationFn: (request: UpdateMemberRoleRequest) => updateMemberRole(request),
    onSuccess: (_data, variables) => {
      // Invalidate both project list and specific project detail
      queryClient.invalidateQueries({ queryKey: projectKeys.all });
      queryClient.invalidateQueries({
        queryKey: projectKeys.get(variables.projectId),
      });
    },
  });
};

/**
 * Hook to add a member to a project.
 * @returns The mutation result for adding a member.
 */
export const useAddMemberToProjectMutation = () => {
  const queryClient = getQueryClient();

  return useMutation({
    mutationFn: (request: AddMemberToProjectRequest) =>
      addMemberToProject(request),
    onSuccess: (_data, variables) => {
      // Invalidate both project list and specific project detail
      queryClient.invalidateQueries({ queryKey: projectKeys.all });
      queryClient.invalidateQueries({
        queryKey: projectKeys.get(variables.projectId),
      });
    },
  });
};

/**
 * Hook to remove a member from a project.
 * @returns The mutation result for removing a member.
 */
export const useRemoveMemberFromProjectMutation = () => {
  const queryClient = getQueryClient();

  return useMutation({
    mutationFn: (request: RemoveMemberFromProjectRequest) =>
      removeMemberFromProject(request),
    onSuccess: (_data, variables) => {
      // Invalidate both project list and specific project detail
      queryClient.invalidateQueries({ queryKey: projectKeys.all });
      queryClient.invalidateQueries({
        queryKey: projectKeys.get(variables.projectId),
      });
    },
  });
};

/**
 * Hook to update a project.
 * @returns The mutation result for updating a project.
 */
export const useUpdateProjectMutation = () => {
  const queryClient = getQueryClient();

  return useMutation({
    mutationFn: (request: UpdateProjectRequest) => updateProject(request),
    onSuccess: (_data, variables) => {
      // Invalidate both project list and specific project detail
      queryClient.invalidateQueries({ queryKey: projectKeys.all });
      queryClient.invalidateQueries({
        queryKey: projectKeys.get(variables.projectId),
      });
    },
  });
};

/**
 * Hook to delete a project.
 * @returns The mutation result for deleting a project.
 */
export const useDeleteProjectMutation = () => {
  const queryClient = getQueryClient();

  return useMutation({
    mutationFn: (projectId: string) => deleteProject(projectId),
    onSuccess: () => {
      // Invalidate projects list to refetch without the deleted project
      queryClient.invalidateQueries({ queryKey: projectKeys.all });
    },
  });
};
