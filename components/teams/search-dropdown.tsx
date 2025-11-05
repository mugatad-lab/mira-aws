import { Team } from "@/hooks/types"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"

interface SearchDropdownProps {
  teams: Team[]
  searchQuery: string
  isVisible: boolean
  onTeamSelect: (team: Team) => void
}

export function SearchDropdown({ teams, searchQuery, isVisible, onTeamSelect }: SearchDropdownProps) {
  if (!isVisible || !searchQuery.trim()) {
    return null
  }

  const filteredTeams = teams.filter(team =>
    team.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  if (filteredTeams.length === 0) {
    return (
      <div className="absolute top-full left-0 right-0 mt-1 bg-white border rounded-md shadow-lg z-50 p-4">
        <p className="text-sm text-gray-500 text-center">No teams found matching &quot;{searchQuery}&quot;</p>
      </div>
    )
  }

  return (
    <div className="absolute top-full left-0 right-0 mt-1 bg-white border rounded-md shadow-lg z-50 max-h-64 overflow-y-auto">
      {filteredTeams.map((team) => (
        <div
          key={team.id}
          className="flex items-center gap-3 p-3 hover:bg-gray-50 cursor-pointer border-b last:border-b-0"
          onClick={() => onTeamSelect(team)}
        >
          <div className={`w-10 h-10 ${(team as any).icon === 'orange' ? 'bg-orange-100' : 'bg-blue-100'} rounded-lg flex items-center justify-center`}>
            <svg className={`w-5 h-5 ${(team as any).icon === 'orange' ? 'text-orange-600' : 'text-blue-600'}`} fill="currentColor" viewBox="0 0 24 24">
              <path d="M16 4c0-1.11.89-2 2-2s2 .89 2 2-.89 2-2 2-2-.89-2-2zM4 18v-4h3v4h2v-7.5c0-.83.67-1.5 1.5-1.5S12 9.67 12 10.5V18h2v-4h3v4h2V10.5c0-2.21-1.79-4-4-4H8.5c-2.21 0-4 1.79-4 4V18H4z"/>
            </svg>
          </div>
          <div className="flex-1">
            <h3 className="font-medium text-gray-900">{team.name}</h3>
            <p className="text-sm text-gray-600">
              {team.members?.length || 0} {(team.members?.length || 0) === 1 ? 'member' : 'members'}
            </p>
          </div>
          {team.members && team.members.length > 0 && (
            <Avatar className="w-8 h-8 bg-blue-600">
              <AvatarFallback className="text-white text-xs font-semibold bg-blue-600">
                {team.members[0].initials}
              </AvatarFallback>
            </Avatar>
          )}
        </div>
      ))}
    </div>
  )
}
