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
};
