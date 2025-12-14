import { axiosInstance } from "@/lib/axios-instance";
import { ENDPOINTS } from "../endpoints";
import { SearchParams, SearchResponse } from "@/hooks/types";

// Re-export types for convenience
export type {
  SearchResultItem,
  SearchResponse,
  SearchParams,
} from "@/hooks/types";

/**
 * Performs a search query across tickets, projects, users, teams, and epics.
 * @param params - Search parameters including query string, optional types filter, and limit
 * @returns A promise that resolves to the search response
 */
export const search = async (params: SearchParams): Promise<SearchResponse> => {
  const { query, types, limit } = params;

  const { data } = await axiosInstance.get<SearchResponse>(
    ENDPOINTS.search.query(query, types?.join(","), limit)
  );

  return data;
};
