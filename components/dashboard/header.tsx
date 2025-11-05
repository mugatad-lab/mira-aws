"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Search,
  Plus,
  Menu,
  ChevronLeft,
  Grid3X3,
  Bell,
  Settings,
  HelpCircle,
  MessageCircle,
  Sparkles,
  User,
  LogOut,
  Shield,
  Mail,
  X,
} from "lucide-react";
import SearchDropdown, { type SearchResult } from "../search/search-dropdown";
import { type Ticket } from "@/hooks/types";
import { useAppState } from "@/hooks/use-app-state";

interface HeaderProps {
  sidebarCollapsed: boolean;
  onSidebarToggle: () => void;
  globalSearchTerm: string;
  onGlobalSearchChange: (term: string) => void;
  searchDropdownOpen: boolean;
  onSearchDropdownToggle: (open: boolean) => void;
  onTicketSelect: (ticket: Ticket) => void;
  onEntitySelect?: (result: SearchResult) => void;
  onCreateClick: () => void;
}

export default function Header({
  sidebarCollapsed,
  onSidebarToggle,
  globalSearchTerm,
  onGlobalSearchChange,
  searchDropdownOpen,
  onSearchDropdownToggle,
  onTicketSelect,
  onEntitySelect,
  onCreateClick,
}: HeaderProps) {
  // Get user data from app state - using first user as current user
  const { state } = useAppState();
  const currentUser = state.jiraState.users[0]; // Get the first user as current user

  return (
    <header className="sticky top-0 z-40 border-b border-border-primary bg-white px-3 sm:px-6 py-3 flex-shrink-0 shadow-sm">
      <div className="flex items-center justify-between h-12">
        {/* Left Section */}
        <div className="flex items-center space-x-2 sm:space-x-3">
          {/* Sidebar Toggle Button */}
          <Button
            variant="ghost"
            size="sm"
            onClick={onSidebarToggle}
            className="h-8 w-8 p-0 rounded-sm text-text-secondary hover:text-text-primary hover:bg-neutral-50"
          >
            {sidebarCollapsed ? (
              <Menu className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </Button>

          {/* Mira Logo and Text */}
          <div className="flex items-center space-x-2">
            <div className="w-6 h-6 rounded-sm flex items-center justify-center">
              <span>
                <img src="/favicon.svg" alt="Mira Logo" className="w-4 h-4" />
              </span>
            </div>
            {/* Hide text on small screens, show on sm and up */}
            <span className="hidden sm:block font-semibold text-text-primary text-base">
              Mira
            </span>
          </div>
        </div>

        {/* Center Section - Search Bar */}
        <div className="flex-1 flex items-center justify-center mx-2 sm:mx-4 lg:mx-8">
          <div className="flex relative w-full max-w-sm sm:max-w-md lg:max-w-3xl gap-1 sm:gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-text-tertiary w-4 h-4" />
              <Input
                placeholder="Search"
                className="pl-10 pr-10 bg-white border-border-primary text-text-primary placeholder-text-tertiary w-full rounded-md h-9 text-sm focus:ring-1 focus:ring-primary-400"
                value={globalSearchTerm}
                onChange={(e) => onGlobalSearchChange(e.target.value)}
                onFocus={() => onSearchDropdownToggle(true)}
              />
              {globalSearchTerm && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onGlobalSearchChange('')}
                  className="absolute right-2 top-1/2 transform -translate-y-1/2 h-6 w-6 p-0 rounded-full text-text-tertiary hover:text-text-primary hover:bg-neutral-100 z-[60]"
                >
                  <X className="w-4 h-4" />
                </Button>
              )}
              <SearchDropdown
                isOpen={searchDropdownOpen}
                onClose={() => onSearchDropdownToggle(false)}
                searchQuery={globalSearchTerm}
                onSearchChange={onGlobalSearchChange}
                onTicketSelect={onTicketSelect}
                onEntitySelect={onEntitySelect}
              />
            </div>

            {/* Create Button */}
            <Button
              onClick={onCreateClick}
              className="bg-primary-400 hover:bg-primary-500 text-white h-9 rounded-md flex-shrink-0 text-sm font-medium px-2 sm:px-3 py-1.5"
            >
              <Plus className="w-4 h-4 sm:mr-1.5" />
              {/* Hide text on small screens, show on sm and up */}
              <span className="hidden sm:inline">Create</span>
            </Button>
          </div>
        </div>

        {/* Right Section */}
        <div className="flex items-center space-x-2">
          {/* See Plans Button */}

            
          {/* <Button
            variant="outline"
            size="sm"
            className="border-purple-200 text-purple-600 hover:bg-purple-50 px-3 py-1.5 h-9 rounded-md text-sm font-medium"
          >
            <Sparkles className="w-4 h-4 mr-1.5" />
            See plans
          </Button> */}

          {/* Rovo Chat Button */}
          {/* <Button
            variant="outline"
            size="sm"
            className="border-gray-200 text-gray-600 hover:bg-gray-50 px-3 py-1.5 h-9 rounded-md text-sm font-medium"
          >
            <MessageCircle className="w-4 h-4 mr-1.5" />
            Rovo Chat
          </Button> */}

          {/* Utility Icons */}
          <div className="flex items-center space-x-1">
            {/* <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0 rounded-sm text-text-secondary hover:text-text-primary hover:bg-neutral-50"
            >
              <Bell className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0 rounded-sm text-text-secondary hover:text-text-primary hover:bg-neutral-50"
            >
              <HelpCircle className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0 rounded-sm text-text-secondary hover:text-text-primary hover:bg-neutral-50"
            >
              <Settings className="w-4 h-4" />
            </Button> */}

            {/* User Avatar with Profile Dropdown */}
            {currentUser && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0 rounded-full hover:bg-neutral-50"
                  >
                    <Avatar className="w-8 h-8 rounded-full bg-red-500 border-2 border-white shadow-sm">
                      <AvatarImage src={currentUser.avatar} />
                      <AvatarFallback className="text-white text-sm font-medium">
                        {currentUser.initials}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  className="w-80"
                  align="end"
                  sideOffset={8}
                >
                  {/* User Profile Section */}
                  <DropdownMenuLabel className="p-4">
                    <div className="flex items-center space-x-3">
                      <Avatar className="w-12 h-12">
                        <AvatarImage src={currentUser.avatar} />
                        <AvatarFallback className="text-white text-lg font-medium">
                          {currentUser.initials}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2">
                          <span className="text-sm font-semibold text-text-primary truncate">
                            {currentUser.name}
                          </span>
                          <div className="flex items-center space-x-1">
                            <Shield className="w-3 h-3 text-text-secondary" />
                            <span className="text-xs text-text-secondary">
                              {currentUser.role}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center space-x-1 mt-1">
                          <Mail className="w-3 h-3 text-text-secondary" />
                          <span className="text-xs text-text-secondary truncate">
                            {currentUser.email}
                          </span>
                        </div>
                      </div>
                    </div>
                  </DropdownMenuLabel>              
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
