import { useMutation } from "@tanstack/react-query";
import { getQueryClient } from "@/lib/query-client";
import { userKeys } from "./keys";
import { createUser, updateUser, deleteUser } from "./user";
import { CreateUserRequest, UpdateUserRequest } from "@/hooks/types";

export const useCreateUserMutation = () => {
  const queryClient = getQueryClient();

  return useMutation({
    mutationFn: (user: CreateUserRequest) => createUser(user),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userKeys.all });
    },
  });
};

export const useUpdateUserMutation = () => {
  const queryClient = getQueryClient();
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: UpdateUserRequest }) =>
      updateUser(id, updates),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: userKeys.get(variables.id) });
      queryClient.invalidateQueries({ queryKey: userKeys.all });
    },
  });
};

export const useDeleteUserMutation = () => {
  const queryClient = getQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteUser(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userKeys.all });
    },
  });
};
