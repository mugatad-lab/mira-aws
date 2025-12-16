import React from "react";

// Base types and utilities
export type ID = string;
export type Timestamp = string; // ISO 8601 format
export type ColorHex = `#${string}`;
export type FileSize = `${number}${"B" | "KB" | "MB" | "GB"}`;

// Access Control Types
export interface AccessCheckResult {
  hasAccess: boolean;
  userRole?: UserRole;
  reason?: string;
  needsAutoAssignment?: boolean;
}

// Enums with better organization
export enum TicketPriority {
  Critical = "critical",
  High = "high",
  Medium = "medium",
  Low = "low",
  Lowest = "lowest",
}

export enum SprintStatus {
  Completed = "completed",
  InProgress = "in-progress",
  Deleted = "deleted",
  Upcoming = "upcoming",
}

export enum UserRole {
  Admin = "admin",
  Member = "member",
  Viewer = "viewer",
}

export enum TicketType {
  Task = "task",
  Bug = "bug",
  Story = "story",
  Epic = "epic",
  Subtask = "subtask",
  Request = "request",
  Feature = "feature",
}

export enum StatusCategory {
  Todo = "todo",
  Bugs = "bugs",
  // InProgress = "in-progress",
  // Done = "done",
  Testing = "testing",

  Backlog = "backlog",
  Selected = "selected",
  InProgress = "in-progress",
  InReview = "in-review",
  Done = "done",
  Blocked = "blocked",
}

export enum IssueLinkType {
  Blocks = "blocks",
  IsBlockedBy = "isBlockedBy",
  RelatesTo = "relatesTo",
  Duplicates = "duplicates",
  Clones = "clones",
  IsClonedBy = "isClonedBy",
}

export enum HistoryAction {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  MOVE = "move",
  COMMENT = "comment",
  ASSIGN = "assign",
  UNASSIGN = "unassign",
  CHANGE_STATUS = "change_status",
  ADD_LABEL = "add_label",
  REMOVE_LABEL = "remove_label",
  ATTACH_FILE = "attach_file",
  REMOVE_FILE = "remove_file",
  REMOVE_TEAM = "remove_team",
  CREATE_TEAM = "create_team",
  ADD_MEMBER = "add_member",
  REMOVE_MEMBER = "remove_member",
  CREATE_PROJECT = "create_project",
  DELETE_PROJECT = "delete_project",
  RENAME_PROJECT_NAME = "rename_project_name",
  // Additional actions for comprehensive ticket tracking
  ARCHIVE = "archive",
  RESTORE = "restore",
  CHANGE_PRIORITY = "change_priority",
  CHANGE_TYPE = "change_type",
  SET_DUE_DATE = "set_due_date",
  REMOVE_DUE_DATE = "remove_due_date",
  SET_START_DATE = "set_start_date",
  REMOVE_START_DATE = "remove_start_date",
  ADD_SUBTASK = "add_subtask",
  REMOVE_SUBTASK = "remove_subtask",
  LINK_WORK_ITEM = "link_work_item",
  UNLINK_WORK_ITEM = "unlink_work_item",
  CHANGE_PARENT = "change_parent",
  REMOVE_PARENT = "remove_parent",
  ADD_TO_SPRINT = "add_to_sprint",
  REMOVE_FROM_SPRINT = "remove_from_sprint",
  SET_EPIC = "set_epic",
  REMOVE_EPIC = "remove_epic",
  EDIT_COMMENT = "edit_comment",
  DELETE_COMMENT = "delete_comment",
  LOG_WORK = "log_work",
  CREATE_FORM = "create_form",
  DELETE_FORM = "delete_form",
  ACTIVATE_FORM = "activate_form",
  DEACTIVATE_FORM = "deactivate_form",
  UPDATE_FORM = "update_form",
}

