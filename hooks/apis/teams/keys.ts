/**
 * Query keys for team-related React Query hooks.
 * Centralizes key management to ensure consistency and easy invalidation.
 */
export const teamKeys = {
  // 1. Define a root key
  all: ["teams"] as const,

  // 2. Lists are children of 'all'
  lists: () => [...teamKeys.all, "list"] as const,

  // 3. Details are children of 'all'
  get: (id: string | null) => [...teamKeys.all, "detail", id] as const,
};
