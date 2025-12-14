/**
 * Query keys for status-related React Query hooks.
 * Centralizes key management to ensure consistency and easy invalidation.
 */
export const statusKeys = {
  // 1. Define a root key
  all: ["statuses"] as const,

  // 2. Lists are children of 'all'
  lists: () => [...statusKeys.all, "list"] as const,

  // 3. Details are children of 'all'
  get: (id: string | null) => [...statusKeys.all, "detail", id] as const,
};

