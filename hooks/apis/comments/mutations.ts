import { useMutation, useQueryClient } from "@tanstack/react-query";
import { commentKeys } from "./keys";
import {
  createComment,
  updateComment,
  deleteComment,
  softDeleteComment,
} from "./comment";
import { CreateCommentRequest, UpdateCommentRequest } from "@/hooks/types";

export const useCreateCommentMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      ticket_id,
      comment,
    }: {
      ticket_id: string;
      comment: CreateCommentRequest;
    }) => createComment(ticket_id, comment),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: commentKeys.list(variables.ticket_id),
      });
    },
  });
};

export const useUpdateCommentMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      updates,
    }: {
      id: string;
      updates: UpdateCommentRequest;
    }) => updateComment(id, updates),
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: commentKeys.list(data.ticketId),
      });
    },
  });
};

export const useDeleteCommentMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      commentId,
      ticketId,
    }: {
      commentId: string;
      ticketId: string;
    }) => deleteComment(commentId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: commentKeys.list(variables.ticketId),
      });
    },
  });
};

export const useSoftDeleteCommentMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (commentId: string) => softDeleteComment(commentId),
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: commentKeys.list(data.ticketId),
      });
    },
  });
};
