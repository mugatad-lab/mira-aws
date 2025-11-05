'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Search, 
  Filter as FilterIcon, 
  ChevronUp, 
  ChevronsUp, 
  ChevronsDown, 
  CalendarIcon,
  User,
  Calendar as CalendarIconAlt,
  Zap,
  CheckSquare,
  Bug,
  BookOpen,
  ListChecks,
  Target,
  Tags
} from 'lucide-react';
import { TicketPriority, TicketType } from '@/hooks/types';
import { useAppState } from '@/hooks/use-app-state';

interface SummaryFilterModalProps {
  children: React.ReactNode;
  onFiltersChange: (filters: SummaryFilterState) => void;
  activeFilters: SummaryFilterState;
}

export interface SummaryFilterState {
  assignees: string[];
  created: {
    type: 'within-last' | 'more-than' | 'between' | 'in-range' | 'overdue' | 'in-next';
    value?: number;
    unit?: 'days' | 'weeks' | 'months';
    startDate?: Date;
    endDate?: Date;
  } | null;
  dueDate: {
    type: 'within-last' | 'more-than' | 'between' | 'in-range' | 'overdue' | 'in-next';
    value?: number;
    unit?: 'days' | 'weeks' | 'months';
    startDate?: Date;
    endDate?: Date;
  } | null;
  updated: {
    type: 'within-last' | 'more-than' | 'between' | 'in-range' | 'overdue' | 'in-next';
    value?: number;
    unit?: 'days' | 'weeks' | 'months';
    startDate?: Date;
    endDate?: Date;
  } | null;
  parent: string[];
  priorities: TicketPriority[];
  statuses: string[];
  workTypes: TicketType[];
}

// Local child component to render the date filter controls without violating hooks rules
type DateFilterValue = SummaryFilterState['created'];
interface DateFilterPanelProps {
  value: DateFilterValue;
  onChange: (v: DateFilterValue) => void;
  kind: 'created' | 'updated' | 'dueDate';
}

