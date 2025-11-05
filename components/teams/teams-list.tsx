import { Button } from "@/components/ui/button"
import { TeamCard } from "./team-card"
import { Team } from "@/hooks/types"
import { useState } from "react"

interface TeamsListProps {
  teams: Team[]
  onCreateTeam?: () => void
}

export function TeamsList({ teams, onCreateTeam }: TeamsListProps) {
  const [showAll, setShowAll] = useState(false)
  
  if (teams.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        {/* Empty State Illustration */}
        <div className="relative mb-8">
          <div className="w-24 h-24 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center relative">
            {/* Globe grid pattern */}
            <div className="absolute inset-2 border-2 border-white/30 rounded-full"></div>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-px h-full bg-white/30"></div>
            </div>
            <div className="absolute inset-0 flex items-center justify-center rotate-90">
              <div className="w-px h-full bg-white/30"></div>
            </div>
          </div>
          
          {/* Floating icons around the globe */}
          <div className="absolute -top-2 -right-2 w-6 h-6 bg-orange-400 rounded flex items-center justify-center">
            <span className="text-white text-xs">🏃</span>
          </div>
          <div className="absolute -bottom-1 -left-3 w-4 h-4 bg-yellow-400 rounded-full"></div>
          <div className="absolute top-1/2 -left-6 w-3 h-3 bg-blue-300 rounded-full"></div>
          <div className="absolute -top-1 left-1/2 w-2 h-2 bg-purple-400 rounded-full"></div>
          <div className="absolute bottom-0 -right-4 w-3 h-3 bg-green-400 rounded-full"></div>
          <div className="absolute top-1/3 -right-5 w-2 h-2 bg-pink-400 rounded-full"></div>
        </div>

        {/* Text */}
        <h3 className="text-xl font-medium text-gray-900 mb-2 text-center max-w-md">
          Share pages or mention teams rather than individual members
        </h3>
        
        <p className="text-gray-600 mb-6 text-center">
          Create a team now or learn{" "}
          <a href="#" className="text-blue-600 hover:underline">
            how you can collaborate with teams
          </a>
        </p>

        <Button 
          className="bg-blue-600 hover:bg-blue-700"
          onClick={onCreateTeam}
        >
          Create team
        </Button>
      </div>
    )
  }

  const displayedTeams = showAll ? teams : teams.slice(0, 3)
  const shouldShowButton = teams.length > 3

  return (
    <>
      {/* Teams Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {displayedTeams.map((team) => (
          <TeamCard key={team.id} team={team} />
        ))}
      </div>

      {/* Show all/Show less button */}
      {shouldShowButton && (
        <div className="flex justify-center">
          <Button 
            variant="outline" 
            className="text-gray-700"
            onClick={() => setShowAll(!showAll)}
          >
            {showAll ? 'Show less' : 'Show all your teams'}
          </Button>
        </div>
      )}
    </>
  )
}
