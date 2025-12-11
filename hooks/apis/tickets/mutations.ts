import { useMutation } from "@tanstack/react-query";
import { getQueryClient } from "@/lib/query-client";
import { ticketKeys } from "./keys";
import {
  createTicket,
  updateTicket,
  deleteTicket,
  assignTicket,
  unassignTicket,
  addLabel,
  removeLabel,
  addWatcher,
  removeWatcher,
  moveTicketToSprint,
  removeTicketFromSprint,
  assignTicketToEpic,
  addWebLink,
  voteOnTicket,
  removeVote,
} from "./ticket";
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
      const parentTicketId = variables.parent_id;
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

export const useUpdateTicketMutation = () => {
  const queryClient = getQueryClient();
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: any }) =>
      updateTicket(id, updates),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ticketKeys.get(variables.id) });
      queryClient.invalidateQueries({ queryKey: ticketKeys.lists() });
    },
  });
};

export const useDeleteTicketMutation = () => {
  const queryClient = getQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteTicket(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ticketKeys.all });
    },
  });
};

export const useAssignTicketMutation = () => {
  const queryClient = getQueryClient();
  return useMutation({
    mutationFn: ({ id, assigneeId }: { id: string; assigneeId: string }) =>
      assignTicket(id, assigneeId),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ticketKeys.get(variables.id) });
      queryClient.invalidateQueries({ queryKey: ticketKeys.lists() });
    },
  });
};

export const useUnassignTicketMutation = () => {
  const queryClient = getQueryClient();
  return useMutation({
    mutationFn: (id: string) => unassignTicket(id),
    onSuccess: (data, id) => {
      queryClient.invalidateQueries({ queryKey: ticketKeys.get(id) });
      queryClient.invalidateQueries({ queryKey: ticketKeys.lists() });
    },
  });
};

export const useAddLabelMutation = () => {
  const queryClient = getQueryClient();
  return useMutation({
    mutationFn: ({ id, labelId }: { id: string; labelId: string }) =>
      addLabel(id, labelId),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ticketKeys.get(variables.id) });
      queryClient.invalidateQueries({ queryKey: ticketKeys.lists() });
    },
  });
};

export const useRemoveLabelMutation = () => {
  const queryClient = getQueryClient();
  return useMutation({
    mutationFn: ({ id, labelId }: { id: string; labelId: string }) =>
      removeLabel(id, labelId),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ticketKeys.get(variables.id) });
      queryClient.invalidateQueries({ queryKey: ticketKeys.lists() });
    },
  });
};

export const useAddWatcherMutation = () => {
  const queryClient = getQueryClient();
  return useMutation({
    mutationFn: ({ id, userId }: { id: string; userId: string }) =>
      addWatcher(id, userId),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ticketKeys.get(variables.id) });
    },
  });
};

export const useRemoveWatcherMutation = () => {
  const queryClient = getQueryClient();
  return useMutation({
    mutationFn: ({ id, userId }: { id: string; userId: string }) =>
      removeWatcher(id, userId),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ticketKeys.get(variables.id) });
    },
  });
};

export const useMoveTicketToSprintMutation = () => {
  const queryClient = getQueryClient();
  return useMutation({
    mutationFn: ({ id, sprintId }: { id: string; sprintId: string }) =>
      moveTicketToSprint(id, sprintId),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ticketKeys.get(variables.id) });
      queryClient.invalidateQueries({ queryKey: ticketKeys.lists() });
    },
  });
};

export const useRemoveTicketFromSprintMutation = () => {
  const queryClient = getQueryClient();
  return useMutation({
    mutationFn: (id: string) => removeTicketFromSprint(id),
    onSuccess: (data, id) => {
      queryClient.invalidateQueries({ queryKey: ticketKeys.get(id) });
      queryClient.invalidateQueries({ queryKey: ticketKeys.lists() });
    },
  });
};

export const useAssignTicketToEpicMutation = () => {
  const queryClient = getQueryClient();
  return useMutation({
    mutationFn: ({ id, epicId }: { id: string; epicId: string }) =>
      assignTicketToEpic(id, epicId),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ticketKeys.get(variables.id) });
      queryClient.invalidateQueries({ queryKey: ticketKeys.lists() });
    },
  });
};

export const useAddWebLinkMutation = () => {
  const queryClient = getQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      link,
    }: {
      id: string;
      link: { url: string; description: string };
    }) => addWebLink(id, link),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ticketKeys.get(variables.id) });
    },
  });
};

export const useVoteOnTicketMutation = () => {
  const queryClient = getQueryClient();
  return useMutation({
    mutationFn: (id: string) => voteOnTicket(id),
    onSuccess: (data, id) => {
      queryClient.invalidateQueries({ queryKey: ticketKeys.get(id) });
    },
  });
};

export const useRemoveVoteMutation = () => {
  const queryClient = getQueryClient();
  return useMutation({
    mutationFn: (id: string) => removeVote(id),
    onSuccess: (data, id) => {
      queryClient.invalidateQueries({ queryKey: ticketKeys.get(id) });
    },
  });
};
