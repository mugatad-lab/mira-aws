export const epicKeys = {
  all: ["epics"] as const,
  lists: (filters?: { projectId?: string | number }) =>
    [...epicKeys.all, "list", filters] as const,
  get: (id: string | number | null) => [...epicKeys.all, "detail", id] as const,
};