// Base interface for entities with common fields
export interface BaseEntity {
  id: ID;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// Users
export interface User extends BaseEntity {
  name: string;
  display_name: string;
  email: string;
  avatar: string;
  initials: string;
  role: UserRole;
  isActive: boolean;
  lastLoginAt?: Timestamp;
}

// Labels & Statuses
export interface Label extends BaseEntity {
  name: string;
  color?: ColorHex;
  description?: string;
  isDefault?: boolean;
}

// Forms
export interface FormField {
  id: ID;
  label: string;
  description: string;
  required: boolean;
  type: string; // field type (text, dropdown, date, etc.)
  options?: string[]; // for dropdown/select fields
  placeholder?: string;
  validation?: {
    minLength?: number;
    maxLength?: number;
    pattern?: string;
    min?: number;
    max?: number;
  };
  order: number; // for field ordering
  isCustom: boolean; // whether this is a custom created field
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Form extends BaseEntity {
  name: string;
  description?: string;
  type: TicketType;
  project: Project;
  fields: FormField[];
  isActive: boolean;
  submissionCount: number;
}

// Custom fields that can be reused across forms
export interface CustomField extends BaseEntity {
  label: string;
  description: string;
  type: string; // dropdown, text, date, etc.
  options?: string[]; // for dropdown fields
  project: Project; // which project this custom field belongs to
  validation?: {
    minLength?: number;
    maxLength?: number;
    pattern?: string;
    min?: number;
    max?: number;
  };
  isGlobal: boolean; // whether this field can be used across all projects
}

// Pages
export enum PageStatus {
  Draft = "draft",
  Published = "published",
  Archived = "archived",
}

export interface Page extends BaseEntity {
  title: string;
  content: string;
  status: PageStatus;
  author: User;
  projectId: string;
  parent?: Page;
  children?: Page[];
  template?: string;
  lastEditedBy?: User;
  lastEditedAt?: Timestamp;
  isStarred?: boolean;
  viewCount?: number;
  mentions?: User[];
  tags?: string[];
}

// Form Field Types for UI
export interface FieldTypeOption {
  type: string;
  label: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
}

export interface CreateFieldTypeOption {
  type: string;
  label: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
}

// Form Field Data - These will be imported from form-builder.tsx
// Note: Icons will need to be imported where these are used
export const FIELD_TYPES: Omit<FieldTypeOption, "icon">[] = [
  { type: "text", label: "Assignee" },
  { type: "file", label: "Attachment" },
  { type: "textarea", label: "Description" },
  { type: "date", label: "Due date" },
  { type: "text", label: "Labels" },
  { type: "text", label: "Parent" },
  { type: "select", label: "Priority" },
  { type: "text", label: "Sprint" },
  { type: "date", label: "Start date" },
  { type: "number", label: "Story point estimate" },
  { type: "text", label: "Team" },
].sort((a, b) => a.label.localeCompare(b.label));

export const CREATE_FIELD_TYPES: Omit<CreateFieldTypeOption, "icon">[] = [
  { type: "text", label: "Short text" },
  { type: "textarea", label: "Paragraph" },
  { type: "timestamp", label: "Timestamp" },
  { type: "dropdown", label: "Dropdown" },
  { type: "date", label: "Date" },
  { type: "number", label: "Number" },
  { type: "labels", label: "Labels" },
];

// Ticket type options with display properties
export interface TicketTypeOption {
  value: TicketType;
  label: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  color: string;
}

export const TICKET_TYPE_OPTIONS: Omit<TicketTypeOption, "icon">[] = [
  { value: TicketType.Epic, label: "Epic", color: "text-purple-600" },
  { value: TicketType.Task, label: "Task", color: "text-blue-600" },
  { value: TicketType.Story, label: "Story", color: "text-green-600" },
  { value: TicketType.Bug, label: "Bug", color: "text-red-600" },
  { value: TicketType.Subtask, label: "Subtask", color: "text-green-600" },
  { value: TicketType.Request, label: "Request", color: "text-orange-600" },
  { value: TicketType.Feature, label: "Feature", color: "text-indigo-600" },
];

export interface Status extends BaseEntity {
  name: string;
  category: StatusCategory;
  color?: ColorHex;
  order?: number;
  isDefault?: boolean;
}

/**
 * API Response Types for Statuses
 */

// Status item from API
export interface StatusResponse {
  id: number;
  name: string;
  category: StatusCategory;
  color: string | null;
  order: number | null;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

// List response
export interface StatusListResponse {
  statuses: StatusResponse[];
  total: number;
}

/**
 * Request body for creating a status
 */
export interface CreateStatusRequest {
  name: string;
  category: StatusCategory;
  color?: ColorHex;
  order?: number;
}

/**
 * Request body for updating a status
 */
export interface UpdateStatusRequest {
  statusId: string;
  name?: string;
  category?: StatusCategory;
  color?: ColorHex;
  order?: number;
}

/**
 * Response from updating a status
 */
export interface UpdateStatusResponse {
  id: number;
  name: string;
  category?: StatusCategory;
  color?: string;
  order?: number;
  updatedAt: string;
}

// Projects
export interface Project extends BaseEntity {
  name: string;
  key: string;
  description?: string;
  members: User[];
  boards: Board[];
  sprints: Sprint[];
  isActive: boolean;
  lead: User;
  iconUrl?: string; // Optional project avatar/icon URL (can be data URL)
  access?: "private" | "limited" | "open";
  category?: string; // Project category (e.g., "software", "business", "marketing")
}

// Epics are first-class work containers, separate from labels
export interface Epic extends BaseEntity {
  name: string;
  projectId: string;
  description?: string;
  timeSpent?: number; // in minutes
  timeEstimate?: number; // in minutes
  tickets: string[]; // Array of ticket IDs
  startDate?: Timestamp; // Optional start date
  dueDate?: Timestamp; // Optional due date
  assignee?: User;
  reporter?: User;
  priority?: TicketPriority;
  labels?: Label[];
  team?: Team;
  attachments?: Attachment[];
  webLinks?: WebLink[];
}

// Boards
export interface Board extends BaseEntity {
  name: string;
  projectId: ID;
  description?: string;
  activeSprints: Sprint[];
  type?: string;
  boardColumns: BoardColumn[];
}

export interface BoardColumn extends BaseEntity {
  name: string;
  type: string;
  color?: string;
  order?: number;
  isDefault?: boolean;
}

// Backlogs
export interface Backlog extends BaseEntity {
  name: string;
  projectId: ID;
  tickets: Ticket[];
}

// Sprints
export interface Sprint extends BaseEntity {
  name: string;
  goal?: string;
  startDate: Timestamp;
  endDate: Timestamp;
  boardId: string;
  tickets: Ticket[];
  status: SprintStatus;
}

// Web Links
export interface WebLink extends BaseEntity {
  url: string;
  description: string;
  ticketId: string;
}

// Tickets
export interface Ticket extends BaseEntity {
  title: string;
  description?: string;
  type: TicketType;
  status: StatusCategory;
  priority: TicketPriority;
  assignee?: User;
  reporter?: User;
  labels?: Label[];
  epicId?: string; // optional epic association
  parentId?: string;
  subtasks?: string[];
  teams?: string[];
  storyPoints?: number;
  story_points?: number;
  dueDate?: Timestamp;
  startDate?: Timestamp;
  boardId: string;
  sprintId?: string;
  projectId: string;
  timeSpent?: number; // in minutes
  timeEstimate?: number; // in minutes
  isArchived: boolean;
  attachments?: Attachment[];
  linkedWorkItems?: IssueLink[];
  restrictsTo?: UserRole[];
  color?: ColorHex;
  watchers?: User[];
  votes?: Vote[]; // Array of votes cast on this ticket
  comments?: Comment[];
  webLinks?: WebLink[];
  linkedPages?: Page[]; // Array of linked pages
}

// Teams
export interface Team extends BaseEntity {
  name: string;
  description?: string;
  members?: User[];
  projects?: Project[];
  tickets?: Ticket[];
}

// Issue Links
export interface IssueLink extends BaseEntity {
  sourceTicketId: ID;
  targetTicketId: ID;
  type: IssueLinkType;
  comment?: string;
}

// Comments
export interface Comment extends BaseEntity {
  author: User;
  content: string;
  editedAt?: Timestamp;
  editedBy?: User;
  parent?: Comment;
  ticketId: string;
  isEdited: boolean;
  isDeleted: boolean;
  attachments?: Attachment[];
}

// Votes
export interface Vote extends BaseEntity {
  user: User;
  ticketId: string;
}

// Attachments
export interface Attachment extends BaseEntity {
  name: string;
  size: FileSize;
  type: string;
  url: string;
  uploader: User;
  ticket: Ticket;
  thumbnailUrl?: string;
}

// History Items
export interface HistoryItem extends BaseEntity {
  author: User;
  action: HistoryAction;
  field?: string;
  oldValue?: string;
  newValue?: string;
  ticket?: Ticket | Epic;
  form?: Form;
  project?: Project;
}

// Work Log Items
export interface WorkLogItem extends BaseEntity {
  author: User;
  timeSpent: string;
  timeRemaining?: string;
  dateStarted?: Date;
  workDescription?: string;
  ticket: Ticket | Epic;
}

// Search result types - used in global search
export interface SearchResult {
  id: string;
  type: "ticket" | "project" | "user" | "comment" | "team" | "epic";
  title: string;
  subtitle?: string;
  description?: string;
  entity: Ticket | Project | User | Comment | Team | Epic;
  matchedFields: string[];
}

/**
 * Backend search result item structure
 */
export interface SearchResultItem {
  id: string;
  type: "ticket" | "project" | "user" | "team" | "epic";
  title: string;
  description?: string;
  url?: string;
}

/**
 * Backend search response structure
 */
export interface SearchResponse {
  query: string;
  results: SearchResultItem[];
  total: number;
}

/**
 * Search parameters
 */
export interface SearchParams {
  query: string;
  types?: string[];
  limit?: number;
  /** Comma-separated project IDs to filter entities within specific projects */
  projectIds?: number[];
  /** Epoch timestamp - return entities updated after this time */
  updatedSince?: number;
  /** Filter tickets by assignee (ticket-only filter) */
  assigneeId?: number;
  /** Filter tickets by reporter (ticket-only filter) */
  reporterId?: number;
  /** Filter tickets by status value (ticket-only filter) */
  status?: string;
  /** Label IDs to filter tickets (ticket-only filter) */
  labelIds?: number[];
}

// Request/Response Types - Only keeping the ones that are actually used
export interface CreateTicketRequest {
  title: string;
  description?: string;
  priority: TicketPriority;
  assignee?: User; // Full object instead of assigneeId
  reporter?: User; // Full object for reporter
  type: TicketType;
  status?: StatusCategory; // Optional initial status
  project_id: number; // Project ID instead of full object
  board_id: number; // Board ID instead of full object
  sprint_id?: number; // Sprint ID instead of full object
  parent_id?: string; // Parent ID instead of full object
  story_points?: number;
  due_date?: Timestamp;
  start_date?: Timestamp; // Optional start date
  labels?: Label[]; // Full objects instead of labelIds
  teams?: string[]; // Full objects for teams
  attachments?: File[]; // Support for file attachments
  customFieldValues?: Record<string, any>; // Store values for custom form fields
  summary?: string;
}

export interface CreateTeamRequest {
  name: string;
  description?: string;
  memberIds?: string[];
  projectIds?: string[];
}

export interface UpdateTeamRequest {
  name?: string;
  description?: string;
}

export interface CreateUserRequest {
  name: string;
  display_name: string;
  email: string;
  role?: string;
  avatar?: string;
}

export interface UpdateUserRequest {
  name?: string;
  role?: string;
  isActive?: boolean;
}

export interface CreateBoardRequest {
  name: string;
  projectId: string;
  description?: string;
  type?: string;
}

export interface UpdateBoardRequest {
  name?: string;
  description?: string;
}

export interface CreateBoardColumnRequest {
  name: string;
  type: string;
  order?: number;
  color?: string;
  isDefault?: boolean;
}

// Default colors for initial 4 board columns
export const DEFAULT_BOARD_COLUMN_COLORS = [
  "#6B7280", // Gray - for backlog/todo
  "#3B82F6", // Blue - for in-progress
  "#F59E0B", // Amber - for review/testing
  "#10B981", // Green - for done
] as const;

export interface UpdateBoardColumnRequest {
  name?: string;
  type?: string;
  color?: string;
  order?: number;
  isDefault?: boolean;
}

export interface CreateCommentRequest {
  content: string;
  parentId?: string | null;
  author_id: string;
}

export interface UpdateCommentRequest {
  content: string;
  edited_by_id: string
}

// App State Types
export interface UIState {
  // Sidebar state
  sidebarCollapsed: boolean;

