// ============================================================================
// HOOKS INDEX - Central export for all hooks
// ============================================================================

// Core Context Hook - All business logic is now centralized in the appReducer
export { useAppState, AppStateProvider, appReducer, initialState, STORAGE_KEY } from './use-app-state';

// Utility Hooks
export { useIsMobile } from './use-mobile';
