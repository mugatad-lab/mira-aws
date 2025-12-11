# Turing RL UI Gym - Jira Clone

A modern, Jira-like task management application built with Next.js 15, featuring a comprehensive state management system, automated verification framework, and beautiful UI components.

## 🚀 Current Status

- ✅ **TypeScript Compilation**: Clean (no errors)
- ✅ **Next.js Build**: Successful
- ✅ **Development Server**: Ready to run
- ⚠️ **Code Quality**: Multiple ESLint warnings (non-blocking)

## 🛠️ Tech Stack

- **Framework**: Next.js 15.2.4
- **Language**: TypeScript 5
- **UI Library**: React 19
- **Styling**: Tailwind CSS + shadcn/ui components
- **State Management**: Custom Redux-like state management
- **Package Manager**: npm

## 🚦 Getting Started

### Prerequisites

- Node.js 18+
- npm (comes with Node.js)

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd turing-rl-ui-gym-jira

# Install dependencies
npm install

# Start development server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) with your browser to see the result.

### Available Scripts

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm start            # Start production server
npm run lint         # Run ESLint
```

## 🏗️ AppState Architecture

### How AppState Works

The application uses a centralized state management system with Redux-like patterns:

```typescript
interface AppState {
  uiState: UIState;    // UI-related state (modals, filters, preferences)
  jiraState: JiraState; // Data state (tickets, projects, users, etc.)
}
```

**Key Components:**

- **UIState**: Manages UI interactions, modals, filters, and user preferences
- **JiraState**: Manages all business data (tickets, projects, users, sprints, etc.)
- **Reducer**: Single `appReducer` handles all state updates
- **Actions**: Direct actions for UI and Jira state modifications

**State Flow:**

1. Actions are dispatched directly to the `appReducer`
2. `appReducer` handles all state updates in a single switch statement
3. State updates are applied to the appropriate state slice (uiState or jiraState)
4. Components re-render with updated state

### AppState Initial Data

The initial state is defined in `hooks/use-app-state.tsx`:

```typescript
// Initial state structure
const initialState: AppState = {
  uiState: {
    sidebarCollapsed: false,
    modals: { /* modal states */ },
    preferences: { /* user preferences */ },
    filters: { /* filter states */ },
    // ... other UI state
  },
  jiraState: {
    tickets: [],
    projects: [],
    users: [],
    sprints: [],
    // ... other data entities
  }
};
```

**Seed Data Location:**

- **Jira State**: `hooks/ini-jira-state.ts` - Contains initial Jira data (tickets, projects, users, etc.)
- **UI State**: `hooks/ini-ui-state.ts` - Contains initial UI state (modals, preferences, filters, etc.)
- **Purpose**: Contains initial data for testing and development
- **Usage**: Imported as `initialJiraState` and `initialUIState` in `hooks/use-app-state.tsx`

## 🔍 Verifiers System

### How Verifiers Work

Verifiers are automated tests that validate state changes in the application:

1. **Input**: Takes `initialState` and `currentState`
2. **Simulation**: Performs a series of state modifications using reducers
3. **Comparison**: Compares the simulated state with the actual current state
4. **Output**: Returns success/failure with detailed difference reports

**Verifier Structure:**

```typescript
export async function verifier_X(
  initialState: AppState, 
  currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
  // 1. Find required entities in initial state
  // 2. Simulate actions using reducers
  // 3. Compare resulting state with current state
  // 4. Return results
}
```

### How to Write Verifiers Using Reducers

## Step 1: Import Required Dependencies

```typescript
import { AppState, JiraAction, UIAction, appReducer } from '../../hooks/use-app-state';
```

## Step 2: Simulate State Changes Using Reducers

```typescript
let state = { ...initialState };

// Simulate UI actions directly
state = appReducer(state, {
  type: 'SET_MODAL_OPEN',
  payload: { modal: 'createTicket', isOpen: true }
});

// Simulate data actions directly
state = appReducer(state, {
  type: 'CREATE_TICKET',
  payload: {
    title: 'New Ticket',
    description: 'Ticket description',
    type: TicketType.Task,
    priority: TicketPriority.Medium,
    assignee: user,
    reporter: user,
    project: project,
    board: board
  }
});
```

## Step 3: Compare States

```typescript
const result = compareStates(state, currentState, { ignoreTimestamps: true });
return { 
  success: result.equal, 
  differenceReport: result.equal ? undefined : result.differenceReport 
};
```

**Available Actions:**

- **UI Actions**: `SET_MODAL_OPEN`, `SET_THEME`, `CLEAR_ALL_FILTERS`, `TOGGLE_SIDEBAR`, etc.
- **Jira Actions**: `CREATE_TICKET`, `UPDATE_TICKET`, `ADD_ATTACHMENT`, `ADD_COMMENT`, etc.

**Example Verifier Patterns:**

- **Adding Data**: Use `CREATE_*` actions (CREATE_TICKET, CREATE_PROJECT, etc.)
- **Updating Data**: Use `UPDATE_*` actions (UPDATE_TICKET, UPDATE_USER, etc.)
- **UI Interactions**: Use UI actions directly (SET_MODAL_OPEN, SET_THEME, etc.)

**Real Example from Verifier 1:**

```typescript
// Open modal
state = appReducer(state, {
  type: 'SET_MODAL_OPEN',
  payload: { modal: 'createTicket', isOpen: true }
});

