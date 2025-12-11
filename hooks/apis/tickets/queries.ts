import { useQuery } from "@tanstack/react-query";

import { ticketKeys } from "./keys";
import { getTickets } from "./ticket";

/**
 * Hook to fetch a list of tickets.
 * @param filters - Optional filters to apply to the query.
 * @returns The query result containing the list of tickets.
 */
export const useGetTicketsQuery = (filters?: Record<string, string>) => {
  return useQuery({
    queryKey: ticketKeys.lists(filters),
    queryFn: () => getTickets(filters),
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};
