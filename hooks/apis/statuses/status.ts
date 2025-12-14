import { axiosInstance } from "@/lib/axios-instance";
import { ENDPOINTS } from "../endpoints";
import { Status, StatusCategory, ColorHex } from "@/hooks/types";

/**
 * API Response Types for Statuses
 */

// Status item from API
interface StatusResponse {
  id: number;
  name: string;
  category: StatusCategory;
  color: string | null;
  order: number | null;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

// List response
interface StatusListResponse {
  statuses: StatusResponse[];
  total: number;
}

/**
 * Request body for creating a status
 */
export interface CreateStatusRequest {
  name: string;
  category: StatusCategory;
  color?: ColorHex;
  order?: number;
}

/**
 * Request body for updating a status
 */
export interface UpdateStatusRequest {
  statusId: string;
  name?: string;
  category?: StatusCategory;
  color?: ColorHex;
  order?: number;
}

/**
 * Response from updating a status
 */
export interface UpdateStatusResponse {
  id: number;
  name: string;
  category?: StatusCategory;
  color?: string;
  order?: number;
  updatedAt: string;
}

/**
 * Transforms API status response to internal Status type
 */
const transformStatus = (data: StatusResponse): Status => {
  return {
    id: String(data.id),
    name: data.name,
    category: data.category,
    color: (data.color as ColorHex) || undefined,
    order: data.order || undefined,
    isDefault: data.isDefault,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
};

/**
 * Fetches a list of statuses.
 * @returns A promise that resolves to the list of statuses and total count.
 */
export const getStatuses = async (): Promise<{
  statuses: Status[];
  total: number;
}> => {
  const { data } = await axiosInstance.get<StatusListResponse>(
    ENDPOINTS.statuses.all
  );

  return {
    statuses: data.statuses.map(transformStatus),
    total: data.total,
  };
};

/**
 * Fetches a single status by ID.
 * @param id - The ID of the status to fetch.
 * @returns A promise that resolves to the status.
 */
export const getStatusById = async (id: string): Promise<Status> => {
  const { data } = await axiosInstance.get<StatusResponse>(
    ENDPOINTS.statuses.get(id)
  );
  return transformStatus(data);
};

/**
 * Creates a new status.
 * @param request - The status creation request data.
 * @returns A promise that resolves to the created status.
 */
export const createStatus = async (
  request: CreateStatusRequest
): Promise<Status> => {
  const { data } = await axiosInstance.post<StatusResponse>(
    ENDPOINTS.statuses.create,
    request
  );
  return transformStatus(data);
};

/**
 * Updates a status.
 * @param request - The update status request containing statusId and fields to update.
 * @returns A promise that resolves to the updated status response.
 */
export const updateStatus = async (
  request: UpdateStatusRequest
): Promise<UpdateStatusResponse> => {
  const { statusId, ...updateData } = request;

  // Build the request body with only defined fields
  const body: Record<string, any> = {};
  if (updateData.name !== undefined) body.name = updateData.name;
  if (updateData.category !== undefined) body.category = updateData.category;
  if (updateData.color !== undefined) body.color = updateData.color;
  if (updateData.order !== undefined) body.order = updateData.order;

  const { data } = await axiosInstance.patch<UpdateStatusResponse>(
    ENDPOINTS.statuses.update(statusId),
    body
  );
  return data;
};

/**
 * Deletes a status.
 * @param statusId - The ID of the status to delete.
 * @returns A promise that resolves when the status is deleted.
 */
export const deleteStatus = async (statusId: string): Promise<void> => {
  await axiosInstance.delete(ENDPOINTS.statuses.delete(statusId));
};
