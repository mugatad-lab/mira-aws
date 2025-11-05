'use client'

import React from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useAppState } from '@/hooks/use-app-state'
import { type User } from '@/hooks/types'

interface WatcherButtonProps {
  ticketId: string
  currentUser?: User
}

export default function WatcherButton({ 
  ticketId,
  currentUser
}: WatcherButtonProps) {
  const { state, dispatch } = useAppState()
  
  // Find the ticket
  const ticket = state.jiraState.tickets.find(t => t.id === ticketId)
  if (!ticket) return null
  
  // Get watchers from ticket data
  const watchers = ticket.watchers || []
  const watcherCount = watchers.length
  
  // Determine if current user is watching (use first user as current user if not provided)
  const user = currentUser || state.jiraState.users[0]
  const isWatching = watchers.some(watcher => watcher.id === user?.id)

  const handleToggleWatching = () => {
    if (!user) return
    
    if (isWatching) {
      dispatch({
        type: 'REMOVE_WATCHER_FROM_TICKET',
        payload: { ticketId, userId: user.id }
      })
    } else {
      dispatch({
        type: 'ADD_WATCHER_TO_TICKET',
        payload: { ticketId, user }
      })
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button 
          variant="outline" 
          size="sm" 
          className="flex items-center space-x-2 h-8 px-3 text-sm border-gray-300"
        >
          {isWatching ? (
            <EyeOff className="w-4 h-4" />
          ) : (
            <Eye className="w-4 h-4" />
          )}
          <span className="bg-blue-500 text-white text-xs px-1.5 py-0.5 rounded">
            {watcherCount}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        <DropdownMenuItem 
          onClick={handleToggleWatching}
          className="flex items-center space-x-2 px-3 py-2"
        >
          {isWatching ? (
            <EyeOff className="w-4 h-4" />
          ) : (
            <Eye className="w-4 h-4" />
          )}
          <span className="text-sm">
            {isWatching ? 'Stop watching' : 'Start watching'}
          </span>
          <span className="ml-auto text-xs bg-gray-100 px-1 py-0.5 rounded">
            W
          </span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <div className="px-3 py-2">
          <div className="text-sm text-gray-600 mb-2">
            Watching this work item
          </div>
          <div className="space-y-2">
            {watchers.map((watcher) => (
              <div key={watcher.id} className="flex items-center space-x-2">
                <Avatar className="w-6 h-6">
                  {watcher.avatar ? (
                    <AvatarImage src={watcher.avatar} alt={watcher.name} />
                  ) : (
                    <AvatarFallback className="text-xs bg-blue-500 text-white">
                      {watcher.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                    </AvatarFallback>
                  )}
                </Avatar>
                <span className="text-sm text-gray-900">{watcher.name}</span>
              </div>
            ))}
          </div>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}