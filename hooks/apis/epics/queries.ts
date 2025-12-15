import { useQuery } from "@tanstack/react-query";
import { epicKeys } from "./keys";
import { getEpics, getEpicById, ListEpicsParams } from "./epic";

/**
 * Hook to fetch a list of epics with optional filtering by project.
 */
export const useGetEpicsQuery = (params?: ListEpicsParams) => {
  return useQuery({
    queryKey: epicKeys.lists(params),
    queryFn: () => getEpics(params),
    staleTime: 1000 * 60 * 5,
  });
};

/**
 * Hook to fetch a single epic by ID.
 */
export const useGetEpicQuery = (
  id: string | number,
  enabled: boolean = true
) => {
  return useQuery({
    queryKey: epicKeys.get(id),
    queryFn: () => getEpicById(id),
    enabled: !!id && enabled,
    staleTime: 1000 * 60 * 5,
  });
};
