import { SearchParams } from "@/hooks/types";

/**
 * Query keys for search-related React Query hooks.
 * Centralizes key management to ensure consistency and easy invalidation.
 */
export const searchKeys = {
  // 1. Define a root key
  all: ["search"] as const,

  // 2. Query searches are children of 'all'
  query: (params: SearchParams) =>
    [
      ...searchKeys.all,
      "query",
      {
        query: params.query,
        types: params.types,
        limit: params.limit,
        projectIds: params.projectIds,
        updatedSince: params.updatedSince,
        assigneeId: params.assigneeId,
        reporterId: params.reporterId,
        status: params.status,
        labelIds: params.labelIds,
      },
    ] as const,
};