  // Modal states
  modals: {
    createTicket: boolean;
    editTicket: boolean;
    createSprint: boolean;
    createProject: boolean;
    deleteProject: boolean;
    settings: boolean;
    addPeople: boolean;
    createTeam: boolean;
    deleteTeam: boolean;
    createForm: boolean;
    editForm: boolean;
    deleteForm: boolean;
    deactivateForm: boolean;
    cloneTicket: boolean;
    deleteTicket: boolean;
    archiveTicket: boolean;
    startSprint: boolean;
    completeSprint: boolean;
    editSprint: boolean;
    deleteSprint: boolean;
    timeTracking: boolean;
    createPage: boolean;
    linkPage: boolean;
    viewPage: boolean;
  };

  // Pending entity identifiers for modals that need context
  pendingDeleteProjectId: string | null;
  pendingAddPeopleProjectId: string | null;

  // Toast state
  toasts: Array<{
    id: string;
    title?: React.ReactNode;
    description?: React.ReactNode;
    action?: React.ReactElement;
    open: boolean;
    variant?: "default" | "destructive";
    onOpenChange?: (open: boolean) => void;
  }>;

  // UI preferences
  preferences: {
    theme: "light" | "dark";
    compactMode: boolean;
    showSubtasks: boolean;
    defaultView: "board" | "backlog" | "calendar";
    showAssignee: boolean;
    showPriority: boolean;
    showStoryPoints: boolean;
    showDueDate: boolean;
    showLabels: boolean;
    showReporter: boolean;
    showTimeTracking: boolean;
  };

