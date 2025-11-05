import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Team } from "@/hooks/types"
import { useRouter } from "next/navigation"

interface TeamCardProps {
  team: Team
}

export function TeamCard({ team }: TeamCardProps) {
  const router = useRouter()
  const iconBgColor = (team as any).icon === 'orange' ? 'bg-orange-100' : 'bg-blue-100'
  const iconTextColor = (team as any).icon === 'orange' ? 'text-orange-600' : 'text-blue-600'

  const handleClick = () => {
    router.push(`/teams/${team.id}`)
  }

  return (
    <div 
      className="border rounded-lg p-6 hover:shadow-md transition-shadow cursor-pointer relative"
      onClick={handleClick}
    >
      <div className="flex items-start justify-between mb-4">
        <div className={`w-12 h-12 ${iconBgColor} rounded-lg flex items-center justify-center`}>
          <svg className={`w-6 h-6 ${iconTextColor}`} fill="currentColor" viewBox="0 0 24 24">
            <path d="M16 4c0-1.11.89-2 2-2s2 .89 2 2-.89 2-2 2-2-.89-2-2zM4 18v-4h3v4h2v-7.5c0-.83.67-1.5 1.5-1.5S12 9.67 12 10.5V18h2v-4h3v4h2V10.5c0-2.21-1.79-4-4-4H8.5c-2.21 0-4 1.79-4 4V18H4z"/>
          </svg>
        </div>
        {team.members && team.members.length > 0 && (
          <Avatar className="w-8 h-8 bg-blue-600">
            <AvatarFallback className="text-white text-xs font-semibold bg-blue-600">
              {team.members[0].initials}
            </AvatarFallback>
          </Avatar>
        )}
      </div>
      <h3 className="font-medium text-gray-900 mb-1">{team.name}</h3>
      <p className="text-sm text-gray-600">
        {team.members?.length || 0} {(team.members?.length || 0) === 1 ? 'member' : 'members'}
      </p>
    </div>
  )
}
