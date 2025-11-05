"use client"

import { useState } from "react"
import CommentInput from "./comment-input"
import CommentDisplay from "./comment-display"

interface Comment {
  id: string
  userInitials: string
  userName: string
  timestamp: string
  content: string
}

export default function CommentSection() {
  const [comments, setComments] = useState<Comment[]>([])

  const handleSaveComment = (content: string) => {
    const newComment: Comment = {
      id: Date.now().toString(),
      userInitials: "AB",
      userName: "Andre Boothe",
      timestamp: "now",
      content: content,
    }

    setComments((prevComments) => [newComment, ...prevComments])
  }

  const handleDeleteComment = (commentId: string) => {
    setComments((prevComments) => prevComments.filter((comment) => comment.id !== commentId))
  }

  const handleEditComment = (commentId: string, newContent: string) => {
    setComments((prevComments) =>
      prevComments.map((comment) =>
        comment.id === commentId ? { ...comment, content: newContent, timestamp: "edited" } : comment,
      ),
    )
  }

  return (
    <div className="w-full max-w-2xl mx-auto space-y-4">
      {/* Comment Input */}
      <CommentInput onSave={handleSaveComment} />

      {/* Comments List */}
      <div className="space-y-4">
        {comments.map((comment) => (
          <CommentDisplay
            key={comment.id}
            userInitials={comment.userInitials}
            userName={comment.userName}
            timestamp={comment.timestamp}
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
  )
}