  // Search and filter UI state
  search: {
    searchQuery: string;
    searchDropdownOpen: boolean;
    recentlyViewed: SearchResult[]; // Recently viewed/clicked items (max 5)
    recentProjects: Project[]; // Recently navigated to projects (max 5)
    filters: {
      selectedStatuses: string[];
      selectedAssignees: string[];
      selectedProjects: string[];
      selectedLabels: string[];
    };
  };

  // Current selections - UI State
  currentProject: Project | null;
  currentBoard: Board | null;
  selectedTicket: Ticket | null;
  currentTicketForPage: string | null; // Ticket ID for page creation context
  createTicketInitialDueDate: Date | null; // Initial due date for create ticket modal
  selectedProjectForAddPeople: Project | null; // Project selected for add people modal

  // Custom navigation tabs per project
  customNavTabs: Record<string, string[]>;

  // Filters - UI State
  filters: {
    selectedStatuses: string[];
    selectedPriorities: string[];
    selectedTypes: string[];
    selectedAssignees: string[];
    selectedProjects: string[];
    selectedLabels: string[];
    // Epic filtering; items are epic label names; include 'NO_EPIC' sentinel for tickets without epic
    selectedEpics?: string[];
  };

  // Calendar filters - UI State
  calendarFilters: {
    selectedAssignee: string;
    selectedType: string;
    selectedStatus: string;
    searchTerm: string;
  };

  // Backlog-specific UI toggles
  epicPanelVisible?: boolean;

  // Access Control State
  accessControl?: {
    accessCheckResults?: Record<string, AccessCheckResult>; // projectId -> access result
    lastAccessCheck?: string; // timestamp
  };

  // Loading states
  loading: {
    global: boolean;
    tickets: boolean;
    projects: boolean;
    sprints: boolean;
  };

  // Error states
  errors: {
    global: string | null;
    tickets: string | null;
    projects: string | null;
    sprints: string | null;
  };

  // Form builder state
  formBuilder: {
    isOpen: boolean;
    currentForm: Form | null;
    selectedType: string | null;
    formFields: FormField[];
    isDirty: boolean;
  };
}

export interface JiraState {
  // Entities - Data State
  tickets: Ticket[];
  comments: Comment[];
  projects: Project[];
  users: User[];
  boards: Board[];
  sprints: Sprint[];
  backlogs: Backlog[];
  labels: Label[];
  statuses: Status[];
  teams: Team[];
  history: HistoryItem[];
  workLogs: WorkLogItem[];
  forms: Form[];
  pages: Page[]; // Project pages
  customFields: CustomField[]; // Project-specific and global custom fields
  availableFieldTypes: Omit<FieldTypeOption, "icon">[]; // Available field types for forms
  epics?: Epic[]; // Optional array of epics
  currentUser: User; // Current logged-in user
}

export interface AppState {
  uiState: UIState;
  jiraState: JiraState;
}

export type AppAction =
  // UI Actions - Sidebar
  | { type: "TOGGLE_SIDEBAR" }
  | { type: "SET_SIDEBAR_COLLAPSED"; payload: boolean }

