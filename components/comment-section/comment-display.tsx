"use client"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { ThumbsUp, Smile } from "lucide-react"
import { useState } from "react"
import DeleteModal from "./delete-modal"
import ExpandedEditor from "./expanded-editor"

interface CommentDisplayProps {
  userInitials?: string
  userName?: string
  timestamp?: string
  content?: string
  onDelete?: () => void
  onEdit?: (newContent: string) => void
}

export default function CommentDisplay({
  userInitials = "A",
  userName = "User",
  timestamp = "now",
  content = "tes",
  onDelete,
  onEdit,
}: CommentDisplayProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [editContent, setEditContent] = useState(content)
  const [showDeleteModal, setShowDeleteModal] = useState(false)

  const handleEdit = () => {
    setIsEditing(true)
    setEditContent(content)
  }

  const handleSaveEdit = (newContent: string) => {
    if (onEdit) {
      onEdit(newContent)
      setIsEditing(false)
    }
  }

  const handleCancelEdit = () => {
    setIsEditing(false)
    setEditContent(content)
  }

  return (
    <div className="w-full max-w-2xl mx-auto p-4">
      <div className="flex gap-3">
        {/* Avatar */}
        <Avatar className="w-10 h-10 bg-blue-500 text-white font-medium">
          <AvatarFallback className="bg-blue-500 text-white">{userInitials}</AvatarFallback>
        </Avatar>

        {/* Comment Content */}
        <div className="flex-1">
          {/* User Info */}
          <div className="mb-1">
            <h4 className="font-semibold text-gray-900 text-sm">{userName}</h4>
            <p className="text-xs text-gray-500">{timestamp}</p>
          </div>

          {/* Comment Text */}
          <div className="mb-3">
            {isEditing ? (
              <ExpandedEditor
                initialContent={content}
                onSave={handleSaveEdit}
                onCancel={handleCancelEdit}
                userInitials={userInitials}
                saveButtonText="Save"
                placeholder="Edit your comment..."
              />
            ) : (
              <p className="text-gray-800 text-sm">{content}</p>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-4">
            {/* TODO: complete like and smiley functionality it is currently left out because of project scope */}
            {/* <Button variant="ghost" size="sm" className="h-8 px-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100">
              <ThumbsUp className="w-4 h-4 mr-1" />
            </Button>
            <Button variant="ghost" size="sm" className="h-8 px-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100">
              <Smile className="w-4 h-4 mr-1" />
            </Button> */}
            <Button
              variant="ghost"
              size="sm"
              className="h-8 px-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 text-sm"
              onClick={handleEdit}
              disabled={isEditing}
            >
              Edit
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 px-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 text-sm"
              onClick={() => setShowDeleteModal(true)}
            >
              Delete
            </Button>
          </div>
        </div>
      </div>
      {/* Delete Modal */}
      <DeleteModal isOpen={showDeleteModal} onClose={() => setShowDeleteModal(false)} onConfirm={() => onDelete?.()} />
    </div>
  )
}
