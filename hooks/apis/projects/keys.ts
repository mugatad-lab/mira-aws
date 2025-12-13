/**
 * Query keys for project-related React Query hooks.
 * Centralizes key management to ensure consistency and easy invalidation.
 */
export const projectKeys = {
  // 1. Define a root key
  all: ["projects"] as const,

  // 2. Lists are children of 'all'
  lists: (filters?: { isActive?: boolean }) =>
    [...projectKeys.all, "list", filters] as const,

  // 3. Details are children of 'all'
  get: (id: string | null) => [...projectKeys.all, "detail", id] as const,
};