  // UI Actions - Modals
  | {
      type: "SET_MODAL_OPEN";
      payload: { modal: keyof UIState["modals"]; isOpen: boolean };
    }
  | { type: "SET_CREATE_TICKET_INITIAL_DUE_DATE"; payload: Date | null }
  | { type: "SET_PENDING_DELETE_PROJECT_ID"; payload: string | null }
  | { type: "SET_PENDING_ADD_PEOPLE_PROJECT_ID"; payload: string | null }
  | { type: "CLOSE_ALL_MODALS" }

  // UI Actions - Current selections
  | { type: "SET_CURRENT_PROJECT"; payload: Project | null }
  | { type: "SET_ADD_PEOPLE_PROJECT"; payload: Project | null }
  | { type: "SET_CURRENT_BOARD"; payload: Board | null }
  | { type: "SET_SELECTED_TICKET"; payload: Ticket | null }

  // UI Actions - Filters
  | { type: "SET_SELECTED_STATUSES"; payload: string[] }
  | { type: "SET_SELECTED_PRIORITIES"; payload: string[] }
  | { type: "SET_SELECTED_TYPES"; payload: string[] }
  | { type: "SET_SELECTED_ASSIGNEES"; payload: string[] }
  | { type: "SET_SELECTED_PROJECTS"; payload: string[] }
  | { type: "SET_SELECTED_LABELS"; payload: string[] }
  | { type: "SET_SELECTED_EPICS"; payload: string[] }
  | { type: "CLEAR_ALL_FILTERS" }
  | { type: "SET_EPIC_PANEL_VISIBLE"; payload: boolean }

  // UI Actions - Calendar Filters
  | { type: "SET_CALENDAR_ASSIGNEE"; payload: string }
  | { type: "SET_CALENDAR_TYPE"; payload: string }
  | { type: "SET_CALENDAR_STATUS"; payload: string }
  | { type: "SET_CALENDAR_SEARCH"; payload: string }
  | { type: "CLEAR_CALENDAR_FILTERS" }

  // UI Actions - Preferences
  | { type: "SET_THEME"; payload: "light" | "dark" }
  | { type: "SET_COMPACT_MODE"; payload: boolean }
  | { type: "SET_SHOW_SUBTASKS"; payload: boolean }
  | { type: "SET_DEFAULT_VIEW"; payload: "board" | "backlog" | "calendar" }
  | { type: "SET_SHOW_ASSIGNEE"; payload: boolean }
  | { type: "SET_SHOW_PRIORITY"; payload: boolean }
  | { type: "SET_SHOW_STORY_POINTS"; payload: boolean }
  | { type: "SET_SHOW_DUE_DATE"; payload: boolean }
  | { type: "SET_SHOW_LABELS"; payload: boolean }
  | { type: "SET_SHOW_REPORTER"; payload: boolean }
  | { type: "SET_SHOW_TIME_TRACKING"; payload: boolean }

  // UI Actions - Search
  | { type: "SET_SEARCH_QUERY"; payload: string }
  | { type: "SET_SEARCH_DROPDOWN_OPEN"; payload: boolean }

  // UI Actions - Search Filters (separate from board filters)
  | { type: "SET_SEARCH_SELECTED_STATUSES"; payload: string[] }
  | { type: "SET_SEARCH_SELECTED_ASSIGNEES"; payload: string[] }
  | { type: "SET_SEARCH_SELECTED_PROJECTS"; payload: string[] }
  | { type: "SET_SEARCH_SELECTED_LABELS"; payload: string[] }
  | { type: "CLEAR_SEARCH_FILTERS" }
  | { type: "ADD_TO_RECENTLY_VIEWED"; payload: SearchResult }
  | { type: "CLEAR_RECENTLY_VIEWED" }
  | { type: "ADD_TO_RECENT_PROJECTS"; payload: Project }
  | { type: "CLEAR_RECENT_PROJECTS" }

  // UI Actions - Loading
  | { type: "SET_GLOBAL_LOADING"; payload: boolean }
  | { type: "SET_TICKETS_LOADING"; payload: boolean }
  | { type: "SET_PROJECTS_LOADING"; payload: boolean }
  | { type: "SET_SPRINTS_LOADING"; payload: boolean }

  // UI Actions - Errors
  | { type: "SET_GLOBAL_ERROR"; payload: string | null }
  | { type: "SET_TICKETS_ERROR"; payload: string | null }
  | { type: "SET_PROJECTS_ERROR"; payload: string | null }
  | { type: "SET_SPRINTS_ERROR"; payload: string | null }
  | { type: "CLEAR_ALL_ERRORS" }

  // UI Actions - Toasts
  | {
      type: "ADD_TOAST";
      payload: {
        id: string;
        title?: React.ReactNode;
        description?: React.ReactNode;
        action?: React.ReactElement;
        open: boolean;
        variant?: "default" | "destructive";
        onOpenChange?: (open: boolean) => void;
      };
    }
  | {
      type: "UPDATE_TOAST";
      payload: {
        id: string;
        title?: React.ReactNode;
        description?: React.ReactNode;
        action?: React.ReactElement;
        open?: boolean;
        variant?: "default" | "destructive";
        onOpenChange?: (open: boolean) => void;
      };
    }
  | { type: "DISMISS_TOAST"; payload?: string }
  | { type: "REMOVE_TOAST"; payload?: string }

