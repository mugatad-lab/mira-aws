import { useQuery } from "@tanstack/react-query";
import { boardKeys } from "./keys";
import { getBoards, getBoardById } from "./board";

/**
 * Hook to fetch a list of boards.
 * @param filters - Optional filters to apply to the query.
 * @returns The query result containing the list of boards.
 */
export const useGetBoardsQuery = (filters?: Record<string, string>) => {
  return useQuery({
    queryKey: boardKeys.lists(filters),
    queryFn: () => getBoards(filters),
    staleTime: 1000 * 30, // 30 seconds - reduced for fresher data
  });
};

/**
 * Hook to fetch a single board by ID.
 * @param id - The ID of the board to fetch.
 * @returns The query result containing the board.
 */
export const useGetBoardQuery = (id: string, enabled: boolean = true) => {
  return useQuery({
    queryKey: boardKeys.get(id),
    queryFn: () => getBoardById(id),
    enabled: !!id && enabled,
    staleTime: 1000 * 30, // 30 seconds - reduced for fresher data
  });
};
