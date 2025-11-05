'use client';

import { useState, useMemo, use, useEffect } from 'react';
import { useAppState } from '@/hooks/use-app-state';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger 
} from '@/components/ui/dialog';
import { 
  ChevronLeft, 
  ChevronRight, 
  Plus, 
  Search,
  Filter,
  X,
  CalendarIcon,
  Clock,
  Bug,
  CheckSquare,
  ChevronDown,
  Check
} from 'lucide-react';
import { format, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  eachDayOfInterval, 
  isSameMonth, 
  isSameDay, 
  addMonths, 
  subMonths,
  parseISO
} from 'date-fns';
import { Ticket, TicketType, TicketPriority, StatusCategory, Sprint } from '@/hooks/types';
import { Badge } from '@/components/ui/badge';
import TicketModalRTK from '@/components/ticket/ticket-modal-rtk';

interface CalendarPageProps {
  params: { id: string };
}

export default function CalendarPage({ params }: CalendarPageProps) {
  const resolvedParams = use(params as any) as { id: string };
  const projectId = resolvedParams.id;
  const { state, dispatch } = useAppState();
  
  // Calendar state - default to current date
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [modalPosition, setModalPosition] = useState<{ x: number; y: number } | null>(null);
  const showCreateModal = state.uiState.modals.createTicket;
  const selectedTicket = state.uiState.selectedTicket;
  const editTicketModalOpen = state.uiState.modals.editTicket;
  
  // Local filter state (no persistence)
  const [selectedAssignee, setSelectedAssignee] = useState('all');
  const [selectedType, setSelectedType] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [moreFiltersSearchTerm, setMoreFiltersSearchTerm] = useState('');
  const [selectedMoreFilters, setSelectedMoreFilters] = useState<Set<string>>(new Set());
  
  // Active filter states
  const [activeFilters, setActiveFilters] = useState<Map<string, any>>(new Map());
  const [showFilterDropdowns, setShowFilterDropdowns] = useState<Map<string, boolean>>(new Map());
  const [filterSearchTerms, setFilterSearchTerms] = useState<Map<string, string>>(new Map());
  
  // Calendar settings state
  const [openWorkItemsInSidebar, setOpenWorkItemsInSidebar] = useState(false);

  // Get board columns for dynamic status options
  const currentBoard = state.jiraState.boards[0]; // or get the current project's board
  const boardColumns = currentBoard?.boardColumns || [];
  const [showWorkItemKey, setShowWorkItemKey] = useState(true);
  const [showSprints, setShowSprints] = useState(true);
  const [colorBy, setColorBy] = useState('status');
  const [showWeekends, setShowWeekends] = useState(false);
  const [weekStartsOn, setWeekStartsOn] = useState('sunday');


  
  // Get data
  const project = state.jiraState.projects.find(p => p.id === projectId);
  const projectTickets = state.jiraState.tickets.filter(t => t.projectId === projectId); // Show only current project tickets
  const projectSprints = state.jiraState.sprints.filter(s => {
    const board = state.jiraState.boards.find(b => b.id === s.boardId);
    return board?.projectId === projectId;
  }); // Show only current project sprints



  // Set current project and board when component mounts
  useEffect(() => {
    if (project && state.uiState.currentProject?.id !== project.id) {
      dispatch({ type: 'SET_CURRENT_PROJECT', payload: project });
      
      // Also set the current board for this project
      const projectBoard = state.jiraState.boards.find(b => b.projectId === project.id);
      if (projectBoard && state.uiState.currentBoard?.id !== projectBoard.id) {
        dispatch({ type: 'SET_CURRENT_BOARD', payload: projectBoard });
      }
    }
  }, [project, state.uiState.currentProject?.id, state.uiState.currentBoard?.id, state.jiraState.boards, dispatch]);

  // Sync local filter state with global UIstate
  useEffect(() => {
    setSearchTerm(state.uiState.calendarFilters.searchTerm);
    setSelectedAssignee(state.uiState.calendarFilters.selectedAssignee);
    setSelectedType(state.uiState.calendarFilters.selectedType);
    setSelectedStatus(state.uiState.calendarFilters.selectedStatus);
  }, [state.uiState.calendarFilters]);
  
  // Close filter dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      if (showFilters && !target.closest('.filter-dropdown')) {
        // Don't close if clicking on Select components
        if (!target.closest('[role="listbox"]') && !target.closest('[data-radix-popper-content-wrapper]')) {
          setShowFilters(false);
        }
      }
      if (showMoreFilters && !target.closest('.more-filters-dropdown')) {
        // Don't close if clicking on Select components
        if (!target.closest('[role="listbox"]') && !target.closest('[data-radix-popper-content-wrapper]')) {
          setShowMoreFilters(false);
        }
      }
      
      // Close active filter dropdowns when clicking outside
      const newShowDropdowns = new Map(showFilterDropdowns);
      let hasChanges = false;
      newShowDropdowns.forEach((isOpen, filterName) => {
        if (isOpen && !target.closest(`[data-filter="${filterName}"]`)) {
          newShowDropdowns.set(filterName, false);
          hasChanges = true;
        }
      });
      if (hasChanges) {
        setShowFilterDropdowns(newShowDropdowns);
      }
      
      // Close date modal when clicking outside
      if (selectedDate && modalPosition && !target.closest('.date-modal')) {
        setSelectedDate(null);
        setModalPosition(null);
      }
    };
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showFilters, showMoreFilters, showFilterDropdowns, selectedDate, modalPosition]);
  
  // Generate calendar days based on week start setting
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const calendarStart = weekStartsOn === 'monday' 
    ? startOfWeek(monthStart, { weekStartsOn: 1 })
    : startOfWeek(monthStart, { weekStartsOn: 0 });
  const calendarEnd = weekStartsOn === 'monday'
    ? endOfWeek(monthEnd, { weekStartsOn: 1 })
    : endOfWeek(monthEnd, { weekStartsOn: 0 });
  const calendarDays = eachDayOfInterval({ start: calendarStart, end: calendarEnd });
  

  
  // Filter tickets
  const filteredTickets = useMemo(() => {
    return projectTickets.filter(ticket => {
      // Basic filters
      if (searchTerm && !ticket.title.toLowerCase().includes(searchTerm.toLowerCase())) {
        return false;
      }
      if (selectedAssignee !== 'all' && ticket.assignee?.id !== selectedAssignee) {
        return false;
      }
      if (selectedType !== 'all' && ticket.type !== selectedType as TicketType) {
        return false;
      }
      if (selectedStatus !== 'all' && ticket.status !== selectedStatus as StatusCategory) {
        return false;
      }

      // More filters logic (placeholder for now - can be expanded based on actual data structure)
      if (selectedMoreFilters.size > 0) {
        // For now, we'll just check if any of the selected filters match ticket properties
        // This can be expanded based on your actual ticket data structure
        const hasMatchingMoreFilter = Array.from(selectedMoreFilters).some(filterName => {
          switch (filterName) {
            case 'Priority':
              return ticket.priority !== undefined;
            case 'Due date':
              return ticket.dueDate !== undefined;
            case 'Created':
              return ticket.createdAt !== undefined;
                         case 'Creator':
               return ticket.assignee !== undefined; // Using assignee as creator for now
             case 'Description':
               return ticket.description !== undefined;
             case 'Labels':
               return ticket.labels && ticket.labels.length > 0;
             case 'Flagged':
               return false; // Flagged property doesn't exist in current Ticket type
            case 'Attachment':
              return ticket.attachments && ticket.attachments.length > 0;
            case 'Comment':
              return ticket.comments && ticket.comments.length > 0;
            default:
              return true; // For filters we don't have data for yet
          }
        });
        
        if (!hasMatchingMoreFilter) {
          return false;
        }
      }

      return true;
    });
  }, [projectTickets, searchTerm, selectedAssignee, selectedType, selectedStatus, selectedMoreFilters]);
  
  // Get tickets for a specific date
  const getTicketsForDate = (date: Date) => {
    return filteredTickets.filter(ticket => {
      if (ticket.dueDate) {
        try {
          const dueDate = typeof ticket.dueDate === 'string' ? parseISO(ticket.dueDate) : ticket.dueDate;
          return isSameDay(dueDate, date);
        } catch (e) {
          return false;
        }
      }
      if (ticket.startDate) {
        try {
          const startDate = typeof ticket.startDate === 'string' ? parseISO(ticket.startDate) : ticket.startDate;
          return isSameDay(startDate, date);
        } catch (e) {
          return false;
        }
      }
      return false;
    });
  };

  // Get sprints for a specific date
  const getSprintsForDate = (date: Date) => {
    if (!showSprints) return [];
    
    const filteredSprints = projectSprints.filter(sprint => {
      try {
        const startDate = typeof sprint.startDate === 'string' ? parseISO(sprint.startDate) : sprint.startDate;
        const endDate = typeof sprint.endDate === 'string' ? parseISO(sprint.endDate) : sprint.endDate;
        
        // Check if the date falls within the sprint's date range
        const isInRange = date >= startDate && date <= endDate;
        

        
        return isInRange;
      } catch (e) {
        console.error('Error parsing sprint dates:', e);
        return false;
      }
    });
    
    return filteredSprints;
  };

  // Get sprints that start on a specific date (for timeline display)
  const getSprintsStartingOnDate = (date: Date) => {
    if (!showSprints) return [];
    
    return projectSprints.filter(sprint => {
      try {
        const startDate = typeof sprint.startDate === 'string' ? parseISO(sprint.startDate) : sprint.startDate;
        return isSameDay(startDate, date);
      } catch (e) {
        return false;
      }
    });
  };
  
  // Auto-close the popup if the selected date has no content after filters/state change
  useEffect(() => {
    if (!selectedDate) return;
    const hasTickets = getTicketsForDate(selectedDate).length > 0;
    const hasSprints = getSprintsForDate(selectedDate).length > 0;
    if (!hasTickets && !hasSprints) {
      setSelectedDate(null);
      setModalPosition(null);
    }
  }, [selectedDate, filteredTickets, projectSprints, showSprints]);
  
  // Navigation functions
  const goToPreviousMonth = () => setCurrentDate(subMonths(currentDate, 1));
  const goToNextMonth = () => setCurrentDate(addMonths(currentDate, 1));
  const goToToday = () => setCurrentDate(new Date());
  
  // Handle date click
  const handleDateClick = (date: Date, event: React.MouseEvent) => {
    // Only open the popup if there is content for the clicked date
    const hasTickets = getTicketsForDate(date).length > 0;
    const hasSprints = getSprintsForDate(date).length > 0;
    if (!hasTickets && !hasSprints) {
      setSelectedDate(null);
      setModalPosition(null);
      return;
    }
    setSelectedDate(date);
    // Store the clicked element position for modal positioning
    const rect = event.currentTarget.getBoundingClientRect();
    setModalPosition({ x: rect.left, y: rect.bottom + 5 });
  };
  
  // Handle create work item
  const handleCreateWorkItem = (date: Date) => {
    // Set the initial due date in global state
    dispatch({ type: 'SET_CREATE_TICKET_INITIAL_DUE_DATE', payload: date });
    // Open the create ticket modal
    dispatch({ type: 'SET_MODAL_OPEN', payload: { modal: 'createTicket', isOpen: true } });
  };
  
  // Handle ticket edit
  const handleTicketEdit = (ticket: Ticket) => {
    dispatch({ type: 'SET_SELECTED_TICKET', payload: ticket });
    dispatch({ type: 'SET_MODAL_OPEN', payload: { modal: 'editTicket', isOpen: true } });
  };
  
  // Handle ticket status change
  const handleTicketStatusChange = (ticketId: string, newStatus: string) => {
    dispatch({
      type: 'CHANGE_TICKET_STATUS',
      payload: {
        ticketId: ticketId,
        status: newStatus as StatusCategory
      }
    });
  };
  
  // Handle filter changes (update both local state and global UIstate)
  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    dispatch({ type: 'SET_CALENDAR_SEARCH', payload: value });
  };
  
  const handleAssigneeChange = (value: string) => {
    setSelectedAssignee(value);
    dispatch({ type: 'SET_CALENDAR_ASSIGNEE', payload: value });
  };
  
  const handleTypeChange = (value: string) => {
    setSelectedType(value);
    dispatch({ type: 'SET_CALENDAR_TYPE', payload: value });
  };
  
  const handleStatusChange = (value: string) => {
    setSelectedStatus(value);
    dispatch({ type: 'SET_CALENDAR_STATUS', payload: value });
  };

  // Clear all calendar filters
  const clearCalendarFilters = () => {
    setSearchTerm('');
    setSelectedAssignee('all');
    setSelectedType('all');
    setSelectedStatus('all');
    dispatch({ type: 'CLEAR_CALENDAR_FILTERS' });
  };

  // Handle more filters
  const handleMoreFilterToggle = (filterName: string) => {
    const newSelected = new Set(selectedMoreFilters);
    if (newSelected.has(filterName)) {
      newSelected.delete(filterName);
      // Remove from active filters
      const newActiveFilters = new Map(activeFilters);
      newActiveFilters.delete(filterName);
      setActiveFilters(newActiveFilters);
    } else {
      newSelected.add(filterName);
      // Add to active filters with default value
      const newActiveFilters = new Map(activeFilters);
      newActiveFilters.set(filterName, null);
      setActiveFilters(newActiveFilters);
    }
    setSelectedMoreFilters(newSelected);
  };

  const clearMoreFilters = () => {
    setSelectedMoreFilters(new Set());
    setActiveFilters(new Map());
  };

  const removeFilter = (filterName: string) => {
    const newSelected = new Set(selectedMoreFilters);
    newSelected.delete(filterName);
    setSelectedMoreFilters(newSelected);
    
    // Remove from active filters
    const newActiveFilters = new Map(activeFilters);
    newActiveFilters.delete(filterName);
    setActiveFilters(newActiveFilters);
    
    // Close dropdown
    const newShowDropdowns = new Map(showFilterDropdowns);
    newShowDropdowns.delete(filterName);
    setShowFilterDropdowns(newShowDropdowns);
  };

  const toggleFilterDropdown = (filterName: string) => {
    const newShowDropdowns = new Map(showFilterDropdowns);
    newShowDropdowns.set(filterName, !newShowDropdowns.get(filterName));
    setShowFilterDropdowns(newShowDropdowns);
  };

  const updateFilterValue = (filterName: string, value: any) => {
    const newActiveFilters = new Map(activeFilters);
    newActiveFilters.set(filterName, value);
    setActiveFilters(newActiveFilters);
  };

  const updateFilterSearchTerm = (filterName: string, searchTerm: string) => {
    const newSearchTerms = new Map(filterSearchTerms);
    newSearchTerms.set(filterName, searchTerm);
    setFilterSearchTerms(newSearchTerms);
  };

  // Filter options for more filters dropdown
  const moreFilterOptions = [
    { name: 'Test', type: 'Custom / Issue type' },
    { name: 'Attachment', type: 'Attachment (file)' },
    { name: 'Business Impact', type: 'Custom field (text / select)' },
    { name: 'Comment', type: 'Text / Comment field' },
    { name: 'Created', type: 'Date' },
    { name: 'Creator', type: 'User' },
    { name: 'Description', type: 'Text (long)' },
    { name: 'Design', type: 'Custom field (text / select)' },
    { name: 'Development', type: 'Custom field (dev panel info)' },
    { name: 'Due date', type: 'Date' },
    { name: 'Environment', type: 'Text (long)' },
    { name: 'Fix versions', type: 'Version (list)' },
    { name: 'Flagged', type: 'Checkbox (flag field)' },
    { name: 'Issue color', type: 'Custom field (color / label)' },
    { name: 'Key', type: 'Issue Key (system field)' },
    { name: 'Labels', type: 'Labels (list of text values)' },
    { name: 'Last Viewed', type: 'Date' },
    { name: 'Linked Issues', type: 'Issue link' },
    { name: 'Original estimate', type: 'Time Tracking (duration)' },
    { name: 'Parent', type: 'Issue Key (parent relationship)' },
    { name: 'Priority', type: 'Priority (system field)' }
  ];

  // Filter the options based on search term
  const filteredMoreFilterOptions = moreFilterOptions.filter(option =>
    option.name.toLowerCase().includes(moreFiltersSearchTerm.toLowerCase()) ||
    option.type.toLowerCase().includes(moreFiltersSearchTerm.toLowerCase())
  );
  
  // Get ticket icon
  const getTicketIcon = (type: TicketType) => {
    switch (type) {
      case 'bug':
        return <Bug className="w-3 h-3" />;
      case 'task':
        return <CheckSquare className="w-3 h-3" />;
      case 'story':
        return <div className="w-3 h-3 bg-green-500 rounded" />;
      case 'epic':
        return <div className="w-3 h-3 bg-purple-500 rounded" />;
      default:
        return <CheckSquare className="w-3 h-3" />;
    }
  };
  
  // Get priority color
  const getPriorityColor = (priority: TicketPriority) => {
    switch (priority) {
      case TicketPriority.Highest:
        return 'bg-red-500';
      case TicketPriority.High:
        return 'bg-orange-500';
      case TicketPriority.Medium:
        return 'bg-yellow-500';
      case TicketPriority.Low:
        return 'bg-green-500';
      case TicketPriority.Lowest:
        return 'bg-gray-500';
      default:
        return 'bg-gray-500';
    }
  };
  
  // Get status color for calendar items
  const getStatusColor = (status: StatusCategory) => {
    switch (status) {
      case StatusCategory.Todo:
        return 'bg-gray-100 border-l-4 border-gray-400';
      case StatusCategory.InProgress:
        return 'bg-blue-100 border-l-4 border-blue-400';
      case StatusCategory.Testing:
        return 'bg-yellow-100 border-l-4 border-yellow-400';
      case StatusCategory.Done:
        return 'bg-green-100 border-l-4 border-green-400';
      case StatusCategory.Bugs:
        return 'bg-red-100 border-l-4 border-red-400';
      default:
        return 'bg-gray-100 border-l-4 border-gray-400';
    }
  };
  
  // Get color for calendar items based on colorBy setting
  const getTicketColor = (ticket: Ticket) => {
    if (colorBy === 'none') {
      return 'bg-gray-100';
    }
    
    if (colorBy === 'status') {
      return getStatusColor(ticket.status);
    }
    
    return 'bg-gray-100';
  };

  // Format sprint name for display
  const formatSprintName = (sprintName: string) => {
    // If the name already contains "SCRUM Sprint", return as is
    if (sprintName.toLowerCase().includes('scrum sprint')) {
      return sprintName;
    }
    
    // If it's just "Sprint X", convert to "SCRUM Sprint X"
    if (sprintName.toLowerCase().startsWith('sprint')) {
      const sprintNumber = sprintName.split(' ').pop();
      return `SCRUM Sprint ${sprintNumber}`;
    }
    
    // For other names, prefix with "SCRUM Sprint"
    return `SCRUM Sprint ${sprintName}`;
  };
  
  return (
    <div className="flex flex-col h-full bg-white overflow-hidden">
      {/* Calendar Controls */}
      <div className="border-b border-gray-200 p-2 flex-shrink-0 border-b-2">
        <div className="flex items-start mb-2">
          {/* Search and Filters */}
          <div className="flex items-center space-x-4 flex-1 flex-wrap gap-y-2 max-w-[900px] w-full">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search calendar"
                value={searchTerm}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="pl-10 w-64"
              />
            </div>
            
            <Select value={selectedAssignee} onValueChange={handleAssigneeChange}>
              <SelectTrigger className="w-32">
                <SelectValue placeholder="Assignee" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Assignee</SelectItem>
                {project?.members?.map(user => (
                  <SelectItem key={user.id} value={user.id}>
                    {user.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Select value={selectedType} onValueChange={handleTypeChange}>
              <SelectTrigger className="w-24">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Type</SelectItem>
                <SelectItem value="story">Story</SelectItem>
                <SelectItem value="task">Task</SelectItem>
                <SelectItem value="bug">Bug</SelectItem>
              </SelectContent>
            </Select>
            
            <Select value={selectedStatus} onValueChange={handleStatusChange}>
              <SelectTrigger className="w-28">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Status</SelectItem>
                {/* Dynamic status options from board columns */}
                {boardColumns.length > 0 ? (
                  boardColumns.map((column) => (
                    <SelectItem key={column.id} value={column.type}>
                      {column.name}
                    </SelectItem>
                  ))
                ) : (
                  /* Fallback to hardcoded columns if no board columns exist */
                  <>
                    <SelectItem value={StatusCategory.Todo}>To Do</SelectItem>
                    <SelectItem value={StatusCategory.InProgress}>In Progress</SelectItem>
                    <SelectItem value={StatusCategory.Testing}>Testing</SelectItem>
                    <SelectItem value={StatusCategory.Done}>Done</SelectItem>
                    <SelectItem value={StatusCategory.Bugs}>Bugs</SelectItem>
                  </>
                )}
              </SelectContent>
            </Select>

            {/* Clear Filters Button */}
            {(searchTerm !== '' || selectedAssignee !== 'all' || selectedType !== 'all' || selectedStatus !== 'all') && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearCalendarFilters}
                className="text-gray-500 hover:text-gray-700"
              >
                Clear filters
              </Button>
            )}
            
            {/* More Filters Button - Always visible and in fixed position */}
            <div className="relative more-filters-dropdown">
              <Button
                variant="outline"
                size="sm"
                className="flex items-center space-x-1"
                onClick={() => setShowMoreFilters(!showMoreFilters)}
              >
                <Filter className="w-4 h-4" />
                <span>More filters</span>
                <ChevronDown className="w-3 h-3" />
              </Button>
              
              {/* More Filters Dropdown */}
              {showMoreFilters && (
                <div className="absolute left-0 top-full mt-1 w-80 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-96 overflow-y-auto">
                  <div className="p-4">
                    {/* Search Bar */}
                    <div className="relative mb-4">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                      <Input
                        placeholder="Search more filters"
                        value={moreFiltersSearchTerm}
                        onChange={(e) => setMoreFiltersSearchTerm(e.target.value)}
                        className="pl-10 w-full"
                      />
                    </div>
                    
                    {/* Filter Options */}
                    <div className="space-y-1">
                      {filteredMoreFilterOptions.map(option => (
                        <div
                          key={option.name}
                          className="flex items-center p-2 hover:bg-gray-50 rounded cursor-pointer"
                          onClick={() => handleMoreFilterToggle(option.name)}
                        >
                          {/* Checkbox */}
                          <div className="flex items-center justify-center w-4 h-4 border border-gray-300 rounded mr-3">
                            {selectedMoreFilters.has(option.name) && (
                              <Check className="w-3 h-3 text-blue-600" />
                            )}
                          </div>
                          
                          {/* Filter Info */}
                          <div className="flex-1">
                            <div className="text-sm text-gray-700">{option.name}</div>
                            <div className="text-xs text-gray-500">{option.type}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                    
                    {/* Footer */}
                    <div className="flex items-center justify-between pt-4 mt-4 border-t border-gray-200">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={clearMoreFilters}
                        className="text-sm text-gray-600 hover:text-gray-800"
                      >
                        Clear selection
                      </Button>
                      <span className="text-sm text-gray-500">
                        {selectedMoreFilters.size} of {moreFilterOptions.length}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
            
            {/* Active Filter Buttons - Separate container */}
            {selectedMoreFilters.size > 0 && (
              <div className="flex items-center space-x-2 gap-2 flex-wrap w-full">
                {Array.from(selectedMoreFilters).map(filterName => {
                  const filterOption = moreFilterOptions.find(option => option.name === filterName);
                  const isDropdownOpen = showFilterDropdowns.get(filterName) || false;
                  const filterValue = activeFilters.get(filterName);
                  
                  return (
                    <div key={filterName} className="relative" data-filter={filterName}>
                      <Button
                        variant="outline"
                        size="sm"
                        className={`flex items-center space-x-1 ${filterValue ? 'bg-blue-50 border-blue-200' : ''}`}
                        onClick={() => toggleFilterDropdown(filterName)}
                      >
                        <span>{filterOption?.name || filterName}</span>
                        {filterValue && <X className="w-3 h-3 ml-1" onClick={(e) => {
                          e.stopPropagation();
                          removeFilter(filterName);
                        }} />}
                        <ChevronDown className="w-3 h-3" />
                      </Button>
                      
                      {/* Filter Dropdown */}
                      {isDropdownOpen && (
                        <div className="absolute left-0 top-full mt-1 w-80 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-96 overflow-y-auto">
                          <div className="p-4">
                            {/* Search Bar */}
                            <div className="relative mb-4">
                              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                              <Input
                                placeholder={`Search ${filterName}`}
                                value={filterSearchTerms.get(filterName) || ''}
                                onChange={(e) => updateFilterSearchTerm(filterName, e.target.value)}
                                className="pl-10 w-full"
                              />
                            </div>
                            
                            {/* Filter Options based on type */}
                            <div className="space-y-1">
                              {filterName === 'Creator' && (
                                <>
                                  {/* Current User */}
                                  <div
                                    className="flex items-center p-2 hover:bg-gray-50 rounded cursor-pointer"
                                    onClick={() => updateFilterValue(filterName, 'current-user')}
                                  >
                                    <div className="flex items-center justify-center w-4 h-4 border border-gray-300 rounded mr-3">
                                      {filterValue === 'current-user' && (
                                        <Check className="w-3 h-3 text-blue-600" />
                                      )}
                                    </div>
                                    <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center text-white text-xs mr-3">
                                      ZH
                                    </div>
                                    <span className="text-sm text-gray-700">Current User</span>
                                  </div>
                                  
                                  {/* Anonymous */}
                                  <div
                                    className="flex items-center p-2 hover:bg-gray-50 rounded cursor-pointer"
                                    onClick={() => updateFilterValue(filterName, 'anonymous')}
                                  >
                                    <div className="flex items-center justify-center w-4 h-4 border border-gray-300 rounded mr-3">
                                      {filterValue === 'anonymous' && (
                                        <Check className="w-3 h-3 text-blue-600" />
                                      )}
                                    </div>
                                    <div className="w-6 h-6 bg-gray-300 rounded-full flex items-center justify-center text-gray-600 text-xs mr-3">
                                      <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                                      </svg>
                                    </div>
                                    <span className="text-sm text-gray-700">Anonymous</span>
                                  </div>
                                  
                                  {/* Suggested Users */}
                                  <div className="mt-4">
                                    <h4 className="text-xs font-medium text-gray-500 mb-2">Suggested Users</h4>
                                    <div
                                      className="flex items-center p-2 hover:bg-gray-50 rounded cursor-pointer"
                                      onClick={() => updateFilterValue(filterName, 'zeeshan-haider')}
                                    >
                                      <div className="flex items-center justify-center w-4 h-4 border border-gray-300 rounded mr-3">
                                        {filterValue === 'zeeshan-haider' && (
                                          <Check className="w-3 h-3 text-blue-600" />
                                        )}
                                      </div>
                                      <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center text-white text-xs mr-3">
                                        ZH
                                      </div>
                                      <span className="text-sm text-gray-700">Zeeshan Haider</span>
                                    </div>
                                  </div>
                                  
                                  {/* Suggested Groups */}
                                  <div className="mt-4">
                                    <h4 className="text-xs font-medium text-gray-500 mb-2">Suggested Groups</h4>
                                    {['confluence-admins-turing-team', 'jira-admins-turing-team', 'developers-turing-team', 'qa-turing-team'].map((group, index) => (
                                      <div
                                        key={group}
                                        className="flex items-center p-2 hover:bg-gray-50 rounded cursor-pointer"
                                        onClick={() => updateFilterValue(filterName, group)}
                                      >
                                        <div className="flex items-center justify-center w-4 h-4 border border-gray-300 rounded mr-3">
                                          {filterValue === group && (
                                            <Check className="w-3 h-3 text-blue-600" />
                                          )}
                                        </div>
                                        <div className="w-6 h-6 bg-gray-400 rounded-full flex items-center justify-center text-white text-xs mr-3">
                                          <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                                            <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3z" />
                                          </svg>
                                        </div>
                                        <span className="text-sm text-gray-700">{group}</span>
                                      </div>
                                    ))}
                                  </div>
                                  
                                  {/* Show full list button */}
                                  <div className="mt-4 pt-4 border-t border-gray-200">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="w-full text-sm text-gray-600 hover:text-gray-800"
                                    >
                                      Show full list
                                    </Button>
                                  </div>
                                </>
                              )}
                              
                              {/* Add more filter types here as needed */}
                              {filterName !== 'Creator' && (
                                <div className="text-sm text-gray-500 p-2">
                                  Filter options for {filterName} will be implemented here
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          
                     {/* Today Button and Navigation */}
           <div className="flex items-center space-x-4 flex-shrink-0 ml-4">
             <Button 
               variant="outline" 
               onClick={goToToday}
               className="text-sm"
             >
               Today
             </Button>
             
             <div className="flex items-center space-x-2">
               <Button variant="ghost" size="sm" onClick={goToPreviousMonth}>
                 <ChevronLeft className="w-4 h-4" />
               </Button>
               <h2 className="text-lg font-medium min-w-[120px] text-center">
                 {format(currentDate, 'MMM yyyy')}
               </h2>
               <Button variant="ghost" size="sm" onClick={goToNextMonth}>
                 <ChevronRight className="w-4 h-4" />
               </Button>
             </div>
             
                           <div className="relative filter-dropdown">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowFilters(!showFilters)}
                  className={`flex items-center justify-center ${showFilters ? 'bg-blue-50 border-blue-200' : ''}`}
                >
                  <Filter className="w-4 h-4" />
                </Button>
                
                {/* Filter Dropdown Modal */}
                {showFilters && (
                  <div className="absolute right-0 top-full mt-1 w-80 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
                    <div className="p-4 space-y-4">
                      {/* Settings Section */}
                      <div className="space-y-3">
                        <h3 className="text-sm font-medium text-gray-700">Settings</h3>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-gray-600">Open work items in sidebar</span>
                          <button
                            onClick={() => setOpenWorkItemsInSidebar(!openWorkItemsInSidebar)}
                            className={`w-10 h-6 rounded-full transition-colors ${
                              openWorkItemsInSidebar ? 'bg-green-500' : 'bg-gray-200'
                            }`}
                          >
                            <div className={`w-4 h-4 bg-white rounded-full transition-transform ${
                              openWorkItemsInSidebar ? 'translate-x-5' : 'translate-x-1'
                            }`} />
                          </button>
                        </div>
                      </div>
                      
                      <div className="border-t border-gray-200"></div>
                      
                      {/* View options Section */}
                      <div className="space-y-3">
                        <h3 className="text-sm font-medium text-gray-700">View options</h3>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-gray-600">Work item key</span>
                          <button
                            onClick={() => setShowWorkItemKey(!showWorkItemKey)}
                            className={`w-10 h-6 rounded-full transition-colors ${
                              showWorkItemKey ? 'bg-green-500' : 'bg-gray-200'
                            }`}
                          >
                            <div className={`w-4 h-4 bg-white rounded-full transition-transform ${
                              showWorkItemKey ? 'translate-x-5' : 'translate-x-1'
                            }`} />
                          </button>
                        </div>
                      </div>
                      
                      <div className="border-t border-gray-200"></div>
                      
                      {/* Show calendar items Section */}
                      <div className="space-y-3">
                        <h3 className="text-sm font-medium text-gray-700">Show calendar items</h3>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-gray-600">Sprints</span>
                          <button
                            onClick={() => setShowSprints(!showSprints)}
                            className={`w-10 h-6 rounded-full transition-colors ${
                              showSprints ? 'bg-green-500' : 'bg-gray-200'
                            }`}
                          >
                            <div className={`w-4 h-4 bg-white rounded-full transition-transform ${
                              showSprints ? 'translate-x-5' : 'translate-x-1'
                            }`} />
                          </button>
                        </div>
                      </div>
                      
                      <div className="border-t border-gray-200"></div>
                      
                      {/* Color by Section */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <h3 className="text-sm font-medium text-gray-700">Color by</h3>
                                                     <Select value={colorBy} onValueChange={setColorBy}>
                             <SelectTrigger className="w-24 h-8" onClick={(e) => e.stopPropagation()}>
                               <SelectValue />
                             </SelectTrigger>
                             <SelectContent onClick={(e) => e.stopPropagation()}>
                               <SelectItem value="status">Status</SelectItem>
                               <SelectItem value="none">None</SelectItem>
                             </SelectContent>
                           </Select>
                        </div>
                      </div>
                      
                      <div className="border-t border-gray-200"></div>
                      
                      {/* Week settings Section */}
                      <div className="space-y-3">
                        <h3 className="text-sm font-medium text-gray-700">Week settings</h3>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-600">Show weekends</span>
                            <button
                              onClick={() => setShowWeekends(!showWeekends)}
                              className={`w-10 h-6 rounded-full transition-colors ${
                                showWeekends ? 'bg-green-500' : 'bg-gray-200'
                              }`}
                            >
                              <div className={`w-4 h-4 bg-white rounded-full transition-transform ${
                                showWeekends ? 'translate-x-5' : 'translate-x-1'
                              }`} />
                            </button>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-600">Week starts on</span>
                                                         <Select value={weekStartsOn} onValueChange={setWeekStartsOn}>
                               <SelectTrigger className="w-24 h-8" onClick={(e) => e.stopPropagation()}>
                                 <SelectValue />
                               </SelectTrigger>
                               <SelectContent onClick={(e) => e.stopPropagation()}>
                                 <SelectItem value="sunday">Sunday</SelectItem>
                                 <SelectItem value="monday">Monday</SelectItem>
                               </SelectContent>
                             </Select>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
           </div>
        </div>
      </div>
      
             {/* Calendar Container */}
       <div className="flex-1 p-2 mb-4">

         
         {/* Day Headers - Fixed at top */}
         
         
         {/* Calendar Days - Scrollable content */}
         <div className="grid grid-cols-7 gap-0.5 bg-gray-200 rounded-b-lg overflow-hidden border-b border-gray-200">
          
           <div className="col-span-7 overflow-auto max-h-[calc(100vh-300px)]">
                       <div className={`grid gap-0.5 bg-gray-200 rounded-t-lg overflow-hidden ${showWeekends ? 'grid-cols-7' : 'grid-cols-5'}`}>
            {(weekStartsOn === 'monday' 
              ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
              : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
            ).filter((day, index) => {
              if (showWeekends) return true;
              // Filter out weekends when showWeekends is false
              return !(day === 'Sat' || day === 'Sun');
            }).map(day => (
              <div key={day} className="bg-gray-50 p-1 text-center text-sm font-medium text-gray-500">
                {day}
              </div>
            ))}
          </div>
                           <div className={`grid gap-0.5 ${showWeekends ? 'grid-cols-7' : 'grid-cols-5'}`}>

                {calendarDays.map(day => {
                  const dayTickets = getTicketsForDate(day);
                  const daySprints = getSprintsForDate(day);
                  const isCurrentMonth = isSameMonth(day, currentDate);
                  const isToday = isSameDay(day, new Date());
                  const isSelected = selectedDate && isSameDay(day, selectedDate);
                  
                  // Check if weekend and if weekends should be hidden
                  const isWeekend = day.getDay() === 0 || day.getDay() === 6;
                  const shouldHideWeekend = !showWeekends && isWeekend;
                  
                  if (shouldHideWeekend) {
                    return null;
                  }
                  
                  return (
                    <div
                      key={day.toISOString()}
                      className={`
                        group bg-white p-1 h-[100px] relative cursor-pointer hover:bg-gray-50 transition-colors
                        ${!isCurrentMonth ? 'text-gray-400 bg-gray-50' : ''}
                        ${isToday ? 'bg-blue-50' : ''}
                        ${isSelected ? 'ring-2 ring-blue-500' : ''}
                      `}
                      onClick={(e) => handleDateClick(day, e)}
                    >
                     {/* Date number */}
                     <div className="flex items-center justify-between mb-0.5">
                       <span className={`text-sm ${isToday ? 'font-bold text-blue-600' : ''}`}>
                         {format(day, 'd')}
                       </span>
                       
                       {/* Add work item button */}
                       {isCurrentMonth && (
                         <Button
                           variant="ghost"
                           size="sm"
                           className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 hover:opacity-100 transition-opacity hover:bg-blue-100"
                           onClick={(e) => {
                             e.stopPropagation();
                             handleCreateWorkItem(day);
                           }}
                           title="Create work item"
                         >
                           <Plus className="w-3 h-3" />
                         </Button>
                       )}
                     </div>
                     
                     
                     
                                           {/* Sprints */}
                      {showSprints && daySprints.length > 0 && (
                        <div className="space-y-0.5 mt-0.5">
                          {daySprints.slice(0, 2).map(sprint => (
                            <div
                              key={sprint.id}
                              className="flex items-center text-xs px-1 py-0.5 rounded bg-blue-100 border-l-4 border-blue-400 hover:bg-blue-200 transition-colors cursor-pointer"
                              onClick={(e) => {
                                e.stopPropagation();
                                // TODO: Handle sprint click - could open sprint details
                              }}
                            >
                              <div className="flex items-center flex-1 min-w-0">
                                <div className="w-3 h-3 text-blue-600">
                                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                  </svg>
                                </div>
                                <span className="ml-1 truncate">{formatSprintName(sprint.name)}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                     
                     {/* Tickets */}
                     <div className="space-y-0.5 mt-0.5">
                                               {dayTickets.slice(0, 3).map(ticket => (
                          <div
                            key={ticket.id}
                            className={`flex items-center text-xs px-1 py-0.5 rounded hover:bg-gray-200 transition-colors cursor-pointer ${getTicketColor(ticket)}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleTicketEdit(ticket);
                            }}
                          >
                           <div className="flex items-center flex-1 min-w-0">
                             {getTicketIcon(ticket.type)}
                             <span className="ml-1 truncate">{ticket.title}</span>
                           </div>
                           <div className={`w-2 h-2 rounded ${getPriorityColor(ticket.priority)} ml-1`} />
                         </div>
                       ))}
                       
                       {/* Show more indicator */}
                       {dayTickets.length > 3 && (
                         <div className="text-xs text-gray-500 cursor-pointer hover:text-gray-700 px-1">
                           +{dayTickets.length - 3} more
                         </div>
                       )}
                       
                                               {/* Show more indicator for sprints */}
                        {showSprints && daySprints.length > 2 && (
                          <div className="text-xs text-blue-500 cursor-pointer hover:text-blue-700 px-1">
                            +{daySprints.length - 2} more sprints
                          </div>
                        )}
                       
                       
                     </div>
                   </div>
                 );
               })}
             </div>
           </div>
         </div>
       </div>
      
      {/* Date Details Modal */}
      {selectedDate && modalPosition && (
        <div 
          className="fixed z-50 w-80 bg-white border border-gray-200 shadow-xl rounded-lg date-modal"
          style={{
            left: `${modalPosition.x}px`,
            top: `${modalPosition.y}px`
          }}
        >
          <div className="p-3">
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="font-medium">{format(selectedDate, 'd MMMM')}</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSelectedDate(null);
                  setModalPosition(null);
                }}
                className="h-6 w-6 p-0"
              >
                <X className="w-3 h-3" />
              </Button>
            </div>
            
            <div className="space-y-2">
              {/* Sprints for selected date */}
              {showSprints && getSprintsForDate(selectedDate).map(sprint => (
                <div 
                  key={sprint.id} 
                  className="flex items-center space-x-2 p-1.5 border rounded bg-blue-50 hover:bg-blue-100 cursor-pointer transition-colors"
                  onClick={() => {
                    // TODO: Handle sprint click - could open sprint details
                  }}
                >
                  <div className="flex items-center justify-center w-4 h-4 rounded bg-blue-100 text-blue-600">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-blue-800 truncate">{formatSprintName(sprint.name)}</div>
                    <div className="text-xs text-blue-600">
                      {format(parseISO(sprint.startDate), 'MMM d')} - {format(parseISO(sprint.endDate), 'MMM d, yyyy')}
                    </div>
                  </div>
                </div>
              ))}
              
              {/* Tickets for selected date */}
              {getTicketsForDate(selectedDate).map(ticket => (
                <div 
                  key={ticket.id} 
                  className="flex items-center space-x-2 p-1.5 border rounded hover:bg-gray-50 cursor-pointer transition-colors"
                  onClick={() => handleTicketEdit(ticket)}
                >
                  <div className={`flex items-center justify-center w-4 h-4 rounded ${
                    ticket.type === 'bug' ? 'bg-red-100 text-red-600' : 
                    ticket.status === 'done' ? 'bg-green-100 text-green-600' : 'bg-blue-100 text-blue-600'
                  }`}>
                    {getTicketIcon(ticket.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{ticket.id} {ticket.title}</div>
                    <div className="text-xs text-gray-500 flex items-center space-x-1">
                      <Clock className="w-2 h-2" />
                      <span className="truncate">{ticket.assignee?.name || 'Unassigned'}</span>
                      {ticket.storyPoints && (
                        <Badge variant="outline" className="text-xs px-1 py-0">
                          {ticket.storyPoints}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      
      
      {/* Edit Ticket Modal */}
      {selectedTicket && (
        <TicketModalRTK
          ticket={selectedTicket}
          isOpen={editTicketModalOpen}
          onClose={() => {
            dispatch({ type: 'SET_SELECTED_TICKET', payload: null });
            dispatch({ type: 'SET_MODAL_OPEN', payload: { modal: 'editTicket', isOpen: false } });
          }}
          onStatusChange={handleTicketStatusChange}
        />
      )}
    </div>
  );
}