  // UI Actions - Navigation Tabs
  | { type: "ADD_NAV_TAB"; payload: { projectId: string; label: string } }
  | { type: "REMOVE_NAV_TAB"; payload: { projectId: string; label: string } }

  // UI Actions - Access Control
  | {
      type: "SET_USER_ROLE_FOR_PROJECT";
      payload: { projectId: string; role: UserRole };
    }
  | {
      type: "SET_ACCESS_CHECK_RESULT";
      payload: { projectId: string; result: AccessCheckResult };
    }
  | { type: "CLEAR_ACCESS_CHECK_RESULTS" }

  // Jira Actions - Tickets
  | { type: "SET_TICKETS"; payload: Ticket[] }
  | { type: "ADD_TICKET"; payload: Ticket }
  | { type: "UPDATE_TICKET"; payload: Ticket }
  | { type: "DELETE_TICKET"; payload: string }
  | {
      type: "CREATE_TICKET";
      payload: {
        title: string;
        description?: string;
        type: TicketType;
        status?: StatusCategory;
        priority: TicketPriority;
        assignee?: User;
        reporter: User;
        projectId: string;
        boardId: string;
        sprintId?: string;
        parentId?: string;
        storyPoints?: number;
        dueDate?: Timestamp;
        startDate?: Timestamp;
        labels?: Label[];
      };
    }
  | {
      type: "MOVE_TICKET_TO_SPRINT";
      payload: { ticketId: string; sprintId: string };
    }
  | {
      type: "CHANGE_TICKET_STATUS";
      payload: { ticketId: string; status: StatusCategory };
    }
  | { type: "ASSIGN_TICKET"; payload: { ticketId: string; assignee: User } }
  | { type: "UNASSIGN_TICKET"; payload: { ticketId: string } }
  | { type: "ADD_LABEL_TO_TICKET"; payload: { ticketId: string; label: Label } }
  | {
      type: "REMOVE_LABEL_FROM_TICKET";
      payload: { ticketId: string; labelId: string };
    }
  | {
      type: "ADD_WEB_LINK_TO_TICKET";
      payload: { ticketId: string; webLink: WebLink };
    }
  | {
      type: "REMOVE_WEB_LINK_FROM_TICKET";
      payload: { ticketId: string; webLinkId: string };
    }
  | { type: "ADD_WATCHER_TO_TICKET"; payload: { ticketId: string; user: User } }
  | {
      type: "REMOVE_WATCHER_FROM_TICKET";
      payload: { ticketId: string; userId: string };
    }

  // Jira Actions - Votes
  | { type: "ADD_VOTE_TO_TICKET"; payload: { ticketId: string; user: User } }
  | {
      type: "REMOVE_VOTE_FROM_TICKET";
      payload: { ticketId: string; userId: string };
    }

  // Jira Actions - Comments
  | { type: "SET_COMMENTS"; payload: Comment[] }
  | { type: "ADD_COMMENT"; payload: Comment }
  | { type: "UPDATE_COMMENT"; payload: Comment }
  | { type: "DELETE_COMMENT"; payload: string }
  | { type: "DELETE_COMMENTS_BY_TICKET"; payload: string }
  | {
      type: "CREATE_COMMENT";
      payload: {
        ticket_id: string;
        comment: CreateCommentRequest;
      };
    }
  | {
      type: "EDIT_COMMENT";
      payload: { commentId: string; content: string; editedBy: User };
    }
  | { type: "SOFT_DELETE_COMMENT"; payload: string }

  // Jira Actions - Projects
  | { type: "SET_PROJECTS"; payload: Project[] }
  | { type: "ADD_PROJECT"; payload: Project }
  | { type: "UPDATE_PROJECT"; payload: Project }
  | { type: "DELETE_PROJECT"; payload: string }
  | {
      type: "CREATE_PROJECT";
      payload: {
        name: string;
        key: string;
        description?: string;
        category?: string;
        lead: User;
        members?: User[];
      };
    }
  | {
      type: "ADD_MEMBER_TO_PROJECT";
      payload: { projectId: string; member: User };
    }
  | {
      type: "REMOVE_MEMBER_FROM_PROJECT";
      payload: { projectId: string; memberId: string };
    }

  // Access Control Actions
  | {
      type: "CHECK_PROJECT_ACCESS";
      payload: { projectId: string; userId: string };
    }
  | {
      type: "AUTO_ASSIGN_USER_TO_PROJECT";
      payload: { projectId: string; user: User; role: UserRole };
    }
  | {
      type: "UPDATE_USER_ROLE_IN_PROJECT";
      payload: { projectId: string; userId: string; newRole: UserRole };
    }
  | {
      type: "UPDATE_PROJECT_ACCESS_LEVEL";
      payload: {
        projectId: string;
        accessLevel: "private" | "limited" | "open";
      };
    }

  // Jira Actions - Users
  | { type: "SET_USERS"; payload: User[] }
  | { type: "ADD_USER"; payload: User }
  | { type: "UPDATE_USER"; payload: User }
  | { type: "DELETE_USER"; payload: string }

