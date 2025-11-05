import { Project, Board, UIState } from './types';
import { initialJiraState } from './ini-jira-state';

// Initial UIState
export const initialUIState: UIState = {
  // Sidebar state
  sidebarCollapsed: false,
  
  // Modal states
  modals: {
    createTicket: false,
    editTicket: false,
    createSprint: false,
    createProject: false,
    deleteProject: false,
    settings: false,
    addPeople: false,
    createTeam: false,
    deleteTeam: false,
    createForm: false,
    editForm: false,
    deleteForm: false,
    deactivateForm: false,
    cloneTicket: false,
    deleteTicket: false,
    archiveTicket: false,
    startSprint: false,
    completeSprint: false,
    editSprint: false,
    deleteSprint: false,
    timeTracking: false,
    createPage: false,
    linkPage: false,
    viewPage: false,
  },
  // Pending context
  pendingDeleteProjectId: null,
  pendingAddPeopleProjectId: null,
  
  // UI preferences
  preferences: {
    theme: 'dark',
    compactMode: false,
    showSubtasks: true,
    defaultView: 'board',
    showAssignee: true,
    showPriority: true,
    showStoryPoints: true,
    showDueDate: true,
    showLabels: true,
    showReporter: true,
    showTimeTracking: true,
  },
  
  // Search and filter UI state
  search: {
    searchQuery: '',
    searchDropdownOpen: false,
    recentlyViewed: [], // Start with empty recently viewed items
    recentProjects: [], // Start with empty recent projects
    filters: {
      selectedStatuses: [],
      selectedAssignees: [],
      selectedProjects: [],
      selectedLabels: [],
    },
  },
  
  // Current selections - UI State
  currentProject: initialJiraState.projects[0], // Set first project as current
  currentBoard: initialJiraState.boards[0], // Set first board as current
  selectedTicket: null,
  currentTicketForPage: null,
  createTicketInitialDueDate: null,
  selectedProjectForAddPeople: null,
  
  // Custom navigation tabs per project
  customNavTabs: {},
  
  // Filters - UI State
  filters: {
    selectedStatuses: [],
    selectedPriorities: [],
    selectedTypes: [],
    selectedAssignees: [],
    selectedProjects: [],
    selectedLabels: [],
    selectedEpics: [],
  },
  
  // Calendar filters - UI State
  calendarFilters: {
    selectedAssignee: 'all',
    selectedType: 'all',
    selectedStatus: 'all',
    searchTerm: '',
  },
  epicPanelVisible: false,
  
  // Loading states
  loading: {
    global: false,
    tickets: false,
    projects: false,
    sprints: false,
  },
  
  // Error states
  errors: {
    global: null,
    tickets: null,
    projects: null,
    sprints: null,
  },
  
  // Toast state
  toasts: [],

  // Form builder state
  formBuilder: {
    isOpen: false,
    currentForm: null,
    selectedType: null,
    formFields: [],
    isDirty: false,
  },
}; 