/**
 * Query keys for search-related React Query hooks.
 * Centralizes key management to ensure consistency and easy invalidation.
 */
export const searchKeys = {
  // 1. Define a root key
  all: ["search"] as const,

  // 2. Query searches are children of 'all'
  query: (
    query: string,
    types?: string[],
    limit?: number
  ) =>
    [
      ...searchKeys.all,
      "query",
      { query, types, limit },
    ] as const,
};