  // Jira Actions - Boards
  | { type: "SET_BOARDS"; payload: Board[] }
  | { type: "ADD_BOARD"; payload: Board }
  | { type: "UPDATE_BOARD"; payload: Board }
  | { type: "DELETE_BOARD"; payload: string }
  | {
      type: "CREATE_BOARD";
      payload: {
        name: string;
        project: Project;
        description?: string;
        type?: string;
      };
    }
  | {
      type: "ADD_BOARD_COLUMN";
      payload: { boardId: string; column: BoardColumn };
    }
  | {
      type: "CREATE_BOARD_COLUMN";
      payload: {
        boardId: string;
        name: string;
        type: string;
        id?: string;
        order?: number;
        color?: string;
        isDefault?: boolean;
        createdAt?: string;
        updatedAt?: string;
      };
    }
  | {
      type: "DELETE_BOARD_COLUMN";
      payload: { boardId: string; columnId: string };
    }
  | {
      type: "UPDATE_BOARD_COLUMN";
      payload: {
        boardId: string;
        columnId: string;
        updates: Partial<BoardColumn>;
      };
    }

  // Jira Actions - Sprints
  | { type: "SET_SPRINTS"; payload: Sprint[] }
  | { type: "ADD_SPRINT"; payload: Sprint }
  | { type: "UPDATE_SPRINT"; payload: Sprint }
  | { type: "DELETE_SPRINT"; payload: string }
  | {
      type: "CREATE_SPRINT";
      payload: {
        name: string;
        goal?: string;
        startDate: Timestamp;
        endDate: Timestamp;
        board: Board;
      };
    }
  | { type: "START_SPRINT"; payload: string }
  | { type: "COMPLETE_SPRINT"; payload: string }
  | {
      type: "ADD_TICKET_TO_SPRINT";
      payload: { sprintId: string; ticket: Ticket };
    }
  | {
      type: "REMOVE_TICKET_FROM_SPRINT";
      payload: { sprintId: string; ticketId: string };
    }

  // Jira Actions - Backlogs
  | { type: "SET_BACKLOGS"; payload: Backlog[] }
  | { type: "ADD_BACKLOG"; payload: Backlog }
  | { type: "UPDATE_BACKLOG"; payload: Backlog }
  | { type: "DELETE_BACKLOG"; payload: string }
  | { type: "CREATE_BACKLOG"; payload: { name: string; project: Project } }
  | {
      type: "ADD_TICKET_TO_BACKLOG";
      payload: { backlogId: string; ticket: Ticket };
    }
  | {
      type: "REMOVE_TICKET_FROM_BACKLOG";
      payload: { backlogId: string; ticketId: string };
    }

  // Jira Actions - Labels
  | { type: "SET_LABELS"; payload: Label[] }
  | { type: "ADD_LABEL"; payload: Label }
  | { type: "UPDATE_LABEL"; payload: Label }
  | { type: "DELETE_LABEL"; payload: string }
  | {
      type: "CREATE_LABEL";
      payload: {
        name: string;
        color?: ColorHex;
        description?: string;
        isDefault?: boolean;
      };
    }

  // Jira Actions - Statuses
  | { type: "SET_STATUSES"; payload: Status[] }
  | { type: "ADD_STATUS"; payload: Status }
  | { type: "UPDATE_STATUS"; payload: Status }
  | { type: "DELETE_STATUS"; payload: string }
  | {
      type: "CREATE_STATUS";
      payload: {
        name: string;
        category: StatusCategory;
        color?: ColorHex;
        order?: number;
        isDefault?: boolean;
      };
    }

  // Jira Actions - Teams
  | { type: "SET_TEAMS"; payload: Team[] }
  | { type: "ADD_TEAM"; payload: Team }
  | { type: "UPDATE_TEAM"; payload: Team }
  | { type: "DELETE_TEAM"; payload: string }
  | {
      type: "CREATE_TEAM";
      payload: {
        name: string;
        description?: string;
        members?: User[];
        projects?: Project[];
      };
    }
  | { type: "ADD_MEMBER_TO_TEAM"; payload: { teamId: string; member: User } }
  | {
      type: "REMOVE_MEMBER_FROM_TEAM";
      payload: { teamId: string; memberId: string };
    }
  | {
      type: "ADD_PROJECT_TO_TEAM";
      payload: { teamId: string; project: Project };
    }
  | {
      type: "REMOVE_PROJECT_FROM_TEAM";
      payload: { teamId: string; projectId: string };
    }

  // Jira Actions - Attachments
  | { type: "SET_ATTACHMENTS"; payload: Attachment[] }
  | { type: "ADD_ATTACHMENT"; payload: Attachment }
  | { type: "UPDATE_ATTACHMENT"; payload: Attachment }
  | { type: "DELETE_ATTACHMENT"; payload: string }
  | { type: "DELETE_ATTACHMENTS_BY_TICKET"; payload: string }
  | {
      type: "CREATE_ATTACHMENT";
      payload: {
        name: string;
        size: FileSize;
        type: string;
        url: string;
        uploader: User;
        ticket: Ticket;
        thumbnailUrl?: string;
      };
    }

  // Jira Actions - Linked Work Items
  | {
      type: "UPDATE_LINKED_WORK_ITEMS";
      payload: { ticketId: string; linkedWorkItems: IssueLink[] };
    }
  | {
      type: "ADD_LINKED_WORK_ITEM";
      payload: { ticketId: string; linkedWorkItem: IssueLink };
    }
  | {
      type: "ADD_MULTIPLE_LINKED_WORK_ITEMS";
      payload: { ticketId: string; linkedWorkItems: IssueLink[] };
    }
  | {
      type: "REMOVE_LINKED_WORK_ITEM";
      payload: { ticketId: string; linkedWorkItemId: string };
    }
  | {
      type: "SET_LINKED_WORK_ITEMS";
      payload: { ticketId: string; linkedWorkItems: IssueLink[] };
    }

