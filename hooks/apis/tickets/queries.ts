import { useQuery } from "@tanstack/react-query";

import { ticketKeys } from "./keys";
import { getTickets, getTicketById } from "./ticket";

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

/**
 * Hook to fetch a single ticket by ID.
 * @param id - The ID of the ticket to fetch.
 * @returns The query result containing the ticket.
 */
export const useGetTicketQuery = (id: string, enabled: boolean = true) => {
  return useQuery({
    queryKey: ticketKeys.get(id),
    queryFn: () => getTicketById(id),
    enabled: !!id && enabled,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};
