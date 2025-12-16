"use client";

import CommentInput from "./comment-input";
import CommentDisplay from "./comment-display";
import { useAppState } from "@/hooks/use-app-state";

export default function CommentSection() {
  const { state, dispatch } = useAppState();
  const { comments, currentUser } = state.jiraState;
  const { selectedTicket } = state.uiState;

  console.log(P);
  const handleSaveComment = (content: string) => {
    if (!selectedTicket || !currentUser) return;

    dispatch({
      type: "CREATE_COMMENT",
      payload: {
        ticket_id: selectedTicket.id,
        comment: {
          content,
          author_id: currentUser.id,
        },
      },
    });
  };

  const handleDeleteComment = (commentId: string) => {
    dispatch({
      type: "DELETE_COMMENT",
      payload: commentId,
    });
  };

  const handleEditComment = (commentId: string, newContent: string) => {
    if (!currentUser) return;
    dispatch({
      type: "EDIT_COMMENT",
      payload: {
        commentId,
        content: newContent,
        editedBy: currentUser,
      },
    });
  };

  return (
    <div className="w-full max-w-2xl mx-auto space-y-4">
      {/* Comment Input */}
      <CommentInput onSave={handleSaveComment} />

      {/* Comments List */}
      <div className="space-y-4">
        {comments.map((comment) => (
          <CommentDisplay
            key={comment.id}
            userInitials={comment.author.initials}
            userName={comment.author.name}
            timestamp={new Date(comment.createdAt).toLocaleString()}
            content={comment.content}
            onDelete={() => handleDeleteComment(comment.id)}
            onEdit={(newContent) => handleEditComment(comment.id, newContent)}
          />
        ))}
      </div>

      {/* Empty State */}
      {comments.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          <p>No comments yet. Be the first to comment!</p>
        </div>
      )}
    </div>
  );
}
