"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ThumbsUp, User } from "lucide-react";
import { type Ticket, type User as UserType } from "@/hooks/types";
import { useAppState } from "@/hooks/use-app-state";

interface VoteButtonProps {
  ticket: Ticket;
  currentUser: UserType;
  className?: string;
}

export default function VoteButton({ ticket, currentUser, className = "" }: VoteButtonProps) {
  const { state, dispatch } = useAppState();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  // Get vote count
  const voteCount = ticket.votes?.length || 0;
  
  // Check if current user has voted
  const hasUserVoted = ticket.votes?.some(vote => vote.user.id === currentUser.id) || false;

  // Get voters (excluding current user if they voted)
  const otherVoters = ticket.votes?.filter(vote => vote.user.id !== currentUser.id) || [];

  // Don't render if there are no votes
  if (voteCount === 0) {
    return null;
  }

  const handleVoteToggle = () => {
    if (hasUserVoted) {
      dispatch({
        type: "REMOVE_VOTE_FROM_TICKET",
        payload: {
          ticketId: ticket.id,
          userId: currentUser.id,
        },
      });
    } else {
      dispatch({
        type: "ADD_VOTE_TO_TICKET",
        payload: {
          ticketId: ticket.id,
          user: currentUser,
        },
      });
    }
    setIsDropdownOpen(false);
  };

  const handleVoteClick = () => {
    if (voteCount > 0) {
      setIsDropdownOpen(true);
    } else {
      handleVoteToggle();
    }
  };

  return (
    <div className={`relative ${className}`}>
      <DropdownMenu open={isDropdownOpen} onOpenChange={setIsDropdownOpen}>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleVoteClick}
            className={`h-8 px-2 text-sm font-medium transition-colors ${
              hasUserVoted
                ? "bg-blue-100 text-blue-700 hover:bg-blue-200"
                : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
            }`}
          >
            <ThumbsUp className="w-4 h-4 mr-1" />
            {voteCount}
          </Button>
        </DropdownMenuTrigger>
        
        {voteCount > 0 && (
          <DropdownMenuContent 
            className="w-64 bg-white border border-gray-200 shadow-lg rounded-md"
            align="start"
            sideOffset={4}
          >
            {hasUserVoted && (
              <>
                <DropdownMenuItem
                  onClick={handleVoteToggle}
                  className="flex items-center space-x-2 p-3 cursor-pointer hover:bg-gray-50"
                >
                  <ThumbsUp className="w-4 h-4 text-gray-600" />
                  <span className="text-sm text-gray-900">Remove vote</span>
                </DropdownMenuItem>
                <div className="px-3 py-2 text-xs text-gray-500 border-b border-gray-100">
                  Voted for this work item
                </div>
              </>
            )}
            
            {/* Show current user if they voted */}
            {hasUserVoted && (
              <div className="flex items-center space-x-2 p-3">
                <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                  <span className="text-white text-xs font-medium">
                    {currentUser.initials}
                  </span>
                </div>
                <span className="text-sm text-gray-900">{currentUser.name}</span>
              </div>
            )}
            
            {/* Show other voters */}
            {otherVoters.length > 0 && (
              <>
                {hasUserVoted && <div className="border-t border-gray-100" />}
                {otherVoters.map((vote) => (
                  <div key={vote.id} className="flex items-center space-x-2 p-3">
                    <div className="w-6 h-6 bg-gray-400 rounded-full flex items-center justify-center">
                      <span className="text-white text-xs font-medium">
                        {vote.user.initials}
                      </span>
                    </div>
                    <span className="text-sm text-gray-900">{vote.user.name}</span>
                  </div>
                ))}
              </>
            )}
          </DropdownMenuContent>
        )}
      </DropdownMenu>
    </div>
  );
}
