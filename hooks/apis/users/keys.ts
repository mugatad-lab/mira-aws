/**
 * Query keys for user-related React Query hooks.
 * Centralizes key management to ensure consistency and easy invalidation.
 */
export const userKeys = {
  // 1. Define a root key
  all: ["users"] as const,

  // 2. Lists are children of 'all'
  lists: (filters?: Record<string, string>) =>
    [...userKeys.all, "list", { filters }] as const,

  // 3. Details are children of 'all'
  get: (id: string | null) => [...userKeys.all, "detail", id] as const,
};