  // Jira Actions - History
  | { type: "SET_HISTORY"; payload: HistoryItem[] }
  | { type: "ADD_HISTORY"; payload: HistoryItem }
  | { type: "UPDATE_HISTORY"; payload: HistoryItem }
  | { type: "DELETE_HISTORY"; payload: string }
  | { type: "DELETE_HISTORY_BY_TICKET"; payload: string }
  | {
      type: "ADD_HISTORY_ITEM";
      payload: {
        author: User;
        action: HistoryAction;
        field?: string;
        oldValue?: string;
        newValue?: string;
        ticket: Ticket | Epic;
      };
    }

  // Jira Actions - Work Logs
  | {
      type: "ADD_WORK_LOG";
      payload: Omit<WorkLogItem, "id" | "createdAt" | "updatedAt">;
    }
  | { type: "UPDATE_WORK_LOG"; payload: WorkLogItem }
  | { type: "DELETE_WORK_LOG"; payload: string }

  // Jira Actions - Forms
  | { type: "SET_FORMS"; payload: Form[] }
  | { type: "ADD_FORM"; payload: Form }
  | { type: "UPDATE_FORM"; payload: Form }
  | { type: "DELETE_FORM"; payload: string }
  | { type: "DEACTIVATE_FORM"; payload: string }
  | { type: "ACTIVATE_FORM"; payload: string }
  | {
      type: "CREATE_FORM";
      payload: {
        id?: string;
        name: string;
        description?: string;
        type: TicketType;
        project: Project;
        fields: FormField[];
      };
    }

  // UI Actions - Form Builder
  | { type: "OPEN_FORM_BUILDER"; payload?: { form?: Form; type?: TicketType } }
  | { type: "CLOSE_FORM_BUILDER" }
  | { type: "SET_FORM_BUILDER_TYPE"; payload: TicketType }
  | { type: "SET_FORM_BUILDER_CURRENT_FORM"; payload: Form | null }
  | { type: "ADD_FORM_FIELD"; payload: FormField }
  | { type: "UPDATE_FORM_FIELD"; payload: FormField }
  | { type: "REMOVE_FORM_FIELD"; payload: string }
  | { type: "REORDER_FORM_FIELDS"; payload: FormField[] }
  | { type: "SET_FORM_BUILDER_DIRTY"; payload: boolean }
  | { type: "CLEAR_FORM_FIELDS" }
  | { type: "LOAD_FORM_FIELDS"; payload: FormField[] }

  // Custom Field Management
  | { type: "CREATE_CUSTOM_FIELD"; payload: CustomField }
  | { type: "UPDATE_CUSTOM_FIELD"; payload: CustomField }
  | { type: "DELETE_CUSTOM_FIELD"; payload: string }
  | { type: "GET_PROJECT_CUSTOM_FIELDS"; payload: string }
  | { type: "ADD_AVAILABLE_FIELD_TYPE"; payload: Omit<FieldTypeOption, "icon"> }

  // Jira Actions - Users
  | { type: "SET_USERS"; payload: User[] }
  | { type: "ADD_USER"; payload: User }
  | { type: "UPDATE_USER"; payload: User }
  | { type: "DELETE_USER"; payload: string }
  | {
      type: "CREATE_USER";
      payload: {
        name: string;
        email: string;
        role?: string;
        avatar?: string;
      };
    }

  // Jira Actions - Epics
  | { type: "SET_EPICS"; payload: Epic[] }
  | { type: "ADD_EPIC"; payload: Epic }
  | { type: "UPDATE_EPIC"; payload: Epic }
  | { type: "DELETE_EPIC"; payload: string }
  | {
      type: "CREATE_EPIC";
      payload: { name: string; projectId: string; reporter?: User };
    }
  | {
      type: "ASSIGN_TICKET_TO_EPIC";
      payload: { ticketId: string; epicId: string };
    }
  | { type: "REMOVE_TICKET_FROM_EPIC"; payload: { ticketId: string } }
  // Page Actions
  | { type: "SET_PAGES"; payload: Page[] }
  | { type: "ADD_PAGE"; payload: Page }
  | { type: "UPDATE_PAGE"; payload: Page }
  | { type: "DELETE_PAGE"; payload: string }
  | {
      type: "CREATE_PAGE";
      payload: {
        title: string;
        content: string;
        status?: PageStatus;
        author: User;
        project: Project;
        template?: string;
        parent?: Page;
      };
    }
  | { type: "PUBLISH_PAGE"; payload: string }
  | { type: "ARCHIVE_PAGE"; payload: string }
  | {
      type: "LINK_PAGE_TO_TICKET";
      payload: { ticketId: string; pageId: string };
    }
  | {
      type: "UNLINK_PAGE_FROM_TICKET";
      payload: { ticketId: string; pageId: string };
    }
  | { type: "SET_CURRENT_TICKET_FOR_PAGE"; payload: string | null }

  // Global Actions - State Management
  | { type: "RESET_STATE" }
  | { type: "SYNC_STATE"; payload: AppState };
