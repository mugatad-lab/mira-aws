"use client"

import { Search, ChevronLeft } from 'lucide-react'
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { TeamsList } from "@/components/teams/teams-list"
import { CreateTeamModal } from "@/components/teams/create-team-modal"
import { AddPeopleModal } from "@/components/teams/add-people-modal"
import { SearchDropdown } from "@/components/teams/search-dropdown"
import { useAppState } from '@/hooks/use-app-state'
import { UserRole, User } from '@/hooks/types'
import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'

  

export default function TeamsPage() {
  const router = useRouter()
  // Use the new appReducer directly
  const { state, dispatch } = useAppState()
  
  // Get modal states from global state
  const isCreateModalOpen = state.uiState.modals.createTeam
  const isAddPeopleModalOpen = state.uiState.modals.addPeople
  const { teams } = state.jiraState
  const { users } = state.jiraState
  
  const [searchQuery, setSearchQuery] = useState("")
  const [isSearchFocused, setIsSearchFocused] = useState(false)
  const [showSearchDropdown, setShowSearchDropdown] = useState(false)
  const searchRef = useRef<HTMLDivElement>(null)

  // Handle clicking outside search to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSearchDropdown(false)
        setIsSearchFocused(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])



  const handleAddPeople = (peopleData: {
    emails: string[]
    project: string
    source?: 'manual' | 'google' | 'slack' | 'microsoft'
  }) => {
    // Here you would typically send this data to your backend
  }

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setSearchQuery(value)
    setShowSearchDropdown(value.trim().length > 0 && isSearchFocused)
  }

  const handleSearchFocus = () => {
    setIsSearchFocused(true)
    setShowSearchDropdown(searchQuery.trim().length > 0)
  }

  const handleTeamSelect = (team: any) => {
    setSearchQuery(team.name)
    setShowSearchDropdown(false)
    setIsSearchFocused(false)
    // You could navigate to the team page or perform other actions here
  }

  // Get all unique people from all teams
  const peopleYouWorkWith = (() => {
    const uniquePeople = new Map<string, User>()
    
    // Collect all team members
    teams.forEach(team => {
      team.members?.forEach(member => {
        uniquePeople.set(member.id, member)
      })
    })
    
    return Array.from(uniquePeople.values())
  })()

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
             <div id="header" className="flex items-center justify-between p-6 border-b">
         <div className="flex items-center gap-2">
           <Button 
             variant="ghost"
             size="sm" 
             className="p-1 h-auto text-blue-600 hover:text-blue-700"
             onClick={() => router.push('/')}
           >
             <ChevronLeft className="w-4 h-4 mr-1" />
             <span >Back to board</span>
           </Button>
           <span className="text-gray-400 mx-2">/</span>
           <h1 className="text-2xl font-semibold text-gray-900">Teams</h1>
         </div>
        <div className="flex items-center gap-3">
          {/* <Button 
            variant="outline" 
            className="text-gray-700"
            asChild
          >
            <a 
              href="https://vercel.com/dashboard/settings/members" 
              target="_blank" 
              rel="noopener noreferrer"
            >
              Manage users
            </a>
          </Button> */}
          <Button 
            variant="outline" 
            className="text-gray-700"
            onClick={() => dispatch({ type: 'SET_MODAL_OPEN', payload: { modal: 'createTeam', isOpen: true } })}
          >
            Create team
          </Button>
          <Button 
            className="bg-blue-600 hover:bg-blue-700"
            onClick={() => dispatch({ type: 'SET_MODAL_OPEN', payload: { modal: 'addPeople', isOpen: true } })}
          >
            Add people
          </Button>
        </div>
      </div>

      <div className="p-6">
        {/* Search Bar */}
        {/* <div className="relative mb-8" ref={searchRef}>
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 z-10" />
          <Input
            placeholder="Search teams"
            className="pl-10 w-full max-w-full"
            value={searchQuery}
            onChange={handleSearchChange}
            onFocus={handleSearchFocus}
          />
          <SearchDropdown
            teams={teams}
            searchQuery={searchQuery}
            isVisible={showSearchDropdown}
            onTeamSelect={handleTeamSelect}
          />
        </div> */}

        {/* People you work with */}
        <div className="mb-8">
          <h2 className="text-lg font-medium text-gray-900 mb-4">People you work with</h2>
          {peopleYouWorkWith.length > 0 ? (
            <div className="flex items-center gap-4 flex-wrap">
              {peopleYouWorkWith.map((person) => (
                <div key={person.id} className="flex flex-col items-center p-4 border rounded-lg w-32">
                  <Avatar className="w-16 h-16 mb-2">
                    <AvatarFallback className="text-white text-xl font-semibold bg-blue-600">
                      {person.initials}
                    </AvatarFallback>
                  </Avatar>
                  <span className="text-sm font-medium text-gray-900 text-center">
                    {person.name}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-gray-500 text-sm">
              No team members found. Add people to teams to see them here.
            </div>
          )}
        </div>

        {/* Teams Section */}
        <div>
          <h2 className="text-lg font-medium text-gray-900 mb-8">Teams</h2>
          <TeamsList 
            teams={teams} 
            onCreateTeam={() => dispatch({ type: 'SET_MODAL_OPEN', payload: { modal: 'createTeam', isOpen: true } })} 
          />
        </div>
      </div>

      {/* Create Team Modal */}
      {isCreateModalOpen && (
      <CreateTeamModal
        open={isCreateModalOpen}
        onOpenChange={(isOpen) => dispatch({ type: 'SET_MODAL_OPEN', payload: { modal: 'createTeam', isOpen } })}
      />
      )}

      {/* Add People Modal */}
      {isAddPeopleModalOpen && (
      <AddPeopleModal
        open={isAddPeopleModalOpen}
        onOpenChange={(isOpen) => dispatch({ type: 'SET_MODAL_OPEN', payload: { modal: 'addPeople', isOpen } })}
        onAddPeople={handleAddPeople}
      />
      )}
    </div>
  )
}
