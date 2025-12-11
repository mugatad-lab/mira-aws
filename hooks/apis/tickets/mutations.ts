import { useMutation } from "@tanstack/react-query";
import { getQueryClient } from "@/lib/query-client";
import { ticketKeys } from "./keys";
import { createTicket } from "./ticket";
import { CreateTicketRequest } from "@/hooks/types";

/**
 * Hook to create a new ticket.
 * Invalidates the 'tickets' query key on success.
 * @returns The mutation object for creating a ticket.
 */
export const useCreateTicketMutation = () => {
  const queryClient = getQueryClient();

  return useMutation({
    mutationFn: (ticket: CreateTicketRequest) => createTicket(ticket),
    onSuccess: (newTicket, variables) => {
      // If this is a child ticket, invalidate and refetch the parent ticket
      // to ensure childTickets list is updated
      const parentTicketId = variables.parentId;
      if (parentTicketId) {
        queryClient.invalidateQueries({
          queryKey: ticketKeys.get(parentTicketId),
        });
        queryClient.refetchQueries({
          queryKey: ticketKeys.get(parentTicketId),
        });
      }

      queryClient.invalidateQueries({ queryKey: ticketKeys.all });
    },
  });
};
