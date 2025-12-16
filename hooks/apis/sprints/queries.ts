import { useQuery } from "@tanstack/react-query";
import { sprintKeys } from "./keys";
import { getSprints, getSprintById, ListSprintsParams } from "./sprint";

export const useGetSprintsQuery = (params?: ListSprintsParams) => {
  return useQuery({
    queryKey: sprintKeys.lists(params),
    queryFn: () => getSprints(params),
    staleTime: 1000 * 30, // 30 seconds - reduced to ensure fresher data
  });
};

export const useGetSprintQuery = (id: string, enabled: boolean = true) => {
  return useQuery({
    queryKey: sprintKeys.get(id),
    queryFn: () => getSprintById(id),
    enabled: !!id && enabled,
    staleTime: 1000 * 30, // 30 seconds - reduced to ensure fresher data
  });
};
