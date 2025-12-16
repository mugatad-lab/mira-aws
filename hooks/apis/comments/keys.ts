/**
 * Query keys for comment-related React Query hooks.
 * Centralizes key management to ensure consistency and easy invalidation.
 */
export const commentKeys = {
  // 1. Define a root key
  all: ["comments"] as const,

  // 2. Lists are children of 'all' (scoped by ticketId)
  list: (ticketId: string) => [...commentKeys.all, "list", ticketId] as const,

  // 3. Details are children of 'all'
  get: (id: string) => [...commentKeys.all, "detail", id] as const,
};
