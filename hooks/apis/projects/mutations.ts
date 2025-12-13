import { useMutation } from "@tanstack/react-query";
import { getQueryClient } from "@/lib/query-client";
import { projectKeys } from "./keys";
import {
  createProject,
  CreateProjectRequest,
  addMemberToProject,
  AddMemberToProjectRequest,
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
 * Hook to add a member to a project.
 * @returns The mutation result for adding a member.
 */
export const useAddMemberToProjectMutation = () => {
  const queryClient = getQueryClient();

  return useMutation({
    mutationFn: (request: AddMemberToProjectRequest) =>
      addMemberToProject(request),
    onSuccess: () => {
      // Invalidate projects to refetch with updated member list
      queryClient.invalidateQueries({ queryKey: projectKeys.all });
    },
  });
};
