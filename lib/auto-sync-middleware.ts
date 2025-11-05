import { AppState, AppAction } from '@/hooks/types';

interface AutoSyncConfig {
  runId: string;
  syncDebounceMs?: number;
  enableLogging?: boolean;
}

export class AutoSyncMiddleware {
  private syncTimeout: NodeJS.Timeout | null = null;
  private lastSyncedState: string | null = null;
  private config: AutoSyncConfig;

  constructor(config: AutoSyncConfig) {
    this.config = config;
  }

  private async syncToDatabase(state: AppState): Promise<void> {
    try {
      // Sync the complete AppState (both jiraState and uiState)
      const completeState = {
        jiraState: state.jiraState,
        uiState: state.uiState
      };
      
      // Only sync if state actually changed
      const currentStateStr = JSON.stringify(completeState);
      if (currentStateStr === this.lastSyncedState) {
        if (this.config.enableLogging) {
          console.log('State unchanged, skipping sync');
        }
        return;
      }

      if (this.config.enableLogging) {
        console.log(`Syncing COMPLETE state for run: ${this.config.runId}`);
        console.log('Complete state being synced:', {
          jiraState: {
            tickets: state.jiraState.tickets?.length || 0,
            projects: state.jiraState.projects?.length || 0,
            users: state.jiraState.users?.length || 0,
            sprints: state.jiraState.sprints?.length || 0,
            pages: state.jiraState.pages?.length || 0,
            boards: state.jiraState.boards?.length || 0,
            backlogs: state.jiraState.backlogs?.length || 0,
            labels: state.jiraState.labels?.length || 0,
            statuses: state.jiraState.statuses?.length || 0,
            teams: state.jiraState.teams?.length || 0,
            comments: state.jiraState.comments?.length || 0,
            history: state.jiraState.history?.length || 0,
            workLogs: state.jiraState.workLogs?.length || 0,
            forms: state.jiraState.forms?.length || 0,
            customFields: state.jiraState.customFields?.length || 0,
            epics: state.jiraState.epics?.length || 0,
            currentUser: state.jiraState.currentUser?.name || 'none'
          },
          uiState: {
            sidebarCollapsed: state.uiState.sidebarCollapsed,
            modals: Object.keys(state.uiState.modals || {}).length,
            epicPanelVisible: state.uiState.epicPanelVisible,
            hasAccessControl: !!(state.uiState.accessControl)
          }
        });
      }

      const response = await fetch('/api/state-auto-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          run_id: this.config.runId,
          state: completeState, // Send the complete state
          timestamp: Date.now()
        })
      });

      if (response.ok) {
        this.lastSyncedState = currentStateStr;
        if (this.config.enableLogging) {
          const result = await response.json();
        }
      } else {
        console.warn('❌ State sync failed:', response.status);
      }
    } catch (error) {
      console.warn('❌ Failed to sync state:', error);
    }
  }

  private _scheduleSync(state: AppState): void {
    // Clear existing timeout
    if (this.syncTimeout) {
      clearTimeout(this.syncTimeout);
    }

    // Schedule sync after debounce period
    this.syncTimeout = setTimeout(() => {
      this.syncToDatabase(state);
    }, this.config.syncDebounceMs || 1000);
  }

  // Public method to schedule sync (called from provider)
  scheduleSync(state: AppState): void {
    this._scheduleSync(state);
  }

  // Wrap the dispatch function to add auto-sync
  wrapDispatch(
    originalDispatch: React.Dispatch<AppAction>,
    getState: () => AppState
  ): React.Dispatch<AppAction> {
    return (action: AppAction) => {
      // Ensure action is valid
      if (!action || typeof action !== 'object' || !action.type) {
        console.warn('Invalid action passed to dispatch:', action);
        return;
      }
      
      // Execute the original dispatch first
      originalDispatch(action);
      
      // Then schedule a sync with the new state
      // Use setTimeout to ensure state has been updated
      setTimeout(() => {
        const newState = getState();
        this._scheduleSync(newState);
      }, 0);
    };
  }

  // Initial sync when middleware is created
  initialSync(state: AppState): void {
    if (typeof window !== 'undefined') {
      setTimeout(() => {
        if (this.config.enableLogging) {
          console.log(`🚀 Initial sync for run: ${this.config.runId}`);
        }
        this.syncToDatabase(state);
      }, 100);
    }
  }

  // Update run ID if needed
  updateRunId(newRunId: string): void {
    this.config.runId = newRunId;
    this.lastSyncedState = null; // Reset to force sync with new run ID
  }
}

// Helper function to get or create run ID
export const getOrCreateRunId = (): string | null => {
  if (typeof window === 'undefined') return null;
  
  // Try multiple sources for run ID
  let runId = (window as any).RUN_ID;
  if (!runId) {
    runId = localStorage.getItem('current_run_id');
  }
  if (!runId) {
    const urlParams = new URLSearchParams(window.location.search);
    runId = urlParams.get('run_id');
  }
  
  return runId;
};
