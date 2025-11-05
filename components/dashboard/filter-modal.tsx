'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Search, Info, Megaphone, Filter as FilterIcon, ChevronUp, Minus, ChevronsUp, ChevronsDown } from 'lucide-react';
import { TicketPriority, StatusCategory } from '@/hooks/types';
import { useAppState } from '@/hooks/use-app-state';

interface FilterModalProps {
  children: React.ReactNode;
  onFiltersChange: (filters: FilterState) => void;
  activeFilters: FilterState;
}

export interface FilterState {
  priorities: TicketPriority[];
  assignees: string[];
  statuses: string[];
  types: string[];
  labels: string[];
  sprints: string[];
  parent: string[];
}

const FilterModal: React.FC<FilterModalProps> = ({
  children,
  onFiltersChange,
  activeFilters
}) => {
  const { state } = useAppState();
  const [selectedCategory, setSelectedCategory] = useState<string>('status');
  const [localFilters, setLocalFilters] = useState<FilterState>(activeFilters);
  const [prioritySearch, setPrioritySearch] = useState('');
  const [statusSearch, setStatusSearch] = useState('');

  // Get board columns for dynamic status options
  const currentBoard = state.jiraState.boards[0]; // or get the current project's board
  const boardColumns = currentBoard?.boardColumns || [];

  // Update local filters when activeFilters prop changes
  useEffect(() => {
    setLocalFilters(activeFilters);
  }, [activeFilters]);

  const filterCategories = [
    { id: 'status', label: 'Status', icon: null },
    { id: 'priority', label: 'Priority', icon: null },
  ];

  const priorityOptions = [
    { value: TicketPriority.Highest, label: 'Highest', icon: <ChevronsUp className="w-4 h-4 text-red-500" /> },
    { value: TicketPriority.High, label: 'High', icon: <ChevronUp className="w-4 h-4 text-red-500" /> },
    { value: TicketPriority.Medium, label: 'Medium', icon: <div className="flex flex-col space-y-0.5"><div className="w-4 h-0.5 bg-orange-500"></div><div className="w-4 h-0.5 bg-orange-500"></div></div> },
    { value: TicketPriority.Low, label: 'Low', icon: <ChevronUp className="w-4 h-4 text-blue-500 rotate-180" /> },
    { value: TicketPriority.Lowest, label: 'Lowest', icon: <ChevronsDown className="w-4 h-4 text-blue-500" /> },
  ];

  // Helper function to get status icon color
  const getStatusIconColor = (status: string): string => {
    switch (status) {
      case "in-progress":
        return "bg-blue-500"
      case "done":
        return "bg-green-500"
      case "testing":
        return "bg-yellow-500"
      case "bugs":
        return "bg-red-500"
      case "todo":
        return "bg-gray-400"
      default:
        return "bg-gray-400"
    }
  }

  // Create status options from board columns with fallback
  const statusOptions = boardColumns.length > 0 
    ? boardColumns.map(column => ({
        value: column.type,
        label: column.name.toUpperCase(),
        icon: <div className={`w-3 h-3 rounded-full ${getStatusIconColor(column.type)}`}></div>
      }))
    : [
        { value: StatusCategory.Todo, label: 'TO DO', icon: <div className="w-3 h-3 rounded-full bg-gray-400"></div> },
        { value: StatusCategory.InProgress, label: 'IN PROGRESS', icon: <div className="w-3 h-3 rounded-full bg-blue-500"></div> },
        { value: StatusCategory.Testing, label: 'TESTING', icon: <div className="w-3 h-3 rounded-full bg-yellow-500"></div> },
        { value: StatusCategory.Done, label: 'DONE', icon: <div className="w-3 h-3 rounded-full bg-green-500"></div> },
        { value: StatusCategory.Bugs, label: 'BUGS', icon: <div className="w-3 h-3 rounded-full bg-red-500"></div> },
      ];

  const getActiveFilterCount = () => {
    return localFilters.priorities.length + localFilters.assignees.length + 
           localFilters.statuses.length + localFilters.types.length + 
           localFilters.labels.length + localFilters.sprints.length + 
           localFilters.parent.length;
  };

  const handlePriorityToggle = (priority: TicketPriority) => {
    const newFilters = {
      ...localFilters,
      priorities: localFilters.priorities.includes(priority)
        ? localFilters.priorities.filter(p => p !== priority)
        : [...localFilters.priorities, priority]
    };
    setLocalFilters(newFilters);
    onFiltersChange(newFilters);
  };

  const handleStatusToggle = (status: string) => {
    const newFilters = {
      ...localFilters,
      statuses: localFilters.statuses.includes(status)
        ? localFilters.statuses.filter(s => s !== status)
        : [...localFilters.statuses, status]
    };
    setLocalFilters(newFilters);
    onFiltersChange(newFilters);
  };

  const handleClearAll = () => {
    const clearedFilters = {
      priorities: [],
      assignees: [],
      statuses: [],
      types: [],
      labels: [],
      sprints: [],
      parent: []
    };
    setLocalFilters(clearedFilters);
    onFiltersChange(clearedFilters);
  };

  const filteredPriorities = priorityOptions.filter(option =>
    option.label.toLowerCase().includes(prioritySearch.toLowerCase())
  );

  const filteredStatuses = statusOptions.filter(option =>
    option.label.toLowerCase().includes(statusSearch.toLowerCase())
  );

  return (
    <Popover>
      <PopoverTrigger asChild>
        {children}
      </PopoverTrigger>
      <PopoverContent className="w-[700px] h-[400px] p-0 bg-white border border-gray-200 shadow-lg" align="start" sideOffset={5}>
        <div className="flex h-full">
          {/* Left Panel */}
          <div className="w-72 border-r border-gray-200 flex flex-col bg-gray-50">
            <div className="p-4 border-b border-gray-200 bg-white">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <FilterIcon className="w-4 h-4 text-blue-600" />
                  <span className="font-medium text-gray-900">Filter</span>
                  {getActiveFilterCount() > 0 && (
                    <Badge variant="secondary" className="bg-blue-100 text-blue-700 text-xs px-2 py-0.5">
                      {getActiveFilterCount()}
                    </Badge>
                  )}
                </div>
                <Button variant="ghost" size="sm" onClick={handleClearAll} className="text-sm text-gray-600 hover:text-gray-900 h-6 px-2">
                  Clear filters
                </Button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto">
              {filterCategories.map((category) => {
                const isSelected = selectedCategory === category.id;
                const hasActiveFilters = localFilters[category.id as keyof FilterState]?.length > 0;
                
                return (
                  <div
                    key={category.id}
                    className={`flex items-center justify-between p-3 cursor-pointer transition-colors ${
                      isSelected 
                        ? 'bg-white border-r-2 border-blue-600 shadow-sm' 
                        : 'hover:bg-gray-100'
                    }`}
                    onClick={() => setSelectedCategory(category.id)}
                  >
                    <div className="flex items-center space-x-2">
                      {category.icon && <span className="text-gray-400">{category.icon}</span>}
                      <span className="text-sm font-medium text-gray-900">{category.label}</span>
                    </div>
                    {hasActiveFilters && (
                      <Badge variant="secondary" className="bg-blue-100 text-blue-700 text-xs px-2 py-0.5">
                        {localFilters[category.id as keyof FilterState]?.length}
                      </Badge>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="p-4 border-t border-gray-200 bg-white">
              <Button variant="ghost" size="sm" onClick={handleClearAll} className="text-sm text-gray-600 hover:text-gray-900 w-full justify-start h-8">
                Clear all
              </Button>
            </div>
          </div>

          {/* Right Panel */}
          <div className="flex-1 flex flex-col bg-white">
            <div className="p-4 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="font-medium text-gray-900 capitalize">
                  {selectedCategory === 'work-type' ? 'Work type' : selectedCategory}
                </h3>
              </div>
            </div>

            <div className="flex-1 p-4 overflow-y-auto">
              {selectedCategory === 'status' ? (
                <div className="flex flex-col h-full">
                  <div className="mb-4">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                      <Input
                        placeholder="Search status"
                        value={statusSearch}
                        onChange={(e) => setStatusSearch(e.target.value)}
                        className="pl-10 bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400 w-full rounded-md h-9 text-sm focus:bg-white focus:border-blue-500"
                      />
                    </div>
                  </div>
                  
                  <div className="flex-1 space-y-1">
                    {filteredStatuses.map((option) => (
                      <div
                        key={option.value}
                        className={`flex items-center space-x-3 p-2 rounded-md cursor-pointer transition-colors ${
                          localFilters.statuses.includes(option.value) 
                            ? 'bg-blue-50 border border-blue-200' 
                            : 'hover:bg-gray-50'
                        }`}
                        onClick={() => handleStatusToggle(option.value)}
                      >
                        <Checkbox
                          checked={localFilters.statuses.includes(option.value)}
                          onChange={() => handleStatusToggle(option.value)}
                          className="data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600 data-[state=checked]:text-white"
                        />
                        <div className="flex items-center space-x-2">
                          {option.icon}
                          <span className="text-sm font-medium text-gray-900">{option.label}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  <div className="text-right text-xs text-gray-500 mt-3 px-2">
                    {filteredStatuses.length} of {statusOptions.length}
                  </div>
                </div>
              ) : selectedCategory === 'priority' ? (
                <div className="flex flex-col h-full">
                  <div className="mb-4">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                      <Input
                        placeholder="Search priority"
                        value={prioritySearch}
                        onChange={(e) => setPrioritySearch(e.target.value)}
                        className="pl-10 bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400 w-full rounded-md h-9 text-sm focus:bg-white focus:border-blue-500"
                      />
                    </div>
                  </div>
                  
                  <div className="flex-1 space-y-1">
                    {filteredPriorities.map((option) => (
                      <div
                        key={option.value}
                        className={`flex items-center space-x-3 p-2 rounded-md cursor-pointer transition-colors ${
                          localFilters.priorities.includes(option.value) 
                            ? 'bg-blue-50 border border-blue-200' 
                            : 'hover:bg-gray-50'
                        }`}
                        onClick={() => handlePriorityToggle(option.value)}
                      >
                        <Checkbox
                          checked={localFilters.priorities.includes(option.value)}
                          onChange={() => handlePriorityToggle(option.value)}
                          className="data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600 data-[state=checked]:text-white"
                        />
                        <div className="flex items-center space-x-2">
                          {option.icon}
                          <span className="text-sm font-medium text-gray-900">{option.label}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  <div className="text-right text-xs text-gray-500 mt-3 px-2">
                    {filteredPriorities.length} of {priorityOptions.length}
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center h-full text-gray-500">
                  Select a field to start creating a filter.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Section */}
        <div className="border-t border-gray-200 p-3 flex items-center justify-between bg-white">
          <div className="flex items-center space-x-4">
            <Button variant="ghost" size="sm" className="text-xs text-gray-600 hover:text-gray-900 h-6 px-2">
              <Megaphone className="w-3 h-3 mr-1.5" />
              Give feedback
            </Button>
            <span className="text-xs text-gray-500">
              Press Shift + F to open and close
            </span>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
};

export default FilterModal;
