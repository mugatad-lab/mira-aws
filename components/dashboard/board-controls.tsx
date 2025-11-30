'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import {
  Search,
  Filter,
  ChevronDown,
  MoreHorizontal,
  RefreshCw,
  LayoutGrid,
  SortAsc,
  X,
  BarChart2
} from 'lucide-react';
import FilterModal, { FilterState } from './filter-modal';
import ViewSearchInput from './view-search-input';

interface BoardControlsProps {
  boardSearchTerm: string;
  onBoardSearchChange: (term: string) => void;
  onFiltersChange?: (filters: FilterState) => void;
  activeFilters?: FilterState;
  searchPlaceholder?: string;
  // Optional epic filter controls (used on backlog)
  epicOptions?: string[]; // e.g., ['No epic', 'EATING FOOD']
  selectedEpics?: string[];
  onEpicsChange?: (selected: string[]) => void;
  epicPanelVisible?: boolean;
  onEpicPanelToggle?: (visible: boolean) => void;
}

export default function BoardControls({
  boardSearchTerm,
  onBoardSearchChange,
  onFiltersChange,
  activeFilters = { priorities: [], assignees: [], statuses: [], types: [], labels: [], sprints: [], parent: [] },
  searchPlaceholder = "Search ",
  epicOptions,
  selectedEpics = [],
  onEpicsChange,
  epicPanelVisible,
  onEpicPanelToggle,
}: BoardControlsProps) {
  const pathname = usePathname();
  const showInsights = Boolean(pathname && pathname.includes('/backlog'));
  // Simplified search handling - direct update for immediate filtering
  const handleSearchChange = useCallback((term: string) => {
    onBoardSearchChange(term);
  }, [onBoardSearchChange]);

  const getActiveFilterCount = () => {
    return activeFilters.priorities.length + activeFilters.assignees.length +
      activeFilters.statuses.length + activeFilters.types.length +
      activeFilters.labels.length + activeFilters.sprints.length +
      activeFilters.parent.length;
  };

  const hasActiveSearchOrFilters = () => {
    const hasEpicFilters = (selectedEpics || []).length > 0;
    return boardSearchTerm.trim() !== '' || getActiveFilterCount() > 0 || hasEpicFilters;
  };

  const handleClearAll = () => {
    // Clear search
    onBoardSearchChange('');
    
    // Clear all filters
    if (onFiltersChange) {
      onFiltersChange({
        priorities: [],
        assignees: [],
        statuses: [],
        types: [],
        labels: [],
        sprints: [],
        parent: []
      });
    }

    // Clear epic selections if provided
    if (onEpicsChange) {
      onEpicsChange([]);
    }
  };

  return (
    <>
    <div className="border-b border-border-primary bg-white px-6 py-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3 justify-between w-full">
          <div className="flex items-center gap-2">
            {/* View Search */}
            <ViewSearchInput
              searchQuery={boardSearchTerm}
              onSearchChange={handleSearchChange}
              placeholder={searchPlaceholder}
            />

            {/* User Avatar */}
            {/* <Avatar className="w-6 h-6 rounded-full bg-red-500">
              <AvatarImage src="https://upload.wikimedia.org/wikipedia/commons/7/7c/Profile_avatar_placeholder_large.png?20150327203541" />
              <AvatarFallback className="text-white text-xs font-medium">EF</AvatarFallback>
            </Avatar> */}

            {/* Filter Button */}
            <FilterModal
              onFiltersChange={onFiltersChange || (() => { })}
              activeFilters={activeFilters}
            >
              <Button
                variant="ghost"
                size="sm"
                className="text-text-secondary px-2 py-1 h-7 rounded-sm hover:bg-neutral-50 hover:text-primary-400 text-sm"
              >
                <Filter className="w-4 h-4 mr-1.5" />
                Filter
                {getActiveFilterCount() > 0 && (
                  <span className="ml-1.5 bg-blue-100 text-blue-700 text-xs px-1.5 py-0.5 rounded-full">
                    {getActiveFilterCount()}
                  </span>
                )}
              </Button>
            </FilterModal>

            {/* Epic dropdown (optional) */}
            {Array.isArray(epicOptions) && epicOptions.length > 0 && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-text-secondary px-2 py-1 h-7 rounded-sm hover:bg-neutral-50 hover:text-primary-400 text-sm"
                  >
                    Epic
                    <ChevronDown className="w-4 h-4 ml-1.5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="bg-white border-border-primary p-0">
                  <div className="py-1">
                    {epicOptions.map((name) => {
                      const isNoEpic = name.toUpperCase() === 'NO EPIC' || name === 'NO_EPIC';
                      const key = isNoEpic ? 'NO_EPIC' : name;
                      const checked = (selectedEpics || []).includes(key);
                      return (
                        <div
                          key={key}
                          className="flex items-center gap-2 px-3 py-2 text-sm cursor-pointer hover:bg-neutral-50"
                          onClick={() => {
                            if (!onEpicsChange) return;
                            const next = new Set(selectedEpics || []);
                            if (checked) next.delete(key); else next.add(key);
                            onEpicsChange(Array.from(next));
                          }}
                        >
                          <Checkbox checked={checked} onCheckedChange={() => {}} />
                          <span>{isNoEpic ? 'No epic' : name}</span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="border-t">
                    <div className="flex items-center justify-between px-3 py-2 text-sm">
                      <div className="flex items-center gap-2">
                        <span className="inline-block w-3 h-3 rounded-full bg-green-500" />
                        <span>Show epic panel</span>
                      </div>
                      <Switch checked={!!epicPanelVisible} onCheckedChange={(v)=> onEpicPanelToggle && onEpicPanelToggle(Boolean(v))} />
                    </div>
                    <div className="px-3 pb-2 text-xs text-gray-500">Press E to open and close</div>
                  </div>
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            {/* Clear All Button - only show when search or filters are active */}
            {hasActiveSearchOrFilters() && (
              <>
                <div className="text-xs text-text-tertiary px-2">
                  {boardSearchTerm.trim() && (getActiveFilterCount() > 0 || (selectedEpics || []).length > 0)
                    ? `Filtering by "${boardSearchTerm}" + ${getActiveFilterCount() + (selectedEpics?.length || 0)} filter${(getActiveFilterCount() + (selectedEpics?.length || 0)) > 1 ? 's' : ''}`
                    : boardSearchTerm.trim() 
                      ? `Searching for "${boardSearchTerm}"`
                      : `${getActiveFilterCount() + (selectedEpics?.length || 0)} filter${(getActiveFilterCount() + (selectedEpics?.length || 0)) > 1 ? 's' : ''} applied`
                  }
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-text-secondary px-2 py-1 h-7 rounded-sm hover:bg-neutral-50 hover:text-primary-400 text-sm border-border-primary"
                  onClick={handleClearAll}
                  title="Clear all search and filters"
                >
                  <X className="w-4 h-4 mr-1" />
                  Clear all
                </Button>
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            
            {/* Insights Trigger */}
            {/* {showInsights && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 w-7 p-0 rounded-sm hover:bg-neutral-50 hover:text-primary-400"
                title="Backlog insights"
                onClick={() => {
                  try {
                    window.dispatchEvent(new CustomEvent('open-backlog-insights'));
                  } catch {}
                }}
              >
                <BarChart2 className="w-4 h-4" />
              </Button>
            )} */}
          </div>
        </div>
      </div>
    </div>
    </>
  );
} 