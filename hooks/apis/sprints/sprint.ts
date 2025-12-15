import { axiosInstance } from "@/lib/axios-instance";
import { ENDPOINTS } from "../endpoints";
import { Sprint, SprintStatus } from "@/hooks/types";

export interface ListSprintsParams {
  boardId?: string;
}

export interface CreateSprintRequest {
  name: string;
  goal?: string;
  startDate: string;
  endDate: string;
  boardId: string | number;
}

export interface UpdateSprintRequest {
  name?: string;
  goal?: string;
  startDate?: string;
  endDate?: string;
  status?: SprintStatus;
}

const toId = (v: string | number | undefined | null): string | undefined =>
  v === undefined || v === null ? undefined : String(v);

const toInt = (v: string | number): number => {
  const n = typeof v === "number" ? v : parseInt(String(v).trim(), 10);
  return Number.isFinite(n) ? n : NaN;
};

const requireValidId = (v: string | number, name: string): number => {
  const n = toInt(v);
  if (!Number.isFinite(n) || n <= 0) {
    throw new Error(`Invalid ${name}: ${String(v)}`);
  }
  return n;
};

const normalizeStatus = (s: any): SprintStatus => {
  const val = String(s || "upcoming").toLowerCase();
  if (val === "completed") return SprintStatus.Completed;
  if (val === "in-progress" || val === "inprogress")
    return SprintStatus.InProgress;
  if (val === "deleted") return SprintStatus.Deleted;
  return SprintStatus.Upcoming;
};

const transformSprint = (data: any): Sprint => ({
  id: String(data.id),
  name: data.name,
  goal: data.goal || undefined,
  startDate: data.startDate || data.start_date,
  endDate: data.endDate || data.end_date,
  boardId:
    toId(data.boardId) || toId(data.board_id) || toId(data.board?.id) || "",
  tickets: Array.isArray(data.tickets) ? data.tickets : [],
  status: normalizeStatus(data.status),
  createdAt: data.createdAt || new Date().toISOString(),
  updatedAt: data.updatedAt || new Date().toISOString(),
});

export const getSprints = async (
  params?: ListSprintsParams
): Promise<{ sprints: Sprint[]; total: number }> => {
  const searchParams = new URLSearchParams();
  if (params?.boardId) searchParams.append("boardId", String(params.boardId));
  const url = searchParams.toString()
    ? `${ENDPOINTS.sprints.all}?${searchParams.toString()}`
    : ENDPOINTS.sprints.all;
  const { data } = await axiosInstance.get(url);
  const list = Array.isArray(data) ? data : data.sprints || [];
  const total = Array.isArray(data) ? data.length : data.total || list.length;
  return { sprints: list.map(transformSprint), total };
};

export const getSprintById = async (id: string | number): Promise<Sprint> => {
  const pathId = requireValidId(id as any, "sprintId");
  const { data } = await axiosInstance.get(ENDPOINTS.sprints.get(String(pathId)));
  return transformSprint(data);
};

export const createSprint = async (
  request: CreateSprintRequest
): Promise<Sprint> => {
  const payload = {
    name: request.name,
    goal: request.goal,
    startDate: request.startDate,
    endDate: request.endDate,
    boardId: requireValidId(request.boardId, "boardId"),
  };
  const { data } = await axiosInstance.post(ENDPOINTS.sprints.create, payload);
  return transformSprint(data);
};

export const updateSprint = async (
  id: string | number,
  updates: UpdateSprintRequest
): Promise<Sprint> => {
  const pathId = requireValidId(id as any, "sprintId");
  const body: any = {};
  if (updates.name !== undefined) body.name = updates.name;
  if (updates.goal !== undefined) body.goal = updates.goal;
  if (updates.startDate !== undefined) body.startDate = updates.startDate;
  if (updates.endDate !== undefined) body.endDate = updates.endDate;
  const { data } = await axiosInstance.patch(
    ENDPOINTS.sprints.update(String(pathId)),
    body
  );
  return transformSprint(data);
};

export const deleteSprint = async (id: string | number): Promise<void> => {
  const pathId = requireValidId(id as any, "sprintId");
  await axiosInstance.delete(ENDPOINTS.sprints.delete(String(pathId)));
};

export const startSprint = async (id: string | number): Promise<Sprint> => {
  const pathId = requireValidId(id as any, "sprintId");
  const { data } = await axiosInstance.post(
    ENDPOINTS.sprints.start(String(pathId))
  );
  return transformSprint(data);
};

export const completeSprint = async (id: string | number): Promise<Sprint> => {
  const pathId = requireValidId(id as any, "sprintId");
  const { data } = await axiosInstance.post(
    ENDPOINTS.sprints.complete(String(pathId))
  );
  return transformSprint(data);
};