// Create ticket
state = appReducer(state, {
  type: 'CREATE_TICKET',
  payload: {
    title: 'Update Database Port in Deployment Scripts',
    type: TicketType.Task,
    priority: TicketPriority.Medium,
    assignee: user,
    reporter: user,
    project: project,
    board: board
  }
});
```

## 🔄 Compare Function

### Summary of Compare Function

The compare function (`verifiers/compare.ts`) provides comprehensive state comparison:

**Features:**

- **Deep Comparison**: Recursively compares nested objects and arrays
- **Configurable Options**: Ignore timestamps, specific fields, or entire sections
- **Detailed Reporting**: Generates human-readable difference reports
- **Type Safety**: Handles TypeScript types and complex data structures

**Usage:**

```typescript
import { compareStates } from '../compare';

const result = compareStates(initialState, currentState, {
  ignoreTimestamps: true,
  ignoreFields: ['updatedAt', 'createdAt']
});
```

**Output Structure:**

```typescript
{
  equal: boolean,
  differenceReport: string,
  differences: {
    missing: any[],
    extra: any[],
    different: any[]
  }
}
```

**Comparison Options:**

- `ignoreTimestamps`: Skip timestamp comparisons
- `ignoreFields`: Array of field names to ignore
- `ignorePaths`: Array of object paths to ignore
- `tolerance`: Numeric tolerance for floating-point comparisons

**Example Difference Report:**

```bash
States are different:
- Missing in current state: 1 items
  - Ticket with id "TICKET-001"
- Extra in current state: 0 items
- Different values: 0 items
```

## 🧪 Running Verifiers

1. **Navigate to Verify Page**: Go to `/verify` in the application
2. **Enter Verifier ID**: Input the verifier number (1, 21, 22, etc.)
3. **Run Verification**: Click "Run" to execute the verifier
4. **View Results**: Check the execution results and difference reports

**Available Verifiers:**

- **Verifier 1**: Adds a new ticket to the system
- **Verifier 21**: Reassigns a ticket from one user to another
- **Verifier 22**: Attaches a file to an existing ticket

## 📁 Project Structure

```bash
turing-rl-ui-gym-jira/
├── app/                    # Next.js app directory
│   ├── api/               # API routes
│   ├── backlog/           # Backlog page
│   ├── verify/            # Verifier verify page
│   ├── teams/             # Teams management page
│   └── test-verifier/     # Verifier testing page
├── components/             # React components
│   ├── comment-section/    # Comment functionality
│   ├── dashboard/          # Main dashboard components
│   ├── search/             # Search components
│   ├── teams/              # Team management components
│   ├── ticket/             # Ticket-related components
│   └── ui/                 # Reusable UI components (shadcn/ui)
├── hooks/                  # Custom hooks and state management
│   ├── use-app-state.tsx  # Main state management hook
│   ├── ini-jira-state.ts  # Initial Jira state
│   ├── ini-ui-state.ts    # Initial UI state
│   └── types.ts           # TypeScript type definitions
├── lib/                    # Utility libraries and design system
├── seed/                   # Initial state data
├── verifiers/              # Verification system
│   ├── compare.ts         # State comparison logic
│   ├── driver.ts          # Verifier execution engine
│   └── scripts/           # Individual verifier implementations
├── logs/                   # Verifier execution logs
└── README.md              # This documentation
```

## 🎨 UI Components

The application uses a comprehensive set of UI components built with shadcn/ui:

- **Layout Components**: Sidebar, Header, Navigation
- **Data Display**: Tables, Cards, Lists, Kanban Board
- **Forms**: Inputs, Selects, Date Pickers, Rich Text Editor
- **Feedback**: Modals, Toasts, Alerts, Progress Indicators
- **Navigation**: Breadcrumbs, Tabs, Pagination

## 🔧 Development Notes

### Recent Fixes

- ✅ Fixed TypeScript compilation error in `ticket-modal-rtk.tsx`
- ✅ Removed unused `UpdateTicketRequest` import
- ✅ Clean TypeScript compilation achieved

### Architecture Notes

- **Single Reducer Pattern**: Uses one `appReducer` instead of separate UI/Jira reducers
- **Direct Actions**: Actions are dispatched directly without wrapper types
- **Unified State Management**: All state updates go through a single reducer function

### Code Quality Status

- **TypeScript**: ✅ Clean compilation
- **ESLint**: ⚠️ Multiple warnings (unused imports, explicit `any` types)
- **Build**: ✅ Successful production build

### Known Issues

- Multiple unused imports across components (non-blocking)
- Some components use explicit `any` types (should be replaced with proper types)
- React hook dependency warnings in some components

## 🚀 Deployment

The easiest way to deploy this Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out the [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## 📚 Learn More

To learn more about the technologies used in this project:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API
- [React Documentation](https://react.dev/) - learn about React
- [Tailwind CSS](https://tailwindcss.com/) - utility-first CSS framework
- [shadcn/ui](https://ui.shadcn.com/) - re-usable components built with Radix UI and Tailwind CSS

## 🤝 Contributing

Your feedback and contributions are welcome! Please feel free to:

1. Report bugs or issues
2. Suggest new features
3. Submit pull requests
4. Improve documentation

---

*This project is part of the Turing RL UI Gym initiative, focusing on building robust, verifiable user interfaces for reinforcement learning applications.*
