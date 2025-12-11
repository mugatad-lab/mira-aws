import { axiosInstance } from "@/lib/axios-instance";
import { ENDPOINTS } from "../endpoints";
import { CreateTicketRequest, Ticket } from "@/hooks/types";

/**
 * Fetches a list of tickets, optionally filtered.
 * @param filters - Optional filters to apply to the query.
 * @returns A promise that resolves to the list of tickets.
 */
const transformTicket = (data: any): Ticket => {
  return {
    ...data,
    projectId: data.project_id?.toString(),
    boardId: data.board_id?.toString(),
    sprintId: data.sprint_id?.toString(),
    parentId: data.parent_id,
    epicId: data.epic_id,
    storyPoints: data.story_points,
    dueDate: data.due_date,
    startDate: data.start_date,
    timeSpent: data.time_spent,
    timeEstimate: data.time_estimate,
    isArchived: data.is_archived,
    linkedWorkItems: data.linked_work_items,
    restrictsTo: data.restricts_to,
    webLinks: data.web_links,
    linkedPages: data.linked_pages,
  };
};

export const getTickets = async (
  filters?: Record<string, string>
): Promise<{ tickets: Ticket[]; total: number }> => {
  const { data } = await axiosInstance.get(ENDPOINTS.tickets.all, {
    params: filters,
  });

  // Handle case where API might return array directly or object
  const ticketsData = Array.isArray(data) ? data : data.tickets || [];
  const total = Array.isArray(data) ? data.length : data.total || 0;

  return {
    tickets: ticketsData.map(transformTicket),
    total,
  };
};

export const createTicket = async (
  ticket: CreateTicketRequest
): Promise<Ticket> => {
  const endpoint = ENDPOINTS.tickets.create;
  const { data } = await axiosInstance.post(endpoint, ticket);
  return transformTicket(data);
};

export const getTicketById = async (id: string): Promise<Ticket> => {
  const { data } = await axiosInstance.get(ENDPOINTS.tickets.get(id));
  return transformTicket(data);
};

export const updateTicket = async (
  id: string,
  updates: Partial<Ticket>
): Promise<Ticket> => {
  const { data } = await axiosInstance.patch(
    ENDPOINTS.tickets.update(id),
    updates
  );
  return transformTicket(data);
};

export const deleteTicket = async (id: string): Promise<void> => {
  await axiosInstance.delete(ENDPOINTS.tickets.delete(id));
};

export const assignTicket = async (
  id: string,
  assigneeId: string
): Promise<Ticket> => {
  const { data } = await axiosInstance.post(ENDPOINTS.tickets.assign(id), {
    assigneeId,
  });

  return transformTicket(data);
};

export const unassignTicket = async (id: string): Promise<Ticket> => {
  const { data } = await axiosInstance.delete(ENDPOINTS.tickets.assign(id));
  return transformTicket(data);
};

export const addLabel = async (
  id: string,
  labelId: string
): Promise<Ticket> => {
  const { data } = await axiosInstance.post(ENDPOINTS.tickets.labels(id), {
    labelId,
  });
  return transformTicket(data);
};

export const removeLabel = async (
  id: string,
  labelId: string
): Promise<void> => {
  await axiosInstance.delete(ENDPOINTS.tickets.removeLabel(id, labelId));
};

export const addWatcher = async (
  id: string,
  userId: string
): Promise<Ticket> => {
  const { data } = await axiosInstance.post(ENDPOINTS.tickets.watchers(id), {
    userId,
  });

  return transformTicket(data);
};

export const removeWatcher = async (
  id: string,
  userId: string
): Promise<void> => {
  await axiosInstance.delete(ENDPOINTS.tickets.removeWatcher(id, userId));
};

export const moveTicketToSprint = async (
  id: string,
  sprintId: string
): Promise<Ticket> => {
  const { data } = await axiosInstance.patch(ENDPOINTS.tickets.sprint(id), {
    sprintId,
  });

  return transformTicket(data);
};

export const removeTicketFromSprint = async (id: string): Promise<Ticket> => {
  const { data } = await axiosInstance.delete(ENDPOINTS.tickets.sprint(id));
  return transformTicket(data);
};

export const assignTicketToEpic = async (
  id: string,
  epicId: string
): Promise<Ticket> => {
  const { data } = await axiosInstance.patch(ENDPOINTS.tickets.epic(id), {
    epicId,
  });

  return transformTicket(data);
};

export const addWebLink = async (
  id: string,
  link: { url: string; description: string }
): Promise<any> => {
  const { data } = await axiosInstance.post(
    ENDPOINTS.tickets.weblinks(id),
    link
  );
  return data;
};

export const voteOnTicket = async (id: string): Promise<any> => {
  const { data } = await axiosInstance.post(ENDPOINTS.tickets.votes(id));
  return data;
};

export const removeVote = async (id: string): Promise<void> => {
  await axiosInstance.delete(ENDPOINTS.tickets.votes(id));
};