function DateFilterPanel({ value, onChange, kind }: DateFilterPanelProps) {
  const [dateType, setDateType] = useState<'within-last' | 'more-than' | 'between' | 'in-range' | 'overdue' | 'in-next'>(
    value?.type || 'within-last'
  );
  const [numValue, setNumValue] = useState<number>(value?.value || 7);
  const [unit, setUnit] = useState<'days' | 'weeks' | 'months'>(value?.unit || 'days');
  const [startDate, setStartDate] = useState<Date | undefined>(value?.startDate);
  const [endDate, setEndDate] = useState<Date | undefined>(value?.endDate);

  const apply = () => {
    if (dateType === 'overdue') {
      onChange({ type: 'overdue' });
      return;
    }
    if (dateType === 'in-next') {
      // treat like within next N days (positive forward). We'll reuse value/unit fields
      onChange({ type: 'in-next', value: numValue, unit });
      return;
    }
    if (dateType === 'between' && startDate && endDate) {
      onChange({ type: 'between', startDate, endDate });
      return;
    }
    if (dateType === 'within-last' || dateType === 'more-than') {
      onChange({ type: dateType, value: numValue, unit });
      return;
    }
    onChange(value || null);
  };

  const clear = () => onChange(null);

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        {kind === 'dueDate' && (
          <label
            className={`flex items-center space-x-3 p-2 rounded-md cursor-pointer transition-colors ${
              dateType === 'overdue' ? 'bg-blue-50 border border-blue-200' : 'hover:bg-gray-50'
            }`}
            onClick={() => setDateType('overdue')}
          >
            <input type="radio" checked={dateType === 'overdue'} onChange={() => setDateType('overdue')} className="w-4 h-4 text-blue-600" />
            <span className="text-sm text-gray-900">Now overdue</span>
          </label>
        )}
        <label
          className={`flex items-center space-x-3 p-2 rounded-md cursor-pointer transition-colors ${
            dateType === 'within-last' ? 'bg-blue-50 border border-blue-200' : 'hover:bg-gray-50'
          }`}
          onClick={() => setDateType('within-last')}
        >
          <input type="radio" checked={dateType === 'within-last'} onChange={() => setDateType('within-last')} className="w-4 h-4 text-blue-600" />
          <span className="text-sm text-gray-900">Within the last</span>
        </label>

        <label
          className={`flex items-center space-x-3 p-2 rounded-md cursor-pointer transition-colors ${
            dateType === 'more-than' ? 'bg-blue-50 border border-blue-200' : 'hover:bg-gray-50'
          }`}
          onClick={() => setDateType('more-than')}
        >
          <input type="radio" checked={dateType === 'more-than'} onChange={() => setDateType('more-than')} className="w-4 h-4 text-blue-600" />
          <span className="text-sm text-gray-900">More than</span>
        </label>

        {kind === 'dueDate' && (
          <label
            className={`flex items-center space-x-3 p-2 rounded-md cursor-pointer transition-colors ${
              dateType === 'in-next' ? 'bg-blue-50 border border-blue-200' : 'hover:bg-gray-50'
            }`}
            onClick={() => setDateType('in-next')}
          >
            <input type="radio" checked={dateType === 'in-next'} onChange={() => setDateType('in-next')} className="w-4 h-4 text-blue-600" />
            <span className="text-sm text-gray-900">Due in next</span>
          </label>
        )}

        <label
          className={`flex items-center space-x-3 p-2 rounded-md cursor-pointer transition-colors ${
            dateType === 'between' ? 'bg-blue-50 border border-blue-200' : 'hover:bg-gray-50'
          }`}
          onClick={() => setDateType('between')}
        >
          <input type="radio" checked={dateType === 'between'} onChange={() => setDateType('between')} className="w-4 h-4 text-blue-600" />
          <span className="text-sm text-gray-900">Between</span>
        </label>

        <label
          className={`flex items-center space-x-3 p-2 rounded-md cursor-pointer transition-colors ${
            dateType === 'in-range' ? 'bg-blue-50 border border-blue-200' : 'hover:bg-gray-50'
          }`}
          onClick={() => setDateType('in-range')}
        >
          <input type="radio" checked={dateType === 'in-range'} onChange={() => setDateType('in-range')} className="w-4 h-4 text-blue-600" />
          <span className="text-sm text-gray-900">In the range</span>
        </label>
      </div>

      {(dateType === 'within-last' || dateType === 'more-than' || dateType === 'in-next') && (
        <div className="flex space-x-2">
          <Input type="number" value={numValue} onChange={(e) => setNumValue(parseInt(e.target.value) || 1)} className="w-20" min="1" />
          <Select value={unit} onValueChange={(v: 'days' | 'weeks' | 'months') => setUnit(v)}>
            <SelectTrigger className="w-24">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="days">Days</SelectItem>
              <SelectItem value="weeks">Weeks</SelectItem>
              <SelectItem value="months">Months</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}

      {dateType === 'between' && (
        <div className="space-y-2">
          <div className="flex items-center space-x-2">
            <Input type="date" value={startDate ? startDate.toISOString().split('T')[0] : ''} onChange={(e) => setStartDate(e.target.value ? new Date(e.target.value) : undefined)} className="flex-1" />
            <span className="text-sm text-gray-500">and</span>
            <Input type="date" value={endDate ? endDate.toISOString().split('T')[0] : ''} onChange={(e) => setEndDate(e.target.value ? new Date(e.target.value) : undefined)} className="flex-1" />
          </div>
        </div>
      )}

      <div className="flex space-x-2 pt-2">
        <Button onClick={apply} size="sm" className="bg-blue-600 hover:bg-blue-700 text-white">Update</Button>
        {value && <Button onClick={clear} variant="outline" size="sm">Clear</Button>}
      </div>
    </div>
  );
}

