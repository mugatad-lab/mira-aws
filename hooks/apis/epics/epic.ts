import { axiosInstance } from "@/lib/axios-instance";
import { ENDPOINTS } from "../endpoints";
import { Epic, UserRole, User } from "@/hooks/types";

// API response types (based on backend schemas)
interface EpicListItem {
  id: number;
  name: string;
  description: string | null;
  projectId: number;
  ticketCount: number;
  createdAt: string;
  updatedAt: string;
}

interface EpicListResponse {
  epics: EpicListItem[];
  total: number;
}

interface EpicDetailResponse {
  id: number;
  name: string;
  description: string | null;
  projectId: number;
  tickets: string[];
  startDate?: string | null;
  dueDate?: string | null;
  assignee?: { id: number; name: string } | null;
  reporter?: { id: number; name: string } | null;
  timeSpent?: number | null;
  timeEstimate?: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface ListEpicsParams {
  projectId?: string | number;
}

export interface CreateEpicInput {
  name: string;
  description?: string;
  projectId: string | number; // accept frontend id formats
  reporterId: string | number; // accept frontend id formats
}

export interface UpdateEpicRequest {
  name?: string;
  description?: string;
  startDate?: string; // ISO
  dueDate?: string;   // ISO
}

const makeUser = (id: number, name: string, createdAt: string, updatedAt: string): User => ({
  id: String(id),
  name,
  display_name: name,
  email: "",
  avatar: "",
  initials: name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2),
  role: UserRole.Member,
  isActive: true,
  createdAt,
  updatedAt,
});

const transformEpicListItem = (data: EpicListItem): Epic => ({
  id: String(data.id),
  name: data.name,
  projectId: String(data.projectId),
  description: data.description || undefined,
  tickets: [],
  timeSpent: undefined,
  timeEstimate: undefined,
  createdAt: data.createdAt,
  updatedAt: data.updatedAt,
});

const transformEpicDetail = (data: EpicDetailResponse): Epic => ({
  id: String(data.id),
  name: data.name,
  projectId: String(data.projectId),
  description: data.description || undefined,
  tickets: data.tickets || [],
  startDate: data.startDate || undefined,
  dueDate: data.dueDate || undefined,
  assignee: data.assignee ? makeUser(data.assignee.id, data.assignee.name, data.createdAt, data.updatedAt) : undefined,
  reporter: data.reporter ? makeUser(data.reporter.id, data.reporter.name, data.createdAt, data.updatedAt) : undefined,
  timeSpent: data.timeSpent ?? undefined,
  timeEstimate: data.timeEstimate ?? undefined,
  createdAt: data.createdAt,
  updatedAt: data.updatedAt,
});

export const getEpics = async (
  params?: ListEpicsParams
): Promise<{ epics: Epic[]; total: number }> => {
  const searchParams = new URLSearchParams();
  if (params?.projectId !== undefined && params?.projectId !== null) {
    searchParams.append("projectId", String(params.projectId));
  }
  const url = searchParams.toString()
    ? `${ENDPOINTS.epics.all}?${searchParams.toString()}`
    : ENDPOINTS.epics.all;

  const { data } = await axiosInstance.get<EpicListResponse>(url);
  return { epics: data.epics.map(transformEpicListItem), total: data.total };
};

export const getEpicById = async (id: string | number): Promise<Epic> => {
  const { data } = await axiosInstance.get<EpicDetailResponse>(ENDPOINTS.epics.get(id));
  return transformEpicDetail(data);
};

export const createEpic = async (payload: CreateEpicInput): Promise<Epic> => {
  const toInt = (v: string | number): number =>
    typeof v === "number" ? v : parseInt(String(v).replace(/\D/g, ""), 10);

  const apiPayload = {
    name: payload.name,
    description: payload.description,
    projectId: toInt(payload.projectId),
    reporterId: toInt(payload.reporterId),
  };

  const { data } = await axiosInstance.post<EpicDetailResponse>(ENDPOINTS.epics.create, apiPayload);
  return transformEpicDetail(data);
};

export const updateEpic = async (
  id: string | number,
  updates: UpdateEpicRequest
): Promise<Epic> => {
  const { data } = await axiosInstance.patch<EpicDetailResponse>(ENDPOINTS.epics.update(id), updates);
  return transformEpicDetail(data);
};

export const deleteEpic = async (id: string | number): Promise<void> => {
  await axiosInstance.delete(ENDPOINTS.epics.delete(id));
};
