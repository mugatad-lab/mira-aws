"use client"

import { useState, useEffect } from "react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import ExpandedEditor from "./expanded-editor"

interface CommentInputProps {
  onSave?: (content: string) => void
  userInitials?: string
}

export default function CommentInput({ onSave, userInitials = "US" }: CommentInputProps = {}) {
  const [isExpanded, setIsExpanded] = useState(false)
  const [content, setContent] = useState("")

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Check if 'M' or 'm' is pressed and no input is focused
      if ((event.key === "M" || event.key === "m") && !isExpanded) {
        // Make sure we're not typing in an input field
        const activeElement = document.activeElement
        const isInputFocused =
          activeElement &&
          (activeElement.tagName === "INPUT" ||
            activeElement.tagName === "TEXTAREA" ||
            (activeElement as HTMLElement).contentEditable === "true")

        if (!isInputFocused) {
          event.preventDefault()
          setIsExpanded(true)
        }
      }
    }

    document.addEventListener("keydown", handleKeyDown)

    return () => {
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [isExpanded])

  const handleClick = () => {
    setIsExpanded(true)
  }

  const handleCancel = () => {
    setIsExpanded(false)
  }

  const handleSave = (content: string) => {
    if (onSave) {
      onSave(content)
      setIsExpanded(false)
    }
  }

  if (isExpanded) {
    return (
      <ExpandedEditor
        onSave={handleSave}
        onCancel={handleCancel}
        placeholder="Type /ai for Atlassian Intelligence or @ to mention and notify someone."
        userInitials={userInitials}
      />
    )
  }

  return (
    <div className="w-full max-w-2xl mx-auto p-4">
      <div className="flex gap-3">
        {/* Avatar */}
        <Avatar className="w-10 h-10 bg-blue-500 text-white font-medium">
          <AvatarFallback className="bg-blue-500 text-white">{userInitials}</AvatarFallback>
        </Avatar>

        {/* Comment Input Section */}
        <div className="flex-1">
          <div
            className="border border-gray-200 rounded-lg p-4 bg-white cursor-text hover:border-gray-300 transition-colors"
            onClick={handleClick}
          >
            {/* Text Input */}
            <Textarea
              placeholder="Add a comment..."
              className="min-h-[80px] border-none p-0 resize-none focus-visible:ring-0 text-gray-600 placeholder:text-gray-400 cursor-text"
              readOnly
            />

            {/* Suggestion Buttons */}
            <div className="flex gap-2 mt-3">
              <Button
                variant="outline"
                size="sm"
                className="text-gray-600 border-gray-200 hover:bg-gray-50 bg-transparent"
              >
                Who is working on this...?
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="text-gray-600 border-gray-200 hover:bg-gray-50 bg-transparent"
              >
                Status update...
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="text-gray-600 border-gray-200 hover:bg-gray-50 bg-transparent"
              >
                Thanks...
              </Button>
            </div>
          </div>

          {/* Pro Tip */}
          <div className="mt-2 text-sm text-gray-500">
            <span className="font-medium">Pro tip:</span> press{" "}
            <kbd className="px-1.5 py-0.5 text-xs font-semibold text-gray-800 bg-gray-100 border border-gray-200 rounded">
              M
            </kbd>{" "}
            to comment
          </div>
        </div>
      </div>
    </div>
  )
}
