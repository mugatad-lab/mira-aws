import { useMutation } from "@tanstack/react-query";
import { getQueryClient } from "@/lib/query-client";
import { statusKeys } from "./keys";
import {
  createStatus,
  CreateStatusRequest,
  updateStatus,
  UpdateStatusRequest,
  deleteStatus,
} from "./status";

/**
 * Hook to create a new status.
 * @returns The mutation result for creating a status.
 */
export const useCreateStatusMutation = () => {
  const queryClient = getQueryClient();

  return useMutation({
    mutationFn: (request: CreateStatusRequest) => createStatus(request),
    onSuccess: () => {
      // Invalidate statuses list to refetch with the new status
      queryClient.invalidateQueries({ queryKey: statusKeys.all });
    },
  });
};

/**
 * Hook to update a status.
 * @returns The mutation result for updating a status.
 */
export const useUpdateStatusMutation = () => {
  const queryClient = getQueryClient();

  return useMutation({
    mutationFn: (request: UpdateStatusRequest) => updateStatus(request),
    onSuccess: (_data, variables) => {
      // Invalidate both status list and specific status detail
      queryClient.invalidateQueries({ queryKey: statusKeys.all });
      queryClient.invalidateQueries({
        queryKey: statusKeys.get(variables.statusId),
      });
    },
  });
};

/**
 * Hook to delete a status.
 * @returns The mutation result for deleting a status.
 */
export const useDeleteStatusMutation = () => {
  const queryClient = getQueryClient();

  return useMutation({
    mutationFn: (statusId: string) => deleteStatus(statusId),
    onSuccess: () => {
      // Invalidate statuses list to refetch without the deleted status
      queryClient.invalidateQueries({ queryKey: statusKeys.all });
    },
  });
};
