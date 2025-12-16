import { useQuery } from "@tanstack/react-query";
import { commentKeys } from "./keys";
import { getComments } from "./comment";

/**
 * Hook to fetch a list of comments for a ticket.
 * @param ticketId - The ID of the ticket.
 * @returns The query result containing the list of comments.
 */
export const useGetCommentsQuery = (ticketId: string) => {
  return useQuery({
    queryKey: commentKeys.list(ticketId),
    queryFn: () => getComments(ticketId),
    enabled: !!ticketId,
  });
};
