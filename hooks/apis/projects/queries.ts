import { useQuery } from "@tanstack/react-query";
import { projectKeys } from "./keys";
import { getProjects, getProjectById, ListProjectsParams } from "./project";

/**
 * Hook to fetch a list of projects with optional filtering.
 * @param params - Optional filter parameters (isActive)
 * @returns The query result containing the list of projects.
 */
export const useGetProjectsQuery = (params?: ListProjectsParams) => {
  return useQuery({
    queryKey: projectKeys.lists(params),
    queryFn: () => getProjects(params),
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

/**
 * Hook to fetch a single project by ID.
 * @param id - The ID of the project to fetch.
 * @param enabled - Whether the query should be enabled (defaults to true).
 * @returns The query result containing the project.
 */
export const useGetProjectQuery = (id: string, enabled: boolean = true) => {
  return useQuery({
    queryKey: projectKeys.get(id),
    queryFn: () => getProjectById(id),
    enabled: !!id && enabled,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};
