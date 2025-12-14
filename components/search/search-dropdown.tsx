"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";

import { Search, X, MoreHorizontal } from "lucide-react";
import {
  type Ticket,
  type Project,
  type User,
  type Board,
  StatusCategory,
  type Comment,
  type Team,
  type Epic,
} from "@/hooks/types";
import { useAppState } from "@/hooks/use-app-state";
import {
  MIN_SEARCH_TEXT_QUERY_LENGTH,
  useSearchQuery,
} from "@/hooks/apis/search/queries";
import { SearchResultItem } from "@/hooks/apis/search/search";

// Search result types
export interface SearchResult {
  id: string;
  type: "ticket" | "project" | "user" | "comment" | "team" | "epic";
  title: string;
  subtitle?: string;
  description?: string;
  entity: Ticket | Project | User | Comment | Team | Epic;
  matchedFields: string[];
}

interface SearchDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onTicketSelect: (ticket: Ticket) => void;
  onEntitySelect?: (result: SearchResult) => void;
}

const timeFilters = [
  "Any time",
  "Today",
  "Yesterday",
  "Past 7 days",
  "Past 30 days",
  "Past year",
];

// Dynamic status filters will be generated inside the component

const navigationItems = ["Boards", "Projects", "Filters", "Plans", "People"];

