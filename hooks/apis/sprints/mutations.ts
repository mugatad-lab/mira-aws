import { useMutation } from "@tanstack/react-query";
import { getQueryClient } from "@/lib/query-client";
import { sprintKeys } from "./keys";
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

export const useCreateSprintMutation = () => {
  const queryClient = getQueryClient();
  return useMutation<Sprint, unknown, CreateSprintRequest>({
    mutationFn: (req) => createSprint(req),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: sprintKeys.all });
    },
  });
};

export const useUpdateSprintMutation = () => {
  const queryClient = getQueryClient();
  return useMutation<Sprint, unknown, { id: string; updates: UpdateSprintRequest }>(
    {
      mutationFn: ({ id, updates }) => updateSprint(id, updates),
      onSuccess: (_data, variables) => {
        queryClient.invalidateQueries({ queryKey: sprintKeys.get(variables.id) });
        queryClient.invalidateQueries({ queryKey: sprintKeys.all });
      },
    }
  );
};

export const useDeleteSprintMutation = () => {
  const queryClient = getQueryClient();
  return useMutation<void, unknown, string>({
    mutationFn: (id) => deleteSprint(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: sprintKeys.all });
    },
  });
};

export const useStartSprintMutation = () => {
  const queryClient = getQueryClient();
  return useMutation<Sprint, unknown, string>({
    mutationFn: (id) => startSprint(id),
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: sprintKeys.get(id) });
      queryClient.invalidateQueries({ queryKey: sprintKeys.all });
    },
  });
};

export const useCompleteSprintMutation = () => {
  const queryClient = getQueryClient();
  return useMutation<Sprint, unknown, string>({
    mutationFn: (id) => completeSprint(id),
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: sprintKeys.get(id) });
      queryClient.invalidateQueries({ queryKey: sprintKeys.all });
    },
  });
};
