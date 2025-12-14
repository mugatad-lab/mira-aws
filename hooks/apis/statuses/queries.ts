import { useQuery } from "@tanstack/react-query";
import { statusKeys } from "./keys";
import { getStatuses, getStatusById } from "./status";

/**
 * Hook to fetch a list of statuses.
 * @returns The query result containing the list of statuses.
 */
export const useGetStatusesQuery = () => {
  return useQuery({
    queryKey: statusKeys.lists(),
    queryFn: () => getStatuses(),
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

/**
 * Hook to fetch a single status by ID.
 * @param id - The ID of the status to fetch.
 * @param enabled - Whether the query should be enabled (defaults to true).
 * @returns The query result containing the status.
 */
export const useGetStatusQuery = (id: string, enabled: boolean = true) => {
  return useQuery({
    queryKey: statusKeys.get(id),
    queryFn: () => getStatusById(id),
    enabled: !!id && enabled,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};