export default function SearchDropdown({
  isOpen,
  onClose,
  searchQuery,
  onSearchChange,
  onTicketSelect,
  onEntitySelect,
}: SearchDropdownProps) {
  const { state, dispatch } = useAppState();

  // Get all entities from global state
  const tickets = state.jiraState.tickets;
  const projects = state.jiraState.projects;
  const users = state.jiraState.users;
  const comments = state.jiraState.comments;
  const teams = state.jiraState.teams;
  const epics = state.jiraState.epics || [];
  const [selectedTimeFilter, setSelectedTimeFilter] = useState("Any time");
  const [reportedByMe, setReportedByMe] = useState(false);
  const modalRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);

  // Get board columns for dynamic status options
  const currentBoard = state.jiraState.boards[0]; // or get the current project's board
  const boardColumns = currentBoard?.boardColumns || [];

  // Helper function to convert board column type to display name
  const getStatusDisplayName = (status: string): string => {
    const customColumn = boardColumns.find((col) => col.type === status);
    if (customColumn) {
      return customColumn.name;
    }
    // Fallback to hardcoded text
    switch (status) {
      case "in-progress":
        return "In Progress";
      case "todo":
        return "To Do";
      case "testing":
        return "Testing";
      case "bugs":
        return "Bugs";
      case "done":
        return "Done";
      default:
        return status;
    }
  };

  // Create dynamic status filters and mapping
  const statusFilters =
    boardColumns.length > 0
      ? boardColumns.map((column) => getStatusDisplayName(column.type))
      : ["To Do", "In Progress", "Done", "Testing", "Bugs"];

  // Create dynamic mapping between display names and actual status values
  const statusDisplayToEnum: Record<string, StatusCategory> =
    boardColumns.length > 0
      ? boardColumns.reduce((acc, column) => {
          const displayName = getStatusDisplayName(column.type);
          acc[displayName] = column.type as StatusCategory;
          return acc;
        }, {} as Record<string, StatusCategory>)
      : {
          "To Do": StatusCategory.Todo,
          "In Progress": StatusCategory.InProgress,
          Done: StatusCategory.Done,
          Testing: StatusCategory.Testing,
          Bugs: StatusCategory.Bugs,
        };

  // Get recently viewed items from state
  const recentlyViewedItems = state.uiState.search.recentlyViewed;
  const recentProjects = state.uiState.search.recentProjects;
  const boards = state.jiraState.boards;

  // Filter assignees to only show users who are members of existing projects
  const assignees = state.jiraState.users.filter((user) =>
    projects.some((project) =>
      project.members.some((member) => member.id === user.id)
    )
  );

  const labels = state.jiraState.labels;

  // Debounced search query for API calls
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState(searchQuery);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 300); // 300ms debounce

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Use API search query
  const {
    data: searchResponse,
    isLoading: isSearchLoading,
    error: searchError,
  } = useSearchQuery(
    {
      query: debouncedSearchQuery,
      limit: 50, // Get more results for filtering
    },
    debouncedSearchQuery.trim().length >= MIN_SEARCH_TEXT_QUERY_LENGTH // Only search if query is at least 1 characters
  );

  // Transform API search results to frontend SearchResult format
  const transformSearchResult = (
    item: SearchResultItem
  ): SearchResult | null => {
    // Try to find the entity in local state by id
    let entity: Ticket | Project | User | Comment | Team | Epic | null = null;
    let subtitle: string | undefined;
    let matchedFields: string[] = ["title"]; // Default matched field

    // Extract ID from backend format (e.g., "TICKET-123" or "USR-456")
    // Ideally we should not have to do this since we control the backend format
    const idParts = item.id.split("-");
    const numericId = idParts.length > 1 ? idParts[1] : item.id;

    switch (item.type) {
      case "ticket":
        entity =
          (tickets.find((t) => t.id === item.id || t.id === numericId) as
            | Ticket
            | undefined) || null;
        if (entity) {
          subtitle = (entity as Ticket).assignee?.name;
          matchedFields = ["title", "description"];
        }
        break;
      case "project":
        entity =
          (projects.find((p) => p.id === item.id || p.id === numericId) as
            | Project
            | undefined) || null;
        if (entity) {
          subtitle = `${(entity as Project).key || ""} • ${
            (entity as Project).members?.length || 0
          } members`;
          matchedFields = ["name", "description"];
        }
        break;
      case "user":
        entity =
          (users.find((u) => u.id === item.id || u.id === numericId) as
            | User
            | undefined) || null;
        if (entity) {
          subtitle = (entity as User).email;
          matchedFields = ["name", "email"];
        }
        break;
      case "team":
        entity =
          (teams.find((t) => t.id === item.id || t.id === numericId) as
            | Team
            | undefined) || null;
        if (entity) {
          subtitle = `${(entity as Team).members?.length || 0} members`;
          matchedFields = ["name", "description"];
        }
        break;
      case "epic":
        entity =
          (epics.find((e) => e.id === item.id || e.id === numericId) as
            | Epic
            | undefined) || null;
        if (entity) {
          subtitle = `${(entity as Epic).tickets?.length || 0} tickets`;
          matchedFields = ["name", "description"];
        }
        break;
    }

    // If we couldn't find the entity, create a minimal result
    // Note: entity is required in SearchResult, so we'll create a placeholder
    if (!entity) {
      // Create a minimal entity based on type
      const minimalEntity = {
        id: item.id,
        ...(item.type === "ticket" && {
          title: item.title,
          description: item.description,
        }),
        ...(item.type === "project" && {
          name: item.title,
          description: item.description,
        }),
        ...(item.type === "user" && {
          name: item.title,
          email: item.description,
        }),
        ...(item.type === "team" && {
          name: item.title,
          description: item.description,
        }),
        ...(item.type === "epic" && {
          name: item.title,
          description: item.description,
        }),
      } as any;

      return {
        id: item.id,
        type:
          item.type === "ticket"
            ? "ticket"
            : item.type === "project"
            ? "project"
            : item.type === "user"
            ? "user"
            : item.type === "team"
            ? "team"
            : "epic",
        title: item.title,
        subtitle: item.description || subtitle,
        description: item.description,
        entity: minimalEntity,
        matchedFields,
      };
    }

    return {
      id: item.id,
      type:
        item.type === "ticket"
          ? "ticket"
          : item.type === "project"
          ? "project"
          : item.type === "user"
          ? "user"
          : item.type === "team"
          ? "team"
          : "epic",
      title: item.title,
      subtitle,
      description: item.description,
      entity: entity as Ticket | Project | User | Comment | Team | Epic,
      matchedFields,
    };
  };

  // Get comprehensive search results from API
  const allSearchResults = useMemo(() => {
    // If query is too short, return empty array
    if (debouncedSearchQuery.trim().length < MIN_SEARCH_TEXT_QUERY_LENGTH)
      return [];

    // If no search response yet, return empty array
    if (!searchResponse?.results) return [];

    return searchResponse.results
      .map(transformSearchResult)
      .filter((result): result is SearchResult => result !== null);
  }, [
    searchResponse,
    tickets,
    projects,
    users,
    teams,
    epics,
    debouncedSearchQuery,
  ]);

  // Use search-specific filters (not board filters)
  const selectedProjects = state.uiState.search.filters.selectedProjects;
  const selectedAssignees = state.uiState.search.filters.selectedAssignees;
  const selectedStatuses = state.uiState.search.filters.selectedStatuses;
  const selectedLabels = state.uiState.search.filters.selectedLabels;

  // Handlers for filter changes
  const handleProjectFilterChange = (projectId: string, checked: boolean) => {
    const updatedProjects = checked
      ? [...selectedProjects, projectId]
      : selectedProjects.filter((id) => id !== projectId);
    dispatch({
      type: "SET_SEARCH_SELECTED_PROJECTS",
      payload: updatedProjects,
    });
  };

  const handleAssigneeFilterChange = (assigneeId: string, checked: boolean) => {
    const updatedAssignees = checked
      ? [...selectedAssignees, assigneeId]
      : selectedAssignees.filter((id) => id !== assigneeId);
    dispatch({
      type: "SET_SEARCH_SELECTED_ASSIGNEES",
      payload: updatedAssignees,
    });
  };

  const handleStatusFilterChange = (status: string, checked: boolean) => {
    const updatedStatuses = checked
      ? [...selectedStatuses, status]
      : selectedStatuses.filter((s) => s !== status);
    dispatch({
      type: "SET_SEARCH_SELECTED_STATUSES",
      payload: updatedStatuses,
    });
  };

  const handleLabelFilterChange = (labelName: string, checked: boolean) => {
    const updatedLabels = checked
      ? [...selectedLabels, labelName]
      : selectedLabels.filter((l) => l !== labelName);
    dispatch({ type: "SET_SEARCH_SELECTED_LABELS", payload: updatedLabels });
  };

  // Handle keyboard shortcuts
  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      onClose();
    } else if (e.key === "Enter" && allSearchResults.length > 0) {
      // Select the first search result on Enter
      const firstResult = allSearchResults[0];
      if (firstResult.type === "ticket") {
        onTicketSelect(firstResult.entity as Ticket);
      } else if (onEntitySelect) {
        onEntitySelect(firstResult);
      }
    }
  };

  // Handle entity selection
  const handleEntitySelect = (result: SearchResult) => {
    if (result.type === "ticket") {
      onTicketSelect(result.entity as Ticket);
    } else if (onEntitySelect) {
      onEntitySelect(result);
    }
    onClose();
  };

  // Clear all search filters (not board filters)
  const clearAllFilters = () => {
    dispatch({ type: "CLEAR_SEARCH_FILTERS" });
    setReportedByMe(false);
    setSelectedTimeFilter("Any time");
  };

  // Only show actually recent projects, not static boards
  const recentBoardsProjects = recentProjects.map((project) => ({
    ...project,
    type: "project" as const,
  }));

  // Check if any filters are active (excluding search)
  const hasActiveFilters =
    selectedTimeFilter !== "Any time" ||
    selectedStatuses.length > 0 ||
    selectedAssignees.length > 0 ||
    selectedProjects.length > 0 ||
    selectedLabels.length > 0 ||
    reportedByMe;

  // Filter ticket results from comprehensive search
  const ticketResults = allSearchResults
    .filter((result) => result.type === "ticket")
    .map((result) => result.entity as Ticket);

  // Helper function to check if a date falls within the time filter range
  const isWithinTimeFilter = (
    ticketDate: string,
    timeFilter: string
  ): boolean => {
    const now = new Date();
    const ticketDateTime = new Date(ticketDate);

    // If the ticket date is invalid, exclude it from time-based filtering
    if (isNaN(ticketDateTime.getTime())) {
      return timeFilter === "Any time";
    }

    switch (timeFilter) {
      case "Any time":
        return true;

      case "Today":
        const startOfToday = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate()
        );
        return ticketDateTime >= startOfToday;

      case "Yesterday":
        const startOfYesterday = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate() - 1
        );
        const startOfToday2 = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate()
        );
        return (
          ticketDateTime >= startOfYesterday && ticketDateTime < startOfToday2
        );

      case "Past 7 days":
        const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        return ticketDateTime >= sevenDaysAgo;

      case "Past 30 days":
        const thirtyDaysAgo = new Date(
          now.getTime() - 30 * 24 * 60 * 60 * 1000
        );
        return ticketDateTime >= thirtyDaysAgo;

      case "Past year":
        const oneYearAgo = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
        return ticketDateTime >= oneYearAgo;

      default:
        return true;
    }
  };

  // Apply filters to search results
  const applyFilters = (searchResults: SearchResult[]): SearchResult[] => {
    if (!hasActiveFilters) return searchResults;

    return searchResults.filter((result) => {
      // Apply time filter to all entities that have updatedAt
      if (selectedTimeFilter !== "Any time") {
        let entityUpdatedAt: string | undefined;

        switch (result.type) {
          case "ticket":
            entityUpdatedAt = (result.entity as Ticket).updatedAt;
            break;
          case "project":
            entityUpdatedAt = (result.entity as Project).updatedAt;
            break;
          case "user":
            entityUpdatedAt = (result.entity as User).updatedAt;
            break;
          case "comment":
            entityUpdatedAt = (result.entity as Comment).updatedAt;
            break;
          case "team":
            entityUpdatedAt = (result.entity as Team).updatedAt;
            break;
          case "epic":
            entityUpdatedAt = (result.entity as Epic).updatedAt;
            break;
        }

        if (
          entityUpdatedAt &&
          !isWithinTimeFilter(entityUpdatedAt, selectedTimeFilter)
        ) {
          return false;
        }
      }

      // Apply project filter
      if (selectedProjects.length > 0) {
        let entityProjectId: string | undefined;

        switch (result.type) {
          case "ticket":
            entityProjectId = (result.entity as Ticket).projectId;
            break;
          case "project":
            entityProjectId = (result.entity as Project).id;
            break;
          case "comment":
            // Find the project through the ticket
            const comment = result.entity as Comment;
            const parentTicket = tickets.find((t) => t.id === comment.ticketId);
            entityProjectId = parentTicket?.projectId;
            break;
          case "epic":
            entityProjectId = (result.entity as Epic).projectId;
            break;
          case "user":
          case "team":
            // For users and teams, check if they're members of the selected projects
            const entity = result.entity as User | Team;
            const isInSelectedProject = selectedProjects.some((projectId) => {
              const project = projects.find((p) => p.id === projectId);
              if (!project) return false;

              if (result.type === "user") {
                return project.members.some(
                  (member) => member.id === entity.id
                );
              } else {
                const team = entity as Team;
                return team.projects?.some(
                  (teamProject) => teamProject.id === projectId
                );
              }
            });
            if (!isInSelectedProject) return false;
            break;
        }

        if (
          result.type !== "user" &&
          result.type !== "team" &&
          (!entityProjectId || !selectedProjects.includes(entityProjectId))
        ) {
          return false;
        }
      }

      // Apply assignee filter (for tickets and users)
      if (selectedAssignees.length > 0) {
        switch (result.type) {
          case "ticket":
            const ticket = result.entity as Ticket;
            if (
              !ticket.assignee ||
              !selectedAssignees.includes(ticket.assignee.id)
            )
              return false;
            break;
          case "user":
            const user = result.entity as User;
            if (!selectedAssignees.includes(user.id)) return false;
            break;
          case "comment":
            const comment = result.entity as Comment;
            if (!selectedAssignees.includes(comment.author.id)) return false;
            break;
          case "epic":
            const epic = result.entity as Epic;
            if (!epic.assignee || !selectedAssignees.includes(epic.assignee.id))
              return false;
            break;
          default:
            // For other types, let them pass through if assignee filter is active
            break;
        }
      }

      // Apply status filter (only for tickets)
      if (selectedStatuses.length > 0 && result.type === "ticket") {
        const ticket = result.entity as Ticket;
        const selectedStatusEnums = selectedStatuses
          .map((displayName) => statusDisplayToEnum[displayName])
          .filter(Boolean);
        if (!selectedStatusEnums.includes(ticket.status)) return false;
      }

      // Apply reporter filter (for tickets, comments, and epics)
      if (reportedByMe && state.jiraState.users.length > 0) {
        const currentUser = state.jiraState.users[0];

        switch (result.type) {
          case "ticket":
            const ticket = result.entity as Ticket;
            if (ticket.reporter?.id !== currentUser.id) return false;
            break;
          case "comment":
            const comment = result.entity as Comment;
            if (comment.author.id !== currentUser.id) return false;
            break;
          case "epic":
            const epic = result.entity as Epic;
            if (epic.reporter?.id !== currentUser.id) return false;
            break;
          case "user":
            const user = result.entity as User;
            if (user.id !== currentUser.id) return false;
            break;
          default:
            // For other types, let them pass through
            break;
        }
      }

      // Apply labels filter (for tickets and epics)
      if (selectedLabels.length > 0) {
        switch (result.type) {
          case "ticket":
            const ticket = result.entity as Ticket;
            if (
              !ticket.labels ||
              !ticket.labels.some((label) =>
                selectedLabels.includes(label.name)
              )
            )
              return false;
            break;
          case "epic":
            const epic = result.entity as Epic;
            if (
              !epic.labels ||
              !epic.labels.some((label) => selectedLabels.includes(label.name))
            )
              return false;
            break;
          default:
            // For other types that don't have labels, let them pass through
            break;
        }
      }

      return true;
    });
  };

  const finalSearchResults = applyFilters(allSearchResults);

  // Keep a stable ref to onClose to avoid re-running effects on every render
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onCloseRef.current();
      }
    };

    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
      document.body.style.overflow = "hidden";
    }

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        modalRef.current &&
        !modalRef.current.contains(event.target as Node)
      ) {
        onCloseRef.current();
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  // Icon helper for entity types
  const getEntityTypeIcon = (result: SearchResult) => {
    switch (result.type) {
      case "ticket":
        const ticket = result.entity as Ticket;
        return getTicketTypeIcon(ticket.type);
      case "project":
        return (
          <div className="w-4 h-4 bg-purple-600 rounded-[3px] flex items-center justify-center text-xs">
            📁
          </div>
        );
      case "user":
        return (
          <div className="w-4 h-4 bg-blue-500 rounded-[3px] flex items-center justify-center text-xs">
            👤
          </div>
        );
      case "comment":
        return (
          <div className="w-4 h-4 bg-green-500 rounded-[3px] flex items-center justify-center text-xs">
            💬
          </div>
        );
      case "team":
        return (
          <div className="w-4 h-4 bg-orange-500 rounded-[3px] flex items-center justify-center text-xs">
            👥
          </div>
        );
      case "epic":
        return (
          <div className="w-4 h-4 bg-indigo-600 rounded-[3px] flex items-center justify-center text-xs">
            🎯
          </div>
        );
      default:
        return (
          <div className="w-4 h-4 bg-gray-600 rounded-[3px] flex items-center justify-center text-xs">
            📋
          </div>
        );
    }
  };

  const getTicketTypeIcon = (type: string, icon?: string, color?: string) => {
    if (icon && color) {
      return (
        <div
          className={`w-4 h-4 ${color} rounded-[3px] flex items-center justify-center text-xs`}
        >
          {icon}
        </div>
      );
    }

    switch (type) {
      case "bug":
        return (
          <div className="w-4 h-4 bg-red-600 rounded-[3px] flex items-center justify-center text-xs">
            🐛
          </div>
        );
      case "story":
        return (
          <div className="w-4 h-4 bg-green-600 rounded-[3px] flex items-center justify-center text-xs">
            📖
          </div>
        );
      case "task":
        return (
          <div className="w-4 h-4 bg-blue-600 rounded-[3px] flex items-center justify-center text-xs">
            ✓
          </div>
        );
      default:
        return (
          <div className="w-4 h-4 bg-gray-600 rounded-[3px] flex items-center justify-center text-xs">
            📋
          </div>
        );
    }
  };

  const getTypeIcon = getTicketTypeIcon; // For backward compatibility

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 px-4 sm:px-0">
      <div
        ref={modalRef}
        className="bg-white rounded-lg shadow-lg border border-gray-200 w-full max-w-[800px] sm:w-[800px] overflow-hidden sm:ml-8"
      >
        {/* Top Header - Tabs */}
        <div className="border-b border-gray-200 px-4 sm:px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex space-x-4 sm:space-x-8">
              {["Current"].map((tab) => (
                <button
                  key={tab}
                  className={`pb-2 px-1 text-sm font-medium transition-colors ${
                    tab === "Jira"
                      ? "text-blue-600 border-b-2 border-blue-600"
                      : "text-gray-600"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main Content Area - Left and Right */}
        <div className="flex flex-1 max-h-[calc(80vh-140px)]">
          {/* Left Side - Search Results or Recently Viewed */}
          <div className="flex-1 p-4 sm:p-6 overflow-y-auto bg-white">
            {/* Show search results if there's a search query or active filters */}
            {searchQuery.trim().length > 0 || hasActiveFilters ? (
              <div className="mb-8">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    {searchQuery.trim().length > 0
                      ? "Search Results"
                      : "Filtered Results"}{" "}
                    ({finalSearchResults.length})
                    {hasActiveFilters &&
                      allSearchResults.length !== finalSearchResults.length && (
                        <span className="text-blue-600 ml-2">
                          •{" "}
                          {allSearchResults.length - finalSearchResults.length}{" "}
                          filtered out
                        </span>
                      )}
                  </h3>
                  {hasActiveFilters && (
                    <div className="flex items-center space-x-1">
                      <span className="text-xs text-blue-600">Filtered</span>
                      <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                    </div>
                  )}
                </div>

                {/* Active filters summary */}
                {hasActiveFilters && (
                  <div className="mb-3 p-2 bg-blue-50 rounded-md">
                    <div className="flex flex-wrap gap-1 text-xs">
                      {selectedTimeFilter !== "Any time" && (
                        <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded">
                          Time: {selectedTimeFilter}
                        </span>
                      )}
                      {selectedProjects.length > 0 && (
                        <span className="px-2 py-1 bg-purple-100 text-purple-800 rounded">
                          Projects: {selectedProjects.length}
                        </span>
                      )}
                      {selectedAssignees.length > 0 && (
                        <span className="px-2 py-1 bg-green-100 text-green-800 rounded">
                          Assignees: {selectedAssignees.length}
                        </span>
                      )}
                      {selectedStatuses.length > 0 && (
                        <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded">
                          Statuses: {selectedStatuses.length}
                        </span>
                      )}
                      {selectedLabels.length > 0 && (
                        <span className="px-2 py-1 bg-orange-100 text-orange-800 rounded">
                          Labels: {selectedLabels.length}
                        </span>
                      )}
                      {reportedByMe && (
                        <span className="px-2 py-1 bg-pink-100 text-pink-800 rounded">
                          Reported by me
                        </span>
                      )}
                    </div>
                  </div>
                )}
                <div className="space-y-3">
                  {isSearchLoading &&
                  debouncedSearchQuery.trim().length >=
                    MIN_SEARCH_TEXT_QUERY_LENGTH ? (
                    <div className="text-center py-8">
                      <p className="text-gray-500">Searching...</p>
                    </div>
                  ) : searchError ? (
                    <div className="text-center py-8">
                      <p className="text-red-500">
                        Error searching. Please try again.
                      </p>
                    </div>
                  ) : finalSearchResults.length > 0 ? (
                    finalSearchResults.slice(0, 20).map((result) => (
                      <div
                        key={`${result.type}-${result.id}`}
                        className="flex items-start space-x-3 p-3 rounded-lg hover:bg-gray-50 cursor-pointer group border border-gray-100"
                        onClick={() => handleEntitySelect(result)}
                      >
                        <div className="flex-shrink-0">
                          {getEntityTypeIcon(result)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-2 mb-1">
                            <span className="text-sm font-medium text-blue-600 group-hover:text-blue-700">
                              {result.title}
                            </span>
                            <span className="px-2 py-1 text-xs rounded-full bg-gray-100 text-gray-700 capitalize">
                              {result.type}
                            </span>
                          </div>
                          {result.subtitle && (
                            <p className="text-xs text-gray-600 mb-1">
                              {result.subtitle}
                            </p>
                          )}
                          {result.description && (
                            <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                              {result.description}
                            </p>
                          )}
                          {result.matchedFields.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              {result.matchedFields.slice(0, 3).map((field) => (
                                <span
                                  key={field}
                                  className="px-1.5 py-0.5 text-xs bg-blue-50 text-blue-700 rounded"
                                >
                                  {field}
                                </span>
                              ))}
                              {result.matchedFields.length > 3 && (
                                <span className="px-1.5 py-0.5 text-xs bg-gray-50 text-gray-600 rounded">
                                  +{result.matchedFields.length - 3} more
                                </span>
                              )}
                            </div>
                          )}
                          {/* Special UI for ticket results */}
                          {result.type === "ticket" &&
                            (() => {
                              const ticket = result.entity as Ticket;
                              return (
                                <div className="flex items-center space-x-3 mt-2 text-xs text-gray-500">
                                  {ticket.assignee && (
                                    <div className="flex items-center space-x-1">
                                      <span>Assignee:</span>
                                      <span className="font-medium">
                                        {ticket.assignee.name}
                                      </span>
                                    </div>
                                  )}
                                  {ticket.priority &&
                                    ticket.priority !== "Medium" && (
                                      <div className="flex items-center space-x-1">
                                        <span>Priority:</span>
                                        <span
                                          className={`font-medium ${
                                            ticket.priority === "Highest" ||
                                            ticket.priority === "High"
                                              ? "text-red-600"
                                              : ticket.priority === "Low" ||
                                                ticket.priority === "Lowest"
                                              ? "text-blue-600"
                                              : "text-gray-600"
                                          }`}
                                        >
                                          {ticket.priority}
                                        </span>
                                      </div>
                                    )}
                                  <span
                                    className={`px-2 py-1 text-xs rounded-full ${
                                      ticket.status === "done"
                                        ? "bg-green-100 text-green-800"
                                        : ticket.status === "in-progress"
                                        ? "bg-blue-100 text-blue-800"
                                        : ticket.status === "testing"
                                        ? "bg-yellow-100 text-yellow-800"
                                        : ticket.status === "bugs"
                                        ? "bg-red-100 text-red-800"
                                        : "bg-gray-100 text-gray-800"
                                    }`}
                                  >
                                    {ticket.status
                                      .replace("-", " ")
                                      .replace(/\b\w/g, (l) => l.toUpperCase())}
                                  </span>
                                </div>
                              );
                            })()}
                        </div>
                      </div>
                    ))
                  ) : debouncedSearchQuery.trim().length >=
                    MIN_SEARCH_TEXT_QUERY_LENGTH ? (
                    <div className="text-center py-8">
                      <p className="text-gray-500">
                        No results found matching your search.
                      </p>
                      <p className="text-sm text-gray-400 mt-1">
                        Try adjusting your search terms or filters.
                      </p>
                    </div>
                  ) : null}
                </div>
                {finalSearchResults.length > 20 && (
                  <div className="mt-4 text-center">
                    <p className="text-sm text-gray-500">
                      Showing first 20 of {finalSearchResults.length} results
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <>
                {/* Search hint */}
                <div className="mb-6 p-4 bg-gray-50 border border-gray-200 rounded-lg">
                  <div className="flex items-center space-x-2 mb-2">
                    <Search className="w-4 h-4 text-gray-500" />
                    <p className="text-sm font-medium text-gray-700">
                      Search across everything
                    </p>
                  </div>
                  <p className="text-xs text-gray-600 mb-2">
                    Search tickets, projects, people, comments, teams, and epics
                    all at once.
                  </p>
                  <div className="grid grid-cols-2 gap-1 text-xs text-gray-500">
                    <div className="flex items-center space-x-1">
                      <span>🎫</span>
                      <span>Tickets & descriptions</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <span>📁</span>
                      <span>Projects & keys</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <span>👤</span>
                      <span>People & emails</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <span>💬</span>
                      <span>Comment content</span>
                    </div>
                  </div>
                  <div className="mt-2 text-xs text-gray-500">
                    <span className="font-medium">Tip:</span> Use multiple words
                    to narrow your search results.
                  </div>
                </div>

                {/* Recently Viewed */}
                <div className="mb-8">
                  <h3 className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-4">
                    Recently Viewed
                  </h3>
                  <div className="space-y-3">
                    {recentlyViewedItems.length > 0 ? (
                      recentlyViewedItems.map((result) => (
                        <div
                          key={`${result.type}-${result.id}`}
                          className="flex items-center space-x-3 p-2 rounded hover:bg-gray-50 cursor-pointer group"
                          onClick={() => handleEntitySelect(result)}
                        >
                          {getEntityTypeIcon(result)}
                          <span className="text-sm text-gray-900 group-hover:text-blue-600">
                            {result.title}
                          </span>
                        </div>
                      ))
                    ) : (
                      <div className="text-sm text-gray-500 p-2">
                        No recently viewed items
                      </div>
                    )}
                  </div>
                </div>

                {/* Recent Boards, Projects and Filters */}
                <div>
                  <h3 className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-4">
                    Recent Boards, Projects and Filters
                  </h3>
                  <div className="space-y-3">
                    {recentBoardsProjects.length > 0 ? (
                      recentBoardsProjects.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between p-2 rounded hover:bg-gray-50 cursor-pointer group"
                          onClick={() => {
                            if (item.type === "project") {
                              // Add to recent projects when clicked
                              dispatch({
                                type: "ADD_TO_RECENT_PROJECTS",
                                payload: item as Project,
                              });
                              // Navigate to project page
                              window.location.href = `/projects/${item.id}`;
                            }
                          }}
                        >
                          <div className="flex items-center space-x-3">
                            {getTypeIcon(item.type)}
                            <span className="text-sm text-gray-900 group-hover:text-blue-600">
                              {item.name}
                            </span>
                          </div>
                          {"key" in item && item.key && (
                            <span className="text-xs text-gray-400">
                              {item.key}
                            </span>
                          )}
                        </div>
                      ))
                    ) : (
                      <div className="text-sm text-gray-500 p-2">
                        No recent projects or boards
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Right Side - Filters */}
          <div className="hidden sm:block sm:w-80 bg-white p-4 sm:p-6 overflow-y-auto border-l border-gray-200">
            {/* Filter hint when searching */}
            {searchQuery.trim().length > 0 && (
              <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-blue-800 font-medium">
                      Refine Your Search
                    </p>
                    <p className="text-xs text-blue-600 mt-1">
                      Filters apply to all result types: tickets, projects,
                      users, comments, teams, and epics.
                    </p>
                  </div>
                  {(selectedStatuses.length > 0 ||
                    selectedAssignees.length > 0 ||
                    selectedLabels.length > 0 ||
                    selectedProjects.length > 0 ||
                    reportedByMe ||
                    selectedTimeFilter !== "Any time") && (
                    <button
                      onClick={clearAllFilters}
                      className="text-xs text-blue-600 hover:text-blue-800 underline"
                    >
                      Clear all
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Time Filters */}
            <div className="mb-6">
              <h3 className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-3">
                Last Updated
              </h3>
              <div className="flex flex-wrap gap-2">
                {timeFilters.map((filter) => (
                  <button
                    key={filter}
                    className={`px-3 py-1 text-xs rounded-full transition-colors ${
                      selectedTimeFilter === filter
                        ? "bg-blue-600 text-white"
                        : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                    }`}
                    onClick={() => setSelectedTimeFilter(filter)}
                  >
                    {filter}
                  </button>
                ))}
              </div>
            </div>

            {/* Filter by Project */}
            <div className="mb-6">
              <h3 className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-3">
                Filter by Project
              </h3>
              <p className="text-xs text-gray-500 mb-2">
                Shows tickets, comments, epics from selected projects, plus team
                members and project details.
              </p>
              <div className="space-y-2">
                {projects.slice(0, 5).map((project) => (
                  <div key={project.id} className="flex items-center space-x-3">
                    <Checkbox
                      checked={selectedProjects.includes(project.id)}
                      onCheckedChange={(checked) =>
                        handleProjectFilterChange(project.id, !!checked)
                      }
                      className="border-gray-400 rounded-[3px]"
                    />
                    {getTypeIcon("project")}
                    <span className="text-sm text-gray-900">
                      {project.name}
                    </span>
                  </div>
                ))}
              </div>
              {projects.length > 5 && (
                <button className="text-sm text-blue-600 hover:text-blue-700 mt-2">
                  Show more
                </button>
              )}
            </div>

            {/* Filter by Assignee */}
            <div className="mb-6">
              <h3 className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-3">
                Filter by Assignee
              </h3>
              <p className="text-xs text-gray-500 mb-2">
                Shows tickets and epics assigned to selected users, plus
                comments by those users.
              </p>
              <div className="space-y-2">
                {assignees.slice(0, 5).map((assignee) => (
                  <div
                    key={assignee.id}
                    className="flex items-center space-x-3"
                  >
                    <Checkbox
                      checked={selectedAssignees.includes(assignee.id)}
                      onCheckedChange={(checked) =>
                        handleAssigneeFilterChange(assignee.id, !!checked)
                      }
                      className="border-gray-400 rounded-[3px]"
                    />
                    <Avatar className="w-6 h-6 rounded-[3px]">
                      <AvatarFallback className="text-xs text-white bg-blue-500">
                        {assignee.initials}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-sm text-gray-900">
                      {assignee.name}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Filter by Reporter */}
            <div className="mb-6">
              <h3 className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-3">
                Filter by Reporter
              </h3>
              <div className="flex items-center space-x-3">
                <Checkbox
                  checked={reportedByMe}
                  onCheckedChange={(checked) => setReportedByMe(!!checked)}
                  className="border-gray-400 rounded-[3px]"
                />
                <span className="text-sm text-gray-900">Reported by me</span>
              </div>
            </div>

            {/* Filter by Status */}
            <div className="mb-6">
              <h3 className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-3">
                Filter by Status
              </h3>
              <p className="text-xs text-gray-500 mb-2">
                Only applies to tickets. Other result types will show regardless
                of status selection.
              </p>
              <div className="flex flex-wrap gap-2">
                {statusFilters.map((status) => (
                  <div key={status} className="flex items-center space-x-3">
                    <Checkbox
                      checked={selectedStatuses.includes(status)}
                      onCheckedChange={(checked) =>
                        handleStatusFilterChange(status, !!checked)
                      }
                      className="border-gray-400 rounded-[3px]"
                    />
                    <span className="text-sm text-gray-900">{status}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Filter by Label */}
            <div className="mb-6">
              <h3 className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-3">
                Filter by Label
              </h3>
              <div className="space-y-2">
                {labels.slice(0, 5).map((label) => (
                  <div key={label.id} className="flex items-center space-x-3">
                    <Checkbox
                      checked={selectedLabels.includes(label.name)}
                      onCheckedChange={(checked) =>
                        handleLabelFilterChange(label.name, !!checked)
                      }
                      className="border-gray-400 rounded-[3px]"
                    />
                    <span className="text-sm text-gray-900">{label.name}</span>
                  </div>
                ))}
                {labels.length === 0 && (
                  <div className="text-sm text-gray-500">
                    No labels available
                  </div>
                )}
              </div>
              {labels.length > 5 && (
                <button className="text-sm text-blue-600 hover:text-blue-700 mt-2">
                  Show more
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Section - Navigation and Search */}
        {/* <div className="border-t border-gray-200 px-6 py-4 bg-white"> */}
        {/* Go to all Navigation */}
        {/*<div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-6">
              <span className="text-sm text-gray-600">Go to all:</span>
              <div className="flex space-x-1">
                {navigationItems.map((item, index) => (
                  <button
                    key={item}
                    className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
                      index === 0 
                        ? 'bg-gray-200 text-gray-900' 
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center">
              <div className="w-px h-4 bg-gray-300 mx-4"></div>
              <button className="text-sm text-gray-600 hover:text-gray-900">
                Give feedback
              </button>
            </div> 
          </div>*/}

        {/* Search Bars */}
        {/* <div className="space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search tickets, IDs, or descriptions..."
                className="pl-10 pr-10 bg-white border-gray-200 text-sm focus:border-blue-300 focus:ring-1 focus:ring-blue-200 focus-visible:ring-1 focus-visible:ring-blue-200"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                onKeyDown={handleSearchKeyDown}
              />
              {searchQuery && (
                <button 
                  onClick={() => onSearchChange('')}
                  className="absolute right-8 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )} */}
        {/* <button className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600">
                <MoreHorizontal className="w-4 h-4 rotate-180" />
              </button> */}
        {/* </div> */}
        {/* <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search all apps"
                className="pl-10 bg-white border-gray-200 text-sm focus:border-gray-200 focus:ring-0 focus-visible:ring-0 focus-visible:ring-offset-0"
              />
              <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center space-x-2">
                <div className="flex items-center space-x-1">
                  <div className="w-5 h-5 bg-blue-600 rounded flex items-center justify-center">
                    <span className="text-white text-xs">✈</span>
                  </div>
                  <div className="w-5 h-5 bg-white border border-gray-300 rounded flex items-center justify-center">
                    <span className="text-green-500 text-xs font-bold">∞</span>
                  </div>
                  <div className="w-5 h-5 bg-gradient-to-br from-green-400 via-yellow-400 to-blue-500 rounded flex items-center justify-center">
                    <span className="text-white text-xs">G</span>
                  </div>
                  <div className="w-5 h-5 bg-white border border-gray-300 rounded flex items-center justify-center">
                    <span className="text-blue-500 text-xs font-bold">S</span>
                  </div>
                </div>
                <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">
                  + more
                </button>
                <button className="text-sm text-gray-600 hover:text-gray-900 font-medium">
                  Ctrl
                </button>
                <button className="text-gray-400 hover:text-gray-600">
                  <MoreHorizontal className="w-4 h-4 rotate-180" />
                </button>
              </div>
            </div> */}
        {/* </div>
        </div> */}
      </div>
    </div>
  );
}
