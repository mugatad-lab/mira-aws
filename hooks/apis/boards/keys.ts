/**
 * Query keys for board-related React Query hooks.
 * Centralizes key management to ensure consistency and easy invalidation.
 */
export const boardKeys = {
  // 1. Define a root key
  all: ["boards"] as const,

  // 2. Lists are children of 'all'
  lists: (filters?: Record<string, string>) =>
    [...boardKeys.all, "list", { filters }] as const,

  // 3. Details are children of 'all'
  get: (id: string | null) => [...boardKeys.all, "detail", id] as const,
};
