'use client'

import React, { useState } from 'react'
import { Plus, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAppState } from '@/hooks/use-app-state'
import { type WebLink } from '@/hooks/types'

interface WebLinksProps {
  ticketId: string
  showFormInitially?: boolean
}

export default function WebLinks({ ticketId, showFormInitially = false }: WebLinksProps) {
  const { state, dispatch } = useAppState()
  const [showAddForm, setShowAddForm] = useState(showFormInitially)
  const [url, setUrl] = useState('')
  const [description, setDescription] = useState('')

  // Find the ticket
  const ticket = state.jiraState.tickets.find(t => t.id === ticketId)
  if (!ticket) return null

  // Get web links from ticket data
  const webLinks = ticket.webLinks || []

  const handleAddWebLink = () => {
    if (!url.trim()) return

    const newWebLink: WebLink = {
      id: `weblink-${Date.now()}`,
      url: url.trim(),
      description: description.trim() || url.trim(),
      ticketId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    dispatch({
      type: 'ADD_WEB_LINK_TO_TICKET',
      payload: { ticketId, webLink: newWebLink }
    })

    // Reset form
    setUrl('')
    setDescription('')
    setShowAddForm(false)
  }

  const handleCancel = () => {
    setUrl('')
    setDescription('')
    setShowAddForm(false)
  }

  const handleRemoveWebLink = (webLinkId: string) => {
    dispatch({
      type: 'REMOVE_WEB_LINK_FROM_TICKET',
      payload: { ticketId, webLinkId }
    })
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
      <h3 className="text-xl font-bold text-text-primary mb-2">Web links</h3>
        
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowAddForm(true)}
          className="h-6 w-6 p-0"
        >
          <Plus className="w-4 h-4" />
        </Button>
      </div>

      {/* Existing Web Links */}
      {webLinks.length > 0 && (
        <div className="space-y-2">
          {webLinks.map((webLink) => (
            <div key={webLink.id} className="flex items-center space-x-2 group">
              <ExternalLink className="w-4 h-4 text-gray-400 flex-shrink-0" />
              <a
                href={webLink.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-md text-blue-600 hover:text-blue-800 hover:underline flex-1 truncate"
              >
                {webLink.description}
              </a>
              <button
                onClick={() => handleRemoveWebLink(webLink.id)}
                className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-600 text-xs"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Add Web Link Form */}
      {showAddForm && (
        <div className="space-y-3 p-3 border border-gray-200 rounded-lg bg-gray-50">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              URL
            </label>
            <Input
              type="url"
              placeholder="https://www.example.com"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Link text
            </label>
            <Input
              type="text"
              placeholder="Add a description..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="text-sm"
            />
          </div>
          <div className="flex justify-end space-x-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleCancel}
              className="text-sm"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleAddWebLink}
              disabled={!url.trim()}
              className="text-sm"
            >
              Link
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}