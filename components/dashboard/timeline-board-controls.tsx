'use client'

import React from 'react'
import { Search, ChevronDown, MoreHorizontal } from 'lucide-react'
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  DropdownMenuCheckboxItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { useAppState } from '@/hooks/use-app-state'
import { User, TicketType, StatusCategory, TicketPriority } from '@/hooks/types'

interface TimelineFilters {
  types: TicketType[]
  statuses: StatusCategory[]
  labels: string[]
  epics: string[] // Array of epic IDs
  users: string[] // Array of user IDs for filtering by assignee
}

interface TimelineBoardControlsProps {
  searchQuery?: string
  onSearchChange?: (query: string) => void
  boardId?: string
  filters?: TimelineFilters
  onFiltersChange?: (filters: TimelineFilters) => void
}

export default function TimelineBoardControls({
  searchQuery = '',
  onSearchChange = () => {},
  boardId,
  filters = { types: [], statuses: [], labels: [], epics: [], users: [] },
  onFiltersChange = () => {}
}: TimelineBoardControlsProps) {
  const { state } = useAppState()

  // Get board columns for dynamic status options
  const currentBoard = state.jiraState.boards[0]; // or get the current project's board
  const boardColumns = currentBoard?.boardColumns || [];
  
  // Get the board and related users
  const board = boardId ? state.jiraState.boards.find(b => b.id === boardId) : null
  const project = board ? state.jiraState.projects.find(p => p.id === board.projectId) : null
  
  // Get all unique users involved in this board's project (from epic tickets)
  const getBoardUsers = (): User[] => {
    if (!board || !project) return []
    
    const userMap = new Map<string, User>()
    
    // Get epics for this project
    const projectEpics = (state.jiraState.epics || []).filter(epic => 
      epic.projectId === board.projectId
    )
    
    // Get all tickets from these epics
    const epicTicketIds = new Set(projectEpics.flatMap(epic => epic.tickets))
    const projectTickets = state.jiraState.tickets.filter(ticket => 
      epicTicketIds.has(ticket.id)
    )
    
    // Collect assignees from tickets
    projectTickets.forEach(ticket => {
      if (ticket.assignee) {
        userMap.set(ticket.assignee.id, ticket.assignee)
      }
      if (ticket.reporter) {
        userMap.set(ticket.reporter.id, ticket.reporter)
      }
    })
    
    return Array.from(userMap.values()).slice(0, 5) // Limit to first 5 users
  }
  
  const boardUsers = getBoardUsers()

  // Get available filter options from tickets within epics for this project
  const getProjectTicketsFromEpics = () => {
    if (!board) return []
    
    // Get epics for this project
    const projectEpics = (state.jiraState.epics || []).filter(epic => 
      epic.projectId === board.projectId
    )
    
    // Get all tickets from these epics
    const epicTicketIds = new Set(projectEpics.flatMap(epic => epic.tickets))
    
    return state.jiraState.tickets.filter(ticket => 
      epicTicketIds.has(ticket.id)
    )
  }

  const projectTickets = getProjectTicketsFromEpics()

  const availableTypes = Array.from(new Set(projectTickets.map(ticket => ticket.type).filter(Boolean)))
  
  // Show all possible status types from the system, not just those used in current epics
  // Get available statuses from board columns with fallback
  const availableStatuses = boardColumns.length > 0 
    ? boardColumns.map(column => column.type)
    : Object.values(StatusCategory)
  
  const availableLabels = Array.from(new Set(
    projectTickets.flatMap(ticket => ticket.labels?.map(label => label.name) || [])
  ))

  // Get available epics for this project
  const availableEpics = (state.jiraState.epics || []).filter(epic => 
    epic.projectId === board?.projectId
  )

  // Filter handlers
  const handleTypeChange = (type: string) => {
    const newTypes = type === 'all' ? [] : [type as TicketType]
    onFiltersChange({ ...filters, types: newTypes })
  }

  const handleStatusChange = (status: string) => {
    const newStatuses = status === 'all' ? [] : [status as StatusCategory]
    onFiltersChange({ ...filters, statuses: newStatuses })
  }

  const handleLabelChange = (label: string) => {
    const newLabels = label === 'all' ? [] : [label]
    onFiltersChange({ ...filters, labels: newLabels })
  }

  const handleEpicChange = (epicId: string) => {
    const currentEpics = filters.epics || []
    let newEpics: string[]
    
    if (epicId === 'all') {
      newEpics = []
    } else {
      // Toggle epic selection
      if (currentEpics.includes(epicId)) {
        newEpics = currentEpics.filter(id => id !== epicId)
      } else {
        newEpics = [...currentEpics, epicId]
      }
    }
    
    onFiltersChange({ ...filters, epics: newEpics })
  }

  // Handle user filter toggle
  const handleUserToggle = (userId: string) => {
    const currentUsers = filters.users || []
    const updatedUsers = currentUsers.includes(userId)
      ? currentUsers.filter(id => id !== userId)  // Remove if already selected
      : [...currentUsers, userId]  // Add if not selected
    
    onFiltersChange({
      ...filters,
      users: updatedUsers
    })
  }

  return (
    <div className="flex items-center justify-between p-4 border-b">
      <div className="flex items-center gap-4">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            placeholder="Search timeline"
            className="pl-10 w-64"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>

        {/* User Avatars */}
        <TooltipProvider>
          <div className="flex items-center -space-x-1">
            {boardUsers.length > 0 ? (
              boardUsers.map((user, index) => {
                const isSelected = filters.users?.includes(user.id) || false
                return (
                  <Tooltip key={user.id}>
                    <TooltipTrigger asChild>
                      <Avatar 
                        className={`w-8 h-8 border-2 shadow-sm cursor-pointer hover:scale-105 transition-all ${
                          isSelected 
                            ? 'border-blue-500 ring-2 ring-blue-200' 
                            : 'border-white'
                        }`} 
                        style={{ zIndex: boardUsers.length - index }}
                        onClick={() => handleUserToggle(user.id)}
                      >
                        {user.avatar ? (
                          <AvatarImage src={user.avatar} alt={user.name} />
                        ) : (
                          <AvatarFallback className={`text-white text-xs font-semibold ${
                            isSelected ? 'bg-blue-700' : 'bg-blue-600'
                          }`}>
                            {user.initials}
                          </AvatarFallback>
                        )}
                      </Avatar>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>{user.name} {isSelected ? '(filtered)' : ''}</p>
                    </TooltipContent>
                  </Tooltip>
                )
              })
            ) : (
              // Fallback to single avatar if no users found
              <Tooltip>
                <TooltipTrigger asChild>
                  <Avatar className="w-8 h-8 cursor-pointer hover:scale-105 transition-transform">
                    <AvatarFallback className="bg-blue-600 text-white text-xs font-semibold">
                      AB
                    </AvatarFallback>
                  </Avatar>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Default User</p>
                </TooltipContent>
              </Tooltip>
            )}
            {boardUsers.length > 5 && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="w-8 h-8 rounded-full bg-gray-100 border-2 border-white shadow-sm flex items-center justify-center text-xs font-medium text-gray-600 cursor-pointer hover:scale-105 transition-transform">
                    +{boardUsers.length - 5}
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{boardUsers.length - 5} more users</p>
                </TooltipContent>
              </Tooltip>
            )}
          </div>
        </TooltipProvider>

        {/* Filters */}
        {/* Epic Filter */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="w-20">
              Epic
              <ChevronDown className="ml-1 h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-80 max-h-80 overflow-y-auto">
            <div className="p-2">
              <Input
                placeholder="Search Epic filters..."
                className="mb-2"
              />
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuCheckboxItem
              checked={filters.epics.length === 0}
              onCheckedChange={() => handleEpicChange('all')}
            >
              All Epics
            </DropdownMenuCheckboxItem>
            <DropdownMenuSeparator />
            {availableEpics.map((epic) => (
              <DropdownMenuCheckboxItem
                key={epic.id}
                checked={filters.epics.includes(epic.id)}
                onCheckedChange={() => handleEpicChange(epic.id)}
              >
                {epic.name}
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <Select 
          value={filters.types.length > 0 ? filters.types[0] : 'all'} 
          onValueChange={handleTypeChange}
        >
          <SelectTrigger className="w-24">
            <SelectValue placeholder="Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            {availableTypes.map((type) => (
              <SelectItem key={type} value={type}>
                {type.charAt(0).toUpperCase() + type.slice(1)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select 
          value={filters.statuses.length > 0 ? filters.statuses[0] : 'all'} 
          onValueChange={handleStatusChange}
        >
          <SelectTrigger className="w-32">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            {availableStatuses.map((status) => {
              // Get the display name for the status
              const displayName = boardColumns.length > 0 
                ? boardColumns.find(col => col.type === status)?.name || status
                : status.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase());
              
              return (
                <SelectItem key={status} value={status}>
                  {displayName}
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>

        <Select 
          value={filters.labels.length > 0 ? filters.labels[0] : 'all'} 
          onValueChange={handleLabelChange}
        >
          <SelectTrigger className="w-28">
            <SelectValue placeholder="Label" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Labels</SelectItem>
            {availableLabels.length > 0 ? (
              availableLabels.map((label) => (
                <SelectItem key={label} value={label}>
                  {label}
                </SelectItem>
              ))
            ) : (
              <SelectItem value="none" disabled>No labels</SelectItem>
            )}
          </SelectContent>
        </Select>
      </div>

      {/* Settings */}
      {/* <Button variant="ghost" size="sm">
        <div className="w-6 h-6 grid grid-cols-3 gap-0.5">
          {[...Array(9)].map((_, i) => (
            <div key={i} className="w-1 h-1 bg-gray-400 rounded-full"></div>
          ))}
        </div>
      </Button> */}
    </div>
  )
}