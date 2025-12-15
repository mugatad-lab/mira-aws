import { useMutation } from "@tanstack/react-query";
import { getQueryClient } from "@/lib/query-client";
import { epicKeys } from "./keys";
import { createEpic, updateEpic, deleteEpic, CreateEpicInput, UpdateEpicRequest } from "./epic";
import type { Epic } from "@/hooks/types";

export const useCreateEpicMutation = () => {
  const queryClient = getQueryClient();
  return useMutation<Epic, unknown, CreateEpicInput>({
    mutationFn: (payload: CreateEpicInput) => createEpic(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: epicKeys.all });
    },
  });
};

export const useUpdateEpicMutation = () => {
  const queryClient = getQueryClient();
  return useMutation<Epic, unknown, { id: string | number; updates: UpdateEpicRequest }>({
    mutationFn: ({ id, updates }) =>
      updateEpic(id, updates),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: epicKeys.get(variables.id) });
      queryClient.invalidateQueries({ queryKey: epicKeys.all });
    },
  });
};

export const useDeleteEpicMutation = () => {
  const queryClient = getQueryClient();
  return useMutation<void, unknown, string | number>({
    mutationFn: (id) => deleteEpic(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: epicKeys.all });
    },
  });
};
