import { axiosInstance } from "@/lib/axios-instance";
import { ENDPOINTS } from "../endpoints";
import {
  Comment,
  CreateCommentRequest,
  UpdateCommentRequest,
} from "@/hooks/types";
import { transformUsers } from "../users/user";

const transformComment = (data: any): Comment => {
  return {
    ...data,
    ticketId: data.ticket_id,
    parentId: data.parent_id,
    isEdited: data.is_edited,
    isDeleted: data.is_deleted,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
    editedAt: data.edited_at,
    editedBy: data.edited_by ? transformUsers(data.edited_by) : undefined,
    author: data.author ? transformUsers(data.author) : undefined,
  };
};

/**
 * Fetches a list of comments for a specific ticket.
 * @param ticketId - The ID of the ticket.
 * @returns A promise that resolves to the list of comments and total count.
 */
export const getComments = async (
  ticketId: string
): Promise<{ comments: Comment[]; total: number }> => {
  const { data } = await axiosInstance.get(ENDPOINTS.comments.list, {
    params: { ticketId },
  });
  const parcedComments = data.comments.map(transformComment);
  console.log({ parcedComments });
  return {
    comments: parcedComments,
    total: data.total,
  };
};

/**
 * Creates a new comment on a ticket.
 * @param ticketId - The ID of the ticket.
 * @param comment - The comment data.
 * @returns A promise that resolves to the created comment.
 */
export const createComment = async (
  ticketId: string,
  comment: CreateCommentRequest
): Promise<Comment> => {
  const { data } = await axiosInstance.post(
    ENDPOINTS.comments.create,
    { ...comment, ticket_id: ticketId },
    {
      params: { ticketId },
    }
  );
  return transformComment(data);
};

/**
 * Updates an existing comment.
 * @param commentId - The ID of the comment.
 * @param updates - The updates to apply.
 * @returns A promise that resolves to the updated comment.
 */
export const updateComment = async (
  commentId: string,
  updates: UpdateCommentRequest
): Promise<Comment> => {
  const { data } = await axiosInstance.patch(
    ENDPOINTS.comments.update(commentId),
    updates
  );
  return transformComment(data);
};

/**
 * Hard deletes a comment.
 * @param commentId - The ID of the comment.
 */
export const deleteComment = async (commentId: string): Promise<void> => {
  await axiosInstance.delete(ENDPOINTS.comments.delete(commentId));
};

/**
 * Soft deletes a comment.
 * @param commentId - The ID of the comment.
 * @returns A promise that resolves to the soft-deleted comment.
 */
export const softDeleteComment = async (
  commentId: string
): Promise<Comment> => {
  const { data } = await axiosInstance.delete(
    ENDPOINTS.comments.softDelete(commentId)
  );
  return transformComment(data);
};
