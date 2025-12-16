import { useMutation } from "@tanstack/react-query";
import { getQueryClient } from "@/lib/query-client";
import { sprintKeys } from "./keys";
import { boardKeys } from "../boards/keys";
import {
  createSprint,
  CreateSprintRequest,
  updateSprint,
  UpdateSprintRequest,
  deleteSprint,
  startSprint,
  completeSprint,
} from "./sprint";
import type { Sprint } from "@/hooks/types";

// Helper to refetch all sprint-related queries (forces immediate UI update)
const refetchAllSprintQueries = async (
  queryClient: ReturnType<typeof getQueryClient>
) => {
  // Use refetchQueries to force immediate refetch and UI update
  await queryClient.refetchQueries({ queryKey: sprintKeys.all });
};

// Helper to refetch sprint and board queries (boards have activeSprints)
const refetchSprintAndBoardQueries = async (
  queryClient: ReturnType<typeof getQueryClient>
) => {
  // Refetch both sprints and boards since board.activeSprints changes
  await Promise.all([
    queryClient.refetchQueries({ queryKey: sprintKeys.all }),
    queryClient.refetchQueries({ queryKey: boardKeys.all }),
  ]);
};

export const useCreateSprintMutation = () => {
  const queryClient = getQueryClient();
  return useMutation<Sprint, unknown, CreateSprintRequest>({
    mutationFn: (req) => createSprint(req),
    onSuccess: async () => {
      await refetchAllSprintQueries(queryClient);
    },
  });
};

export const useUpdateSprintMutation = () => {
  const queryClient = getQueryClient();
  return useMutation<
    Sprint,
    unknown,
    { id: string; updates: UpdateSprintRequest }
  >({
    mutationFn: ({ id, updates }) => updateSprint(id, updates),
    onSuccess: async (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: sprintKeys.get(variables.id) });
      await refetchAllSprintQueries(queryClient);
    },
  });
};

export const useDeleteSprintMutation = () => {
  const queryClient = getQueryClient();
  return useMutation<void, unknown, string>({
    mutationFn: (id) => deleteSprint(id),
    onSuccess: async () => {
      await refetchAllSprintQueries(queryClient);
    },
  });
};

export const useStartSprintMutation = () => {
  const queryClient = getQueryClient();
  return useMutation<Sprint, unknown, string>({
    mutationFn: (id) => startSprint(id),
    onSuccess: async (_data, id) => {
      queryClient.invalidateQueries({ queryKey: sprintKeys.get(id) });
      // Refetch both sprints and boards since board.activeSprints changes when sprint starts
      await refetchSprintAndBoardQueries(queryClient);
    },
  });
};

export const useCompleteSprintMutation = () => {
  const queryClient = getQueryClient();
  return useMutation<Sprint, unknown, string>({
    mutationFn: (id) => completeSprint(id),
    onSuccess: async (_data, id) => {
      queryClient.invalidateQueries({ queryKey: sprintKeys.get(id) });
      // Refetch both sprints and boards since board.activeSprints changes when sprint completes
      await refetchSprintAndBoardQueries(queryClient);
    },
  });
};
