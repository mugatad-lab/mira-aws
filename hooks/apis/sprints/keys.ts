/**
 * Query keys for sprint-related React Query hooks.
 */
export const sprintKeys = {
  all: ["sprints"] as const,
  lists: (filters?: { boardId?: string }) =>
    [...sprintKeys.all, "list", filters] as const,
  get: (id: string | null) => [...sprintKeys.all, "detail", id] as const,
};