const SummaryFilterModal: React.FC<SummaryFilterModalProps> = ({
  children,
  onFiltersChange,
  activeFilters
}) => {
  const { state } = useAppState();
  // Single-panel UX: null shows categories list; otherwise shows that category's detail view
  const [openCategory, setOpenCategory] = useState<string | null>(null);
  const [localFilters, setLocalFilters] = useState<SummaryFilterState>(activeFilters);

  // Get board columns for dynamic status options
  const currentBoard = state.jiraState.boards[0]; // or get the current project's board
  const boardColumns = currentBoard?.boardColumns || [];
  const [searchTerms, setSearchTerms] = useState<Record<string, string>>({
    assignee: '',
    priority: '',
    status: '',
    workType: '',
    parent: ''
  });
  const [showAssigneeList, setShowAssigneeList] = useState<boolean>(false);

  // Update local filters when activeFilters prop changes
  useEffect(() => {
    setLocalFilters(activeFilters);
  }, [activeFilters]);

  const filterCategories = [
    { id: 'assignee', label: 'Assignee', icon: <User className="w-4 h-4" /> },
    { id: 'created', label: 'Created', icon: <CalendarIconAlt className="w-4 h-4" /> },
    { id: 'dueDate', label: 'Due date', icon: <CalendarIcon className="w-4 h-4" /> },
    { id: 'parent', label: 'Parent', icon: <ListChecks className="w-4 h-4" /> },
    { id: 'priority', label: 'Priority', icon: <ChevronsUp className="w-4 h-4" /> },
    { id: 'status', label: 'Status', icon: <CheckSquare className="w-4 h-4" /> },
    { id: 'updated', label: 'Updated', icon: <CalendarIconAlt className="w-4 h-4" /> },
    { id: 'workType', label: 'Work type', icon: <Zap className="w-4 h-4" /> },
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
      case "review":
        return "bg-purple-500"
      case "obstesting":
        return "bg-gray-600"
      default:
        return "bg-gray-400"
    }
  }

  // Create status options from board columns with fallback (including extra statuses for summary)
  const statusOptions = boardColumns.length > 0 
    ? boardColumns.map(column => ({
        value: column.type,
        label: column.name,
        icon: <div className={`w-3 h-3 rounded-full ${getStatusIconColor(column.type)}`}></div>
      }))
    : [
        { value: 'todo', label: 'To do', icon: <div className="w-3 h-3 rounded-full bg-gray-400"></div> },
        { value: 'in-progress', label: 'In Progress', icon: <div className="w-3 h-3 rounded-full bg-blue-500"></div> },
        { value: 'testing', label: 'Testing', icon: <div className="w-3 h-3 rounded-full bg-yellow-500"></div> },
        { value: 'done', label: 'Done', icon: <div className="w-3 h-3 rounded-full bg-green-500"></div> },
        { value: 'bugs', label: 'Bugs', icon: <div className="w-3 h-3 rounded-full bg-red-500"></div> },
        { value: 'review', label: 'Review', icon: <div className="w-3 h-3 rounded-full bg-purple-500"></div> },
        { value: 'obstesting', label: 'Obsolete Testing', icon: <div className="w-3 h-3 rounded-full bg-gray-600"></div> },
      ];

  const workTypeOptions = [
    { value: TicketType.Epic, label: 'Epic', icon: <Zap className="w-4 h-4 text-violet-600" /> },
    { value: TicketType.Bug, label: 'Bug', icon: <Bug className="w-4 h-4 text-red-600" /> },
    { value: TicketType.Task, label: 'Task', icon: <CheckSquare className="w-4 h-4 text-blue-600" /> },
    { value: TicketType.Story, label: 'Story', icon: <BookOpen className="w-4 h-4 text-green-600" /> },
    { value: TicketType.Subtask, label: 'Subtask', icon: <ListChecks className="w-4 h-4 text-indigo-600" /> },
    { value: TicketType.Request, label: 'Request', icon: <Target className="w-4 h-4 text-orange-600" /> },
    { value: TicketType.Feature, label: 'Feature', icon: <Tags className="w-4 h-4 text-indigo-600" /> },
  ];

  // Get users and epics from state
  const users = state.jiraState.users || [];
  const projectTickets = state.jiraState.tickets.filter(t => t.projectId === state.uiState.currentProject?.id);
  const epics = state.jiraState.epics?.filter(e => e.projectId === state.uiState.currentProject?.id) || [];
  const parentCandidates = projectTickets.filter(t => t.type !== 'subtask');

  const getActiveFilterCount = () => {
    let count = 0;
    count += localFilters.assignees.length;
    count += localFilters.priorities.length;
    count += localFilters.statuses.length;
    count += localFilters.workTypes.length;
    count += localFilters.parent.length;
    if (localFilters.created) count += 1;
    if (localFilters.dueDate) count += 1;
    if (localFilters.updated) count += 1;
    return count;
  };

  const handleArrayFilterToggle = (
    filterKey: 'assignees' | 'priorities' | 'statuses' | 'workTypes' | 'parent',
    value: string | TicketPriority | TicketType
  ) => {
    const currentArray = localFilters[filterKey] as any[];
    const newArray = currentArray.includes(value)
      ? currentArray.filter(item => item !== value)
      : [...currentArray, value];

    const newFilters = {
      ...localFilters,
      [filterKey]: newArray
    };
    setLocalFilters(newFilters);
    onFiltersChange(newFilters);
  };

  const handleDateFilterChange = (
    filterKey: 'created' | 'dueDate' | 'updated',
    dateFilter: SummaryFilterState['created']
  ) => {
    const newFilters = {
      ...localFilters,
      [filterKey]: dateFilter
    };
    setLocalFilters(newFilters);
    onFiltersChange(newFilters);
  };

  const handleClearAll = () => {
    const clearedFilters: SummaryFilterState = {
      assignees: [],
      created: null,
      dueDate: null,
      updated: null,
      parent: [],
      priorities: [],
      statuses: [],
      workTypes: []
    };
    setLocalFilters(clearedFilters);
    onFiltersChange(clearedFilters);
  };

  

  return (
    <Popover>
      <PopoverTrigger asChild>
        {children}
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0 bg-white border border-gray-200 shadow-lg" align="start" sideOffset={5}>
        <div className="flex flex-col">
          {/* Header */}
          <div className="p-4 border-b border-gray-200 bg-white">
            <div className="flex items-center space-x-2 mb-3">
              <FilterIcon className="w-4 h-4 text-blue-600" />
              <span className="font-medium text-gray-900">Filter</span>
              {getActiveFilterCount() > 0 && (
                <Badge variant="secondary" className="bg-blue-100 text-blue-700 text-xs px-2 py-0.5">
                  {getActiveFilterCount()}
                </Badge>
              )}
            </div>
            {openCategory === null && (
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Search more filters"
                  className="pl-10 bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400 w-full rounded-md h-9 text-sm"
                />
              </div>
            )}
          </div>

          {/* Filter Categories with Checkboxes OR Open Category Detail */}
          <div className="flex-1 overflow-y-auto max-h-80">
            {openCategory === null && filterCategories.map((category) => {
              const hasActiveFilters = (() => {
                switch (category.id) {
                  case 'assignee':
                    return localFilters.assignees.length > 0;
                  case 'created':
                    return localFilters.created !== null;
                  case 'dueDate':
                    return localFilters.dueDate !== null;
                  case 'updated':
                    return localFilters.updated !== null;
                  case 'parent':
                    return localFilters.parent.length > 0;
                  case 'priority':
                    return localFilters.priorities.length > 0;
                  case 'status':
                    return localFilters.statuses.length > 0;
                  case 'workType':
                    return localFilters.workTypes.length > 0;
                  default:
                    return false;
                }
              })();
              
              return (
                <div
                  key={category.id}
                  className={`flex items-center space-x-3 p-3 cursor-pointer transition-colors ${
                    hasActiveFilters 
                      ? 'bg-blue-50 border-l-4 border-blue-600' 
                      : 'hover:bg-gray-50'
                  }`}
                  onClick={() => setOpenCategory(category.id)}
                >
                  <Checkbox
                    checked={hasActiveFilters}
                    className="data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600 data-[state=checked]:text-white"
                  />
                  <span className="text-sm font-medium text-gray-900">{category.label}</span>
                </div>
              );
            })}

            {openCategory === 'assignee' && (
              <div className="p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">Assignee = (equals)</span>
                  <Button variant="ghost" size="sm" className="h-6 px-2" onClick={() => setOpenCategory(null)}>Close</Button>
                </div>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input
                    placeholder="Search Assignee"
                    value={searchTerms.assignee}
                    onChange={(e) => setSearchTerms(prev => ({ ...prev, assignee: e.target.value }))}
                    className="pl-10 bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400 w-full rounded-md h-9 text-sm"
                  />
                </div>
                <div className="space-y-2">
                  <div
                    className={`flex items-center space-x-3 p-2 rounded-md cursor-pointer transition-colors ${
                      localFilters.assignees.includes('current-user') 
                        ? 'bg-blue-50 border border-blue-200' 
                        : 'hover:bg-gray-50'
                    }`}
                    onClick={() => handleArrayFilterToggle('assignees', 'current-user')}
                  >
                    <Checkbox
                      checked={localFilters.assignees.includes('current-user')}
                      className="data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600 data-[state=checked]:text-white"
                    />
                    <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-semibold">JA</div>
                    <span className="text-sm font-medium text-gray-900">Current User</span>
                  </div>
                  <div
                    className={`flex items-center space-x-3 p-2 rounded-md cursor-pointer transition-colors ${
                      localFilters.assignees.includes('unassigned') 
                        ? 'bg-blue-50 border border-blue-200' 
                        : 'hover:bg-gray-50'
                    }`}
                    onClick={() => handleArrayFilterToggle('assignees', 'unassigned')}
                  >
                    <Checkbox
                      checked={localFilters.assignees.includes('unassigned')}
                      className="data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600 data-[state=checked]:text-white"
                    />
                    <User className="w-5 h-5 text-gray-400" />
                    <span className="text-sm font-medium text-gray-900">Unassigned</span>
                  </div>
                  <div className="pt-2">
                    <div className="text-xs font-medium text-gray-500 mb-2">Suggested Groups</div>
                    <div
                      className={`flex items-center space-x-3 p-2 rounded-md cursor-pointer transition-colors ${
                        localFilters.assignees.includes('jira-software-users-turingservices') 
                          ? 'bg-blue-50 border border-blue-200' 
                          : 'hover:bg-gray-50'
                      }`}
                      onClick={() => handleArrayFilterToggle('assignees', 'jira-software-users-turingservices')}
                    >
                      <Checkbox
                        checked={localFilters.assignees.includes('jira-software-users-turingservices')}
                        className="data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600 data-[state=checked]:text-white"
                      />
                      <div className="w-5 h-5 rounded-full bg-gray-300 flex items-center justify-center">
                        <User className="w-3 h-3 text-gray-600" />
                      </div>
                      <span className="text-sm font-medium text-gray-900">jira-software-users-turingservices</span>
                    </div>
                  </div>
                </div>
                <div className="pt-2 text-sm text-blue-600 cursor-pointer" onClick={() => setShowAssigneeList(prev => !prev)}>
                  {showAssigneeList ? 'Hide full list' : 'Show full list'}
                </div>
                {showAssigneeList && (
                  <div className="max-h-60 overflow-y-auto space-y-1 pr-1">
                    {users
                      .filter(u => (u.name || '').toLowerCase().includes((searchTerms.assignee || '').toLowerCase()))
                      .map(u => (
                        <div
                          key={u.id}
                          className={`flex items-center space-x-3 p-2 rounded-md cursor-pointer transition-colors ${
                            localFilters.assignees.includes(u.id)
                              ? 'bg-blue-50 border border-blue-200'
                              : 'hover:bg-gray-50'
                          }`}
                          onClick={() => handleArrayFilterToggle('assignees', u.id)}
                        >
                          <Checkbox
                            checked={localFilters.assignees.includes(u.id)}
                            className="data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600 data-[state=checked]:text-white"
                          />
                          <div className="w-6 h-6 rounded-full bg-gray-200 text-gray-700 flex items-center justify-center text-xs font-semibold">
                            {(u.name || 'U').charAt(0)}
                          </div>
                          <span className="text-sm font-medium text-gray-900">{u.name}</span>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            )}

            {openCategory === 'priority' && (
              <div className="p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">Priority = (equals)</span>
                  <Button variant="ghost" size="sm" className="h-6 px-2" onClick={() => setOpenCategory(null)}>Close</Button>
                </div>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input
                    placeholder="Search Priority"
                    value={searchTerms.priority}
                    onChange={(e) => setSearchTerms(prev => ({ ...prev, priority: e.target.value }))}
                    className="pl-10 bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400 w-full rounded-md h-9 text-sm"
                  />
                </div>
                <div className="space-y-2">
                  {priorityOptions.map((option) => (
                    <div
                      key={option.value}
                      className={`flex items-center space-x-3 p-2 rounded-md cursor-pointer transition-colors ${
                        localFilters.priorities.includes(option.value) 
                          ? 'bg-blue-50 border border-blue-200' 
                          : 'hover:bg-gray-50'
                      }`}
                      onClick={() => handleArrayFilterToggle('priorities', option.value)}
                    >
                      <Checkbox
                        checked={localFilters.priorities.includes(option.value)}
                        className="data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600 data-[state=checked]:text-white"
                      />
                      <div className="flex items-center space-x-2">
                        {option.icon}
                        <span className="text-sm font-medium text-gray-900">{option.label}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {openCategory === 'status' && (
              <div className="p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">Status = (equals)</span>
                  <Button variant="ghost" size="sm" className="h-6 px-2" onClick={() => setOpenCategory(null)}>Close</Button>
                </div>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input
                    placeholder="Search status"
                    value={searchTerms.status}
                    onChange={(e) => setSearchTerms(prev => ({ ...prev, status: e.target.value }))}
                    className="pl-10 bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400 w-full rounded-md h-9 text-sm"
                  />
                </div>
                <div className="space-y-2">
                  {statusOptions
                    .filter(opt => opt.label.toLowerCase().includes((searchTerms.status || '').toLowerCase()))
                    .map((option) => (
                    <div
                      key={option.value}
                      className={`flex items-center space-x-3 p-2 rounded-md cursor-pointer transition-colors ${
                        localFilters.statuses.includes(option.value) 
                          ? 'bg-blue-50 border border-blue-200' 
                          : 'hover:bg-gray-50'
                      }`}
                      onClick={() => handleArrayFilterToggle('statuses', option.value as any)}
                    >
                      <Checkbox
                        checked={localFilters.statuses.includes(option.value as any)}
                        className="data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600 data-[state=checked]:text-white"
                      />
                      <div className="flex items-center space-x-2">
                        {option.icon}
                        <span className="text-sm font-medium text-gray-900">{option.label}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {openCategory === 'workType' && (
              <div className="p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">Work type = (equals)</span>
                  <Button variant="ghost" size="sm" className="h-6 px-2" onClick={() => setOpenCategory(null)}>Close</Button>
                </div>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input
                    placeholder="Search Work type"
                    value={searchTerms.workType}
                    onChange={(e) => setSearchTerms(prev => ({ ...prev, workType: e.target.value }))}
                    className="pl-10 bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400 w-full rounded-md h-9 text-sm"
                  />
                </div>
                <div className="space-y-2">
                  {workTypeOptions.filter(opt => opt.value !== TicketType.Subtask).map((option) => (
                    <div
                      key={option.value}
                      className={`flex items-center space-x-3 p-2 rounded-md cursor-pointer transition-colors ${
                        localFilters.workTypes.includes(option.value) 
                          ? 'bg-blue-50 border border-blue-200' 
                          : 'hover:bg-gray-50'
                      }`}
                      onClick={() => handleArrayFilterToggle('workTypes', option.value)}
                    >
                      <Checkbox
                        checked={localFilters.workTypes.includes(option.value)}
                        className="data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600 data-[state=checked]:text-white"
                      />
                      <div className="flex items-center space-x-2">
                        {option.icon}
                        <span className="text-sm font-medium text-gray-900">{option.label}</span>
                      </div>
                    </div>
                  ))}
                  <div
                    className={`flex items-center space-x-3 p-2 rounded-md cursor-pointer transition-colors ${
                      localFilters.workTypes.includes(TicketType.Subtask) 
                        ? 'bg-blue-50 border border-blue-200' 
                        : 'hover:bg-gray-50'
                    }`}
                    onClick={() => handleArrayFilterToggle('workTypes', TicketType.Subtask)}
                  >
                    <Checkbox
                      checked={localFilters.workTypes.includes(TicketType.Subtask)}
                      className="data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600 data-[state=checked]:text-white"
                    />
                    <div className="flex items-center space-x-2">
                      <ListChecks className="w-4 h-4 text-indigo-600" />
                      <span className="text-sm font-medium text-gray-900">Subtask</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {(openCategory === 'created' || openCategory === 'dueDate' || openCategory === 'updated') && (
              <div className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700 capitalize">{openCategory} filter</span>
                  <Button variant="ghost" size="sm" className="h-6 px-2" onClick={() => setOpenCategory(null)}>Close</Button>
                </div>
                <DateFilterPanel
                  value={localFilters[openCategory as 'created' | 'dueDate' | 'updated']}
                  onChange={(v) => handleDateFilterChange(openCategory as 'created' | 'dueDate' | 'updated', v)}
                  kind={openCategory as 'created' | 'dueDate' | 'updated'}
                />
              </div>
            )}

            {openCategory === 'parent' && (
              <div className="p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">Parent = (equals)</span>
                  <Button variant="ghost" size="sm" className="h-6 px-2" onClick={() => setOpenCategory(null)}>Close</Button>
                </div>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input
                    placeholder="Search Parent"
                    value={searchTerms.parent}
                    onChange={(e) => setSearchTerms(prev => ({ ...prev, parent: e.target.value }))}
                    className="pl-10 bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400 w-full rounded-md h-9 text-sm"
                  />
                </div>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {/* No parent option */}
                  <div
                    className={`flex items-start space-x-3 p-2 rounded-md cursor-pointer transition-colors ${
                      localFilters.parent.includes('NO_PARENT') 
                        ? 'bg-blue-50 border border-blue-200' 
                        : 'hover:bg-gray-50'
                    }`}
                    onClick={() => handleArrayFilterToggle('parent', 'NO_PARENT')}
                  >
                    <Checkbox checked={localFilters.parent.includes('NO_PARENT')} className="data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600 data-[state=checked]:text-white" />
                    <div>
                      <div className="text-sm font-medium text-gray-900">No parent</div>
                    </div>
                  </div>

                  {parentCandidates
                    .filter(t => (t.title || '').toLowerCase().includes((searchTerms.parent || '').toLowerCase()))
                    .map(t => (
                    <div
                      key={t.id}
                      className={`flex items-start space-x-3 p-2 rounded-md cursor-pointer transition-colors ${
                        localFilters.parent.includes(t.id)
                          ? 'bg-blue-50 border border-blue-200'
                          : 'hover:bg-gray-50'
                      }`}
                      onClick={() => handleArrayFilterToggle('parent', t.id)}
                    >
                      <Checkbox checked={localFilters.parent.includes(t.id)} className="data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600 data-[state=checked]:text-white" />
                      <div>
                        <div className="text-sm font-medium text-gray-900">{t.title}</div>
                        <div className="text-xs text-gray-500">{t.id}</div>
                      </div>
                    </div>
                  ))}
                  <div className="text-right text-xs text-gray-500 pt-1">{parentCandidates.length} of {parentCandidates.length}</div>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-gray-200 bg-white">
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-500">8 of 8</span>
              {getActiveFilterCount() > 0 && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={handleClearAll}
                  className="text-xs text-gray-600 hover:text-gray-900 h-6 px-2"
                >
                  Clear all
                </Button>
              )}
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
};

export default SummaryFilterModal;
