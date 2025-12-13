import { axiosInstance } from "@/lib/axios-instance";
import { ENDPOINTS } from "../endpoints";

/**
 * Backend search result item structure
 */
export interface SearchResultItem {
  id: string;
  type: "ticket" | "project" | "user" | "team" | "epic";
  title: string;
  description?: string;
  url?: string;
}

/**
 * Backend search response structure
 */
export interface SearchResponse {
  query: string;
  results: SearchResultItem[];
  total: number;
}

/**
 * Search parameters
 */
export interface SearchParams {
  query: string;
  types?: string[];
  limit?: number;
}

/**
 * Performs a search query across tickets, projects, users, teams, and epics.
 * @param params - Search parameters including query string, optional types filter, and limit
 * @returns A promise that resolves to the search response
 */
export const search = async (
  params: SearchParams
): Promise<SearchResponse> => {
  const { query, types, limit } = params;
  
  const { data } = await axiosInstance.get<SearchResponse>(
    ENDPOINTS.search.query(query, types?.join(","), limit)
  );
  
  return data;
};

