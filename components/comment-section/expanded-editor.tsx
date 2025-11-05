"use client"

import { useState, useRef, useEffect } from "react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { useAppState } from "@/hooks/use-app-state"
import {
  Bold,
  Italic,
  MoreHorizontal,
  ChevronDown,
  List,
  ListOrdered,
  Paperclip,
  Link,
  ImageIcon,
  AtSign,
  Smile,
  Table,
  Code,
  Plus,
  X,
  Sparkles,
  MessageCircle,
} from "lucide-react"

interface ExpandedEditorProps {
  initialContent?: string
  placeholder?: string
  onSave?: (content: string) => void
  onCancel?: () => void
  userInitials?: string
  saveButtonText?: string
}

export default function ExpandedEditor({
  initialContent = "",
  placeholder = "Type /ai for Atlassian Intelligence or @ to mention and notify someone.",
  onSave,
  onCancel,
  userInitials = "AB",
  saveButtonText = "Save",
}: ExpandedEditorProps) {
  const [content, setContent] = useState(initialContent)
  const [showMentions, setShowMentions] = useState(false)
  const [mentionQuery, setMentionQuery] = useState("")
  const [mentionPosition, setMentionPosition] = useState({ top: 0, left: 0 })
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const { state } = useAppState()

  const handleSave = () => {
    if (content.trim() && onSave) {
      onSave(content.trim())
    }
  }

  const handleCancel = () => {
    setContent(initialContent)
    onCancel?.()
  }

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newContent = e.target.value
    setContent(newContent)

    // Check for @ mentions
    const cursorPosition = e.target.selectionStart
    const textBeforeCursor = newContent.slice(0, cursorPosition)
    const lastAtIndex = textBeforeCursor.lastIndexOf('@')
    
    if (lastAtIndex !== -1) {
      const textAfterAt = textBeforeCursor.slice(lastAtIndex + 1)
      // Check if there's no space after @ (still typing the mention)
      if (!textAfterAt.includes(' ') && !textAfterAt.includes('\n')) {
        setMentionQuery(textAfterAt)
        setShowMentions(true)
        
        // Calculate position for dropdown (simplified positioning)
        if (textareaRef.current) {
          const rect = textareaRef.current.getBoundingClientRect()
          setMentionPosition({
            top: rect.bottom + 5,
            left: rect.left + 16
          })
        }
      } else {
        setShowMentions(false)
      }
    } else {
      setShowMentions(false)
    }
  }

  const insertMention = (name: string, type: 'user' | 'team') => {
    const cursorPosition = textareaRef.current?.selectionStart || 0
    const textBeforeCursor = content.slice(0, cursorPosition)
    const lastAtIndex = textBeforeCursor.lastIndexOf('@')
    
    if (lastAtIndex !== -1) {
      const beforeAt = content.slice(0, lastAtIndex)
      const afterMention = content.slice(cursorPosition)
      const newContent = `${beforeAt}@${name} ${afterMention}`
      setContent(newContent)
      setShowMentions(false)
      
      // Focus back to textarea
      setTimeout(() => {
        if (textareaRef.current) {
          const newPosition = lastAtIndex + name.length + 2
          textareaRef.current.focus()
          textareaRef.current.setSelectionRange(newPosition, newPosition)
        }
      }, 0)
    }
  }

  // Get filtered users and teams based on mention query
  const filteredUsers = state.jiraState.users.filter(user =>
    user.name.toLowerCase().includes(mentionQuery.toLowerCase())
  ).slice(0, 3)

  const filteredTeams = state.jiraState.teams.filter(team =>
    team.name.toLowerCase().includes(mentionQuery.toLowerCase())
  ).slice(0, 3)

  // Handle click outside to close mentions
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (showMentions && textareaRef.current && !textareaRef.current.contains(event.target as Node)) {
        setShowMentions(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [showMentions])

  return (
    <div className="w-full max-w-2xl mx-auto p-4">
      <div className="flex gap-3">
        {/* Avatar */}
        <Avatar className="w-10 h-10 bg-blue-500 text-white font-medium">
          <AvatarFallback className="bg-blue-500 text-white">{userInitials}</AvatarFallback>
        </Avatar>

        {/* Expanded Editor */}
        <div className="flex-1">
          <div className="border border-gray-200 rounded-lg bg-white">
            {/* Toolbar */}
            {/* TODO: complete toolbar functionality it is currently left out because of project scope */}
            <div className="flex items-center gap-1 p-2 border-b border-gray-200">
              {/* <Button variant="ghost" size="sm" className="h-8 px-2">
                <span className="text-sm">Tt</span>
                <ChevronDown className="w-3 h-3 ml-1" />
              </Button>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                <Bold className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                <Italic className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                <MoreHorizontal className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="sm" className="h-8 px-2">
                <span className="text-lg font-bold">A</span>
                <ChevronDown className="w-3 h-3 ml-1" />
              </Button>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                <List className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                <ListOrdered className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                <Paperclip className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                <Link className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                <ImageIcon className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                <AtSign className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                <Smile className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                <Table className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                <Code className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                <Plus className="w-4 h-4" />
              </Button> */}
              <div className="flex-1" />
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={handleCancel}>
                <X className="w-4 h-4" />
              </Button>
            </div>

            {/* Text Input with Icons */}
            <div className="relative">
              <Textarea
                ref={textareaRef}
                placeholder={placeholder}
                className="min-h-[100px] border-none p-4 pr-16 resize-none focus-visible:ring-0 text-gray-700 placeholder:text-gray-400"
                autoFocus
                value={content}
                onChange={handleContentChange}
              />
              <div className="absolute right-3 top-3 flex gap-2">
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0 rounded-full bg-green-100 hover:bg-green-200">
                  <Sparkles className="w-4 h-4 text-green-600" />
                </Button>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0 rounded-full bg-green-100 hover:bg-green-200">
                  <MessageCircle className="w-4 h-4 text-green-600" />
                </Button>
              </div>
            </div>
          </div>

          {/* Mention Dropdown */}
          {showMentions && (filteredUsers.length > 0 || filteredTeams.length > 0) && (
            <div 
              className="fixed z-50 bg-white border border-gray-200 rounded-lg shadow-lg max-w-xs w-64 max-h-60 overflow-y-auto"
              style={{ 
                top: mentionPosition.top, 
                left: mentionPosition.left 
              }}
            >
              {filteredUsers.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center gap-3 p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                  onClick={() => insertMention(user.name, 'user')}
                >
                  <Avatar className="w-8 h-8">
                    <AvatarFallback className="bg-blue-500 text-white text-xs font-semibold">
                      {user.initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-gray-900 truncate">{user.name}</div>
                    <div className="text-xs text-gray-500">1 member, including you</div>
                  </div>
                </div>
              ))}
              
              {filteredTeams.map((team) => (
                <div
                  key={team.id}
                  className="flex items-center gap-3 p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                  onClick={() => insertMention(team.name, 'team')}
                >
                  <div className="w-8 h-8 bg-blue-100 rounded flex items-center justify-center">
                    <svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M16 4c0-1.11.89-2 2-2s2 .89 2 2-.89 2-2 2-2-.89-2-2zM4 18v-4h3v4h2v-7.5c0-.83.67-1.5 1.5-1.5S12 9.67 12 10.5V18h2v-4h3v4h2V10.5c0-2.21-1.79-4-4-4H8.5c-2.21 0-4 1.79-4 4V18H4z"/>
                    </svg>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-gray-900 truncate">{team.name}</div>
                    <div className="text-xs text-gray-500">Team • {team.members?.length || 0} member{(team.members?.length || 0) !== 1 ? 's' : ''}, including you</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-2 mt-3">
            <Button className="bg-blue-600 hover:bg-blue-700 text-white" onClick={handleSave}>
              {saveButtonText}
            </Button>
            <Button variant="ghost" onClick={handleCancel}>
              Cancel
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
