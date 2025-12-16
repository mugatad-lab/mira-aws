export const ENDPOINTS = {
  tickets: {
    all: "/tickets",
    create: "/tickets",
    get: (id: string) => `/tickets/${id}`,
    update: (id: string) => `/tickets/${id}`,
    delete: (id: string) => `/tickets/${id}`,
    assign: (id: string) => `/tickets/${id}/assign`,
    labels: (id: string) => `/tickets/${id}/labels`,
    removeLabel: (id: string, labelId: string) =>
      `/tickets/${id}/labels/${labelId}`,
    watchers: (id: string) => `/tickets/${id}/watchers`,
    removeWatcher: (id: string, userId: string) =>
      `/tickets/${id}/watchers/${userId}`,
    sprint: (id: string) => `/tickets/${id}/sprint`,
    epic: (id: string) => `/tickets/${id}/epic`,
    weblinks: (id: string) => `/tickets/${id}/weblinks`,
    votes: (id: string) => `/tickets/${id}/votes`,
  },
  projects: {
    all: "/projects",
    create: "/projects",
    get: (id: string) => `/projects/${id}`,
    update: (id: string) => `/projects/${id}`,
    delete: (id: string) => `/projects/${id}`,
    members: (id: string) => `/projects/${id}/members`,
    removeMember: (projectId: string, userId: string) =>
      `/projects/${projectId}/members/${userId}`,
    updateMemberRole: (projectId: string, userId: string) =>
      `/projects/${projectId}/members/${userId}`,
  },
  teams: {
    all: "/teams",
    create: "/teams",
    get: (id: string) => `/teams/${id}`,
    update: (id: string) => `/teams/${id}`,
    delete: (id: string) => `/teams/${id}`,
    members: (id: string) => `/teams/${id}/members`,
    member: (id: string, userId: string) => `/teams/${id}/members/${userId}`,
    projects: (id: string) => `/teams/${id}/projects`,
    project: (id: string, projectId: string) =>
      `/teams/${id}/projects/${projectId}`,
  },
  users: {
    all: "/users",
    create: "/users",
    get: (id: string) => `/users/${id}`,
    update: (id: string) => `/users/${id}`,
    delete: (id: string) => `/users/${id}`,
  },
  search: {
    query: (options: {
      q: string;
      types?: string;
      limit?: number;
      projectIds?: string;
      updatedSince?: number;
      assigneeId?: number;
      reporterId?: number;
      status?: string;
      labelIds?: string;
    }) => {
      const params = new URLSearchParams();
      params.append("q", options.q);
      if (options.types) {
        params.append("types", options.types);
      }
      if (options.limit) {
        params.append("limit", options.limit.toString());
      }
      if (options.projectIds) {
        params.append("project_ids", options.projectIds);
      }
      if (options.updatedSince) {
        params.append("updated_since", options.updatedSince.toString());
      }
      if (options.assigneeId) {
        params.append("assignee_id", options.assigneeId.toString());
      }
      if (options.reporterId) {
        params.append("reporter_id", options.reporterId.toString());
      }
      if (options.status) {
        params.append("status", options.status);
      }
      if (options.labelIds) {
        params.append("label_ids", options.labelIds);
      }
      return `/search?${params.toString()}`;
    },
  },
  sprints: {
    all: "/sprints",
    create: "/sprints",
    get: (id: string) => `/sprints/${id}`,
    update: (id: string) => `/sprints/${id}`,
    delete: (id: string) => `/sprints/${id}`,
    start: (id: string) => `/sprints/${id}/start`,
    complete: (id: string) => `/sprints/${id}/complete`,
  },
  boards: {
    all: "/boards",
    create: "/boards",
    get: (id: string) => `/boards/${id}`,
    update: (id: string) => `/boards/${id}`,
    delete: (id: string) => `/boards/${id}`,
    createColumn: (boardId: string) => `/boards/${boardId}/columns`,
    createColumnsBatch: (boardId: string) => `/boards/${boardId}/columns/batch`,
    updateColumn: (boardId: string, columnId: string) =>
      `/boards/${boardId}/columns/${columnId}`,
    deleteColumn: (boardId: string, columnId: string) =>
      `/boards/${boardId}/columns/${columnId}`,
  },
  statuses: {
    all: "/statuses",
    create: "/statuses",
    get: (id: string) => `/statuses/${id}`,
    update: (id: string) => `/statuses/${id}`,
    delete: (id: string) => `/statuses/${id}`,
  },
  epics: {
    all: "/epics",
    create: "/epics",
    get: (id: string | number) => `/epics/${id}`,
    update: (id: string | number) => `/epics/${id}`,
    delete: (id: string | number) => `/epics/${id}`,
  },
  comments: {
    list: `/comments`,
    create: `/comments`,
    update: (id: string) => `/comments/${id}`,
    delete: (id: string) => `/comments/${id}`,
    softDelete: (id: string) => `/comments/${id}`,
  },
};
