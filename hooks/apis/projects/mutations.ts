import { useMutation } from "@tanstack/react-query";
import { getQueryClient } from "@/lib/query-client";
import { projectKeys } from "./keys";
import { createProject, CreateProjectRequest } from "./project";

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
