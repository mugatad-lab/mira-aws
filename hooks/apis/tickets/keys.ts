/**
 * Query keys for user-related React Query hooks.
 * Centralizes key management to ensure consistency and easy invalidation.
 */
export const ticketKeys = {
  // 1. Define a root key
  all: ["tickets"] as const,

  // 2. Lists are children of 'all'
  lists: (filters?: Record<string, string>) =>
    [...ticketKeys.all, "list", "deleted", { filters }] as const,

  // 3. Details are children of 'all'
  get: (id: number | string | null) =>
    [...ticketKeys.all, "detail", id] as const,
};
