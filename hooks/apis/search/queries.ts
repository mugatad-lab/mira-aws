import { useQuery } from "@tanstack/react-query";
import { searchKeys } from "./keys";
import { search, SearchParams } from "./search";

// Minimum query length to enable search
// This is to prevent unnecessary API calls when the query is empty
// Not sure for the value now, but it's a good idea to have it.
export const MIN_SEARCH_TEXT_QUERY_LENGTH = 1;

/**
 * Hook to perform a search query across tickets, projects, users, teams, and epics.
 * @param params - Search parameters including query string, optional types filter, and limit
 * @param enabled - Whether the query should be enabled (default: true)
 * @returns The query result containing the search response
 */
export const useSearchQuery = (
  params: SearchParams,
  enabled: boolean = true
) => {
  const { query, types, limit } = params;

  const shouldEnable =
    enabled && query.trim().length >= MIN_SEARCH_TEXT_QUERY_LENGTH;

  return useQuery({
    queryKey: searchKeys.query(query, types, limit),
    queryFn: () => search(params),
    enabled: shouldEnable,
    staleTime: 1000 * 30, // 30 seconds (shorter than teams/users since search is more dynamic)
  });
};
