"use client"

import React, { useState, useRef, useEffect } from "react"
import { createPortal } from "react-dom"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Textarea } from "@/components/ui/textarea"
import { useAppState } from "@/hooks/use-app-state"

interface MentionTextareaProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
  onMentionInsert?: (name: string, type: 'user' | 'team') => void
}

// Helper function to get all scrollable parents
function getScrollableParents(element: HTMLElement): HTMLElement[] {
  const parents: HTMLElement[] = []
  let parent = element.parentElement
  
  while (parent) {
    const style = window.getComputedStyle(parent)
    if (style.overflow === 'auto' || style.overflow === 'scroll' || 
        style.overflowY === 'auto' || style.overflowY === 'scroll') {
      parents.push(parent)
    }
    parent = parent.parentElement
  }
  
  return parents
}

export default function MentionTextarea({
  value,
  onChange,
  placeholder = "Add a comment...",
  className = "min-h-[80px] resize-none",
  onMentionInsert
}: MentionTextareaProps) {
  const [showMentions, setShowMentions] = useState(false)
  const [mentionQuery, setMentionQuery] = useState("")
  const [mentionPosition, setMentionPosition] = useState({ 
    top: 0, 
    left: 0,
    placement: 'bottom' as 'top' | 'bottom'
  })
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const { state } = useAppState()

  // Calculate dropdown position with smart placement
  const calculateDropdownPosition = (
    textarea: HTMLTextAreaElement,
    textBeforeCursor: string,
    cursorPosition: number
  ) => {
    const rect = textarea.getBoundingClientRect()
    const viewportHeight = window.innerHeight
    const viewportWidth = window.innerWidth
    
    // Calculate approximate position of @ symbol
    const lines = textBeforeCursor.split('\n')
    const currentLineIndex = lines.length - 1
    const currentLineText = lines[currentLineIndex]
    
    // Get computed styles for more accurate line height
    const computedStyle = window.getComputedStyle(textarea)
    const lineHeight = parseFloat(computedStyle.lineHeight) || 20
    const paddingTop = parseFloat(computedStyle.paddingTop) || 0
    const paddingLeft = parseFloat(computedStyle.paddingLeft) || 0
    
    // Estimate character width (monospace approximation)
    const fontSize = parseFloat(computedStyle.fontSize) || 14
    const charWidth = fontSize * 0.6 // Approximate character width
    
    // Calculate cursor position in textarea
    const cursorTop = rect.top + paddingTop + (currentLineIndex * lineHeight)
    const cursorLeft = rect.left + paddingLeft + (currentLineText.length * charWidth)
    
    // Dropdown dimensions (approximate)
    const dropdownHeight = 240 // max-h-60 = 240px
    const dropdownWidth = 256 // w-64 = 256px
    
    // Check available space below
    const spaceBelow = viewportHeight - cursorTop - lineHeight
    const spaceAbove = cursorTop - lineHeight
    
    // Determine placement: prefer bottom, but use top if not enough space
    const placement: 'top' | 'bottom' = spaceBelow >= dropdownHeight || spaceBelow >= spaceAbove 
      ? 'bottom' 
      : 'top'
    
    // Calculate top position
    let top: number
    if (placement === 'bottom') {
      top = cursorTop + lineHeight + 5
      // Ensure dropdown doesn't go below viewport
      if (top + dropdownHeight > viewportHeight) {
        top = Math.max(8, viewportHeight - dropdownHeight - 8)
      }
    } else {
      // When placing above, position dropdown so its bottom aligns near cursor
      top = cursorTop - dropdownHeight - 5
      // Ensure dropdown doesn't go above viewport
      if (top < 8) {
        top = 8
      }
    }
    
    // Calculate left position, ensuring it stays within viewport
    let left = cursorLeft
    const minLeft = 8 // Minimum margin from viewport edge
    const maxLeft = viewportWidth - dropdownWidth - 8
    
    if (left < minLeft) {
      left = minLeft
    } else if (left + dropdownWidth > viewportWidth - 8) {
      left = Math.max(minLeft, viewportWidth - dropdownWidth - 8)
    }
    
    setMentionPosition({ top, left, placement })
  }

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newContent = e.target.value
    onChange(newContent)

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
        
        // Calculate smart position relative to textarea with available space detection
        if (textareaRef.current) {
          calculateDropdownPosition(textareaRef.current, textBeforeCursor, cursorPosition)
        }
      } else {
        setShowMentions(false)
      }
    } else {
      setShowMentions(false)
    }
  }

  const insertMention = (name: string, type: 'user' | 'team') => {
    console.log('insertMention called with:', name, type)
    console.log('current value:', value)
    
    const currentText = value
    const lastAtIndex = currentText.lastIndexOf('@')
    
    console.log('lastAtIndex:', lastAtIndex)
    
    if (lastAtIndex !== -1) {
      // Find the end of the current mention query
      const afterAt = currentText.slice(lastAtIndex + 1)
      const spaceIndex = afterAt.search(/[\s\n]/)
      const endOfMention = spaceIndex === -1 ? currentText.length : lastAtIndex + 1 + spaceIndex
      
      const beforeAt = currentText.slice(0, lastAtIndex)
      const afterMention = currentText.slice(endOfMention)
      
      // Create simple text mention
      const newContent = `${beforeAt}@${name} ${afterMention}`
      
      console.log('new content:', newContent)
      
      onChange(newContent)
      setShowMentions(false)
      
      // Call the callback if provided
      if (onMentionInsert) {
        onMentionInsert(name, type)
      }
      
      // Focus and position cursor after the mention
      setTimeout(() => {
        if (textareaRef.current) {
          const newPosition = lastAtIndex + name.length + 2 // +2 for "@" and space
          textareaRef.current.focus()
          textareaRef.current.setSelectionRange(newPosition, newPosition)
        }
      }, 10)
    }
  }

  // Get filtered users and teams based on mention query
  const filteredUsers = state.jiraState.users.filter(user =>
    user.name.toLowerCase().includes(mentionQuery.toLowerCase())
  ).slice(0, 3)

  const filteredTeams = state.jiraState.teams.filter(team =>
    team.name.toLowerCase().includes(mentionQuery.toLowerCase())
  ).slice(0, 3)



  // Update position on scroll/resize to keep dropdown aligned with textarea
  useEffect(() => {
    if (!showMentions || !textareaRef.current) return

    const updatePosition = () => {
      if (textareaRef.current && value) {
        const textarea = textareaRef.current
        const cursorPosition = textarea.selectionStart
        const textBeforeCursor = value.slice(0, cursorPosition)
        const lastAtIndex = textBeforeCursor.lastIndexOf('@')
        
        if (lastAtIndex !== -1) {
          calculateDropdownPosition(textarea, textBeforeCursor, cursorPosition)
        }
      }
    }

    // Update position on scroll, resize, and input changes
    window.addEventListener('scroll', updatePosition, true)
    window.addEventListener('resize', updatePosition)
    
    // Also listen to scroll on parent containers
    const scrollableParents = textareaRef.current ? getScrollableParents(textareaRef.current) : []
    scrollableParents.forEach(parent => {
      parent.addEventListener('scroll', updatePosition, true)
    })

    // Initial position update
    updatePosition()

    return () => {
      window.removeEventListener('scroll', updatePosition, true)
      window.removeEventListener('resize', updatePosition)
      scrollableParents.forEach(parent => {
        parent.removeEventListener('scroll', updatePosition, true)
      })
    }
  }, [showMentions, value])

  // Handle click outside to close mentions
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node
      const isClickInTextarea = textareaRef.current?.contains(target)
      const isClickInDropdown = document.querySelector('.mention-dropdown')?.contains(target)
      
      if (showMentions && !isClickInTextarea && !isClickInDropdown) {
        console.log("Closing mentions due to outside click")
        setShowMentions(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [showMentions])

  // Render dropdown content
  const dropdownContent = showMentions && (filteredUsers.length > 0 || filteredTeams.length > 0) ? (
    <div 
      ref={dropdownRef}
      className="mention-dropdown fixed z-[100] bg-white border border-gray-200 rounded-lg shadow-lg max-w-xs w-64 max-h-60 overflow-y-auto"
      style={{ 
        top: `${mentionPosition.top}px`, 
        left: `${mentionPosition.left}px`
      }}
      onMouseDown={(e) => {
        e.preventDefault()
        e.stopPropagation()
      }}
    >
          {filteredUsers.map((user) => (
            <div
              key={user.id}
              className="flex items-center gap-3 p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0"
              onClick={(e) => {
                console.log("User clicked:", user.name)
                e.preventDefault()
                e.stopPropagation()
                insertMention(user.name, 'user')
              }}
            >
              <Avatar className="w-8 h-8">
                <AvatarFallback className="bg-blue-500 text-white text-xs font-semibold">
                  {user.initials}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-gray-900 truncate">{user.name}</div>
              </div>
            </div>
          ))}
          
          {filteredTeams.map((team) => (
            <div
              key={team.id}
              className="flex items-center gap-3 p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0"
              onClick={(e) => {
                console.log("Team clicked:", team.name)
                e.preventDefault()
                e.stopPropagation()
                insertMention(team.name, 'team')
              }}
            >
              <div className="w-8 h-8 bg-blue-100 rounded flex items-center justify-center">
                <svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M16 4c0-1.11.89-2 2-2s2 .89 2 2-.89 2-2 2-2-.89-2-2zM4 18v-4h3v4h2v-7.5c0-.83.67-1.5 1.5-1.5S12 9.67 12 10.5V18h2v-4h3v4h2V10.5c0-2.21-1.79-4-4-4H8.5c-2.21 0-4 1.79-4 4V18H4z"/>
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-gray-900 truncate">{team.name}</div>
                <div className="text-xs text-gray-500">{team.members?.length || 0} member{(team.members?.length || 0) !== 1 ? 's' : ''}</div>
              </div>
            </div>
          ))}
    </div>
  ) : null

  return (
    <div className="relative">
      <Textarea
        ref={textareaRef}
        value={value}
        onChange={handleChange}
        placeholder={placeholder}
        className={className}
      />
      
      {/* Render dropdown using portal to avoid overflow clipping */}
      {typeof window !== 'undefined' && dropdownContent && createPortal(
        dropdownContent,
        document.body
      )}
    </div>
  )
}