/**
 * Configuration
 */

// Run mode configuration - defaults to localStorage mode
export const RUN_MODE = process.env.VITE_RUN_MODE || 'localstorage';

// Helper functions
export const isLocalStorageMode = () => RUN_MODE === 'localstorage';
export const isRunIdMode = () => RUN_MODE === 'runid';