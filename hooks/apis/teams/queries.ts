import { useQuery } from "@tanstack/react-query";
import { teamKeys } from "./keys";
import { getTeams, getTeamById } from "./team";

/**
 * Hook to fetch a list of teams.
 * @returns The query result containing the list of teams.
 */
export const useGetTeamsQuery = () => {
  return useQuery({
    queryKey: teamKeys.lists(),
    queryFn: () => getTeams(),
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

/**
 * Hook to fetch a single team by ID.
 * @param id - The ID of the team to fetch.
 * @returns The query result containing the team.
 */
export const useGetTeamQuery = (id: string, enabled: boolean = true) => {
  return useQuery({
    queryKey: teamKeys.get(id),
    queryFn: () => getTeamById(id),
    enabled: !!id && enabled,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};
