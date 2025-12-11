import { axiosInstance } from "@/lib/axios-instance";
import { ENDPOINTS } from "../endpoints";
import { CreateTicketRequest, Ticket } from "@/hooks/types";

/**
 * Fetches a list of tickets, optionally filtered.
 * @param filters - Optional filters to apply to the query.
 * @returns A promise that resolves to the list of tickets.
 */
export const getTickets = async (
  filters?: Record<string, string>
): Promise<Ticket[]> => {
  const { data } = await axiosInstance.get(ENDPOINTS.tickets.all, {
    params: filters,
  });
  return data;
};

/**
 * Creates a new ticket.
 * @param ticket - The ticket data to create.
 * @returns A promise that resolves to the created ticket.
 */
export const createTicket = async (
  ticket: CreateTicketRequest
): Promise<Ticket> => {
  const endpoint = ENDPOINTS.tickets.create;
  const { data } = await axiosInstance.post(endpoint, ticket);
  return data;
};
