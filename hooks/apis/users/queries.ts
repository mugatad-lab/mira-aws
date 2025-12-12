import { useQuery } from "@tanstack/react-query";
import { userKeys } from "./keys";
import { getUsers, getUserById } from "./user";

/**
 * Hook to fetch a list of users.
 * @param filters - Optional filters to apply to the query.
 * @returns The query result containing the list of users.
 */
export const useGetUsersQuery = (filters?: Record<string, string>) => {
  return useQuery({
    queryKey: userKeys.lists(filters),
    queryFn: () => getUsers(filters),
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

/**
 * Hook to fetch a single user by ID.
 * @param id - The ID of the user to fetch.
 * @returns The query result containing the user.
 */
export const useGetUserQuery = (id: string, enabled: boolean = true) => {
  return useQuery({
    queryKey: userKeys.get(id),
    queryFn: () => getUserById(id),
    enabled: !!id && enabled,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};
