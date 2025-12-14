import { axiosInstance } from "@/lib/axios-instance";
import { ENDPOINTS } from "../endpoints";
import { Project, User, Board, Sprint, UserRole } from "@/hooks/types";

/**
 * API Response Types for Projects
 */

// Lead type for list response (minimal info)
interface ProjectLeadSummary {
  id: number;
  name: string;
}

// Lead type for detail response (full info)
interface ProjectLeadDetail {
  id: number;
  name: string;
  email: string;
}

// Member type for detail response
interface ProjectMember {
  id: number;
  name: string;
  email: string;
  role: string;
}

// Board type from API
interface ProjectBoard {
  id: number;
  name: string;
}

// List response item
interface ProjectListItem {
  id: number;
  name: string;
  key: string;
  description: string | null;
  isActive: boolean;
  category: string | null;
  lead: ProjectLeadSummary | null;
  memberCount: number;
  ticketCount: number;
  createdAt: string;
  updatedAt: string;
  members: ProjectMember[];
}

// Detail response
interface ProjectDetailResponse {
  id: number;
  name: string;
  key: string;
  description: string | null;
  isActive: boolean;
  access: "private" | "limited" | "open" | null;
  category: string | null;
  lead: ProjectLeadDetail | null;
  members: ProjectMember[];
  boards: ProjectBoard[];
  sprints: Sprint[];
  iconUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

// List response
interface ProjectListResponse {
  projects: ProjectListItem[];
  total: number;
}

/**
 * Filter parameters for listing projects
 */
export interface ListProjectsParams {
  isActive?: boolean;
}

/**
 * Request body for creating a project
 */
export interface CreateProjectRequest {
  name: string;
  key: string;
  description?: string;
  category?: string;
  leadId?: number;
  memberIds?: number[];
}

/**
 * Request body for adding a member to a project
 */
export interface AddMemberToProjectRequest {
  projectId: string;
  userId: string;
  role: string;
}

/**
 * Response from adding a member to a project
 */
export interface AddMemberResponse {
  id: string;
  name: string;
  email: string;
  role: string;
  addedAt: string;
}

/**
 * Request body for updating a project
 */
export interface UpdateProjectRequest {
  projectId: string;
  name?: string;
  description?: string;
  access?: "private" | "limited" | "open";
  category?: string;
  iconUrl?: string | null;
  /** User ID of the requester (required when changing access level) */
  userId?: string | number;
}

/**
 * Response from updating a project
 */
export interface UpdateProjectResponse {
  id: number;
  name: string;
  description: string | null;
  access: "private" | "limited" | "open" | null;
  category: string | null;
  updatedAt: string;
}

/**
 * Transforms API project list item to internal Project type
 */
const transformProjectListItem = (data: ProjectListItem): Project => {
  const leadName = data.lead?.name || "Unknown";
  return {
    id: String(data.id),
    name: data.name,
    key: data.key,
    description: data.description || undefined,
    isActive: data.isActive,
    category: data.category || undefined,
    lead: {
      id: String(data.lead?.id || ""),
      name: leadName,
      display_name: leadName,
      email: "",
      avatar: "",
      initials: leadName
        .split(" ")
        .map((n: string) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2),
      role: UserRole.Admin,
      isActive: true,
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
    },
    members: (data.members || []).map((member) => ({
      id: String(member.id),
      name: member.name,
      display_name: member.name,
      email: member.email,
      avatar: "",
      initials: member.name
        .split(" ")
        .map((n: string) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2),
      role: (member.role as UserRole) || UserRole.Member,
      isActive: true,
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
    })),
    boards: [],
    sprints: [],
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
};

/**
 * Transforms API project detail response to internal Project type
 */
const transformProjectDetail = (data: ProjectDetailResponse): Project => {
  const leadName = data.lead?.name || "Unknown";
  return {
    id: String(data.id),
    name: data.name,
    key: data.key,
    description: data.description || undefined,
    isActive: data.isActive,
    access: data.access || undefined,
    category: data.category || undefined,
    iconUrl: data.iconUrl || undefined,
    lead: {
      id: String(data.lead?.id || ""),
      name: leadName,
      display_name: leadName,
      email: data.lead?.email || "",
      avatar: "",
      initials: leadName
        .split(" ")
        .map((n: string) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2),
      role: UserRole.Admin,
      isActive: true,
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
    },
    members: data.members.map((member) => ({
      id: String(member.id),
      name: member.name,
      display_name: member.name,
      email: member.email,
      avatar: "",
      initials: member.name
        .split(" ")
        .map((n: string) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2),
      role: member.role as UserRole,
      isActive: true,
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
    })),
    boards: data.boards.map((board) => ({
      id: String(board.id),
      name: board.name,
      projectId: String(data.id),
      activeSprints: [],
      boardColumns: [],
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
    })),
    sprints: data.sprints || [],
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
};

/**
 * Fetches a list of projects with optional filtering.
 * @param params - Optional filter parameters (isActive)
 * @returns A promise that resolves to the list of projects and total count.
 */
export const getProjects = async (
  params?: ListProjectsParams
): Promise<{ projects: Project[]; total: number }> => {
  const queryParams = new URLSearchParams();

  if (params?.isActive !== undefined) {
    queryParams.append("isActive", String(params.isActive));
  }

  const url = queryParams.toString()
    ? `${ENDPOINTS.projects.all}?${queryParams.toString()}`
    : ENDPOINTS.projects.all;

  const { data } = await axiosInstance.get<ProjectListResponse>(url);

  return {
    projects: data.projects.map(transformProjectListItem),
    total: data.total,
  };
};

/**
 * Fetches a single project by ID with full details.
 * @param id - The ID of the project to fetch.
 * @returns A promise that resolves to the project.
 */
export const getProjectById = async (id: string): Promise<Project> => {
  const { data } = await axiosInstance.get<ProjectDetailResponse>(
    ENDPOINTS.projects.get(id)
  );
  return transformProjectDetail(data);
};

/**
 * Creates a new project.
 * @param request - The project creation request data.
 * @returns A promise that resolves to the created project.
 */
export const createProject = async (
  request: CreateProjectRequest
): Promise<Project> => {
  const { data } = await axiosInstance.post<ProjectDetailResponse>(
    ENDPOINTS.projects.create,
    request
  );
  return transformProjectDetail(data);
};

/**
 * Adds a member to a project.
 * @param request - The add member request containing projectId, userId, and role.
 * @returns A promise that resolves to the added member response.
 */
export const addMemberToProject = async (
  request: AddMemberToProjectRequest
): Promise<AddMemberResponse> => {
  const { projectId, userId, role } = request;
  // Backend expects userId as integer
  const numericUserId =
    typeof userId === "number"
      ? userId
      : parseInt(String(userId).replace(/\D/g, ""), 10) || 0;

  const { data } = await axiosInstance.post<AddMemberResponse>(
    ENDPOINTS.projects.members(projectId),
    { userId: numericUserId, role }
  );
  return data;
};

/**
 * Request body for removing a member from a project
 */
export interface RemoveMemberFromProjectRequest {
  projectId: string;
  userId: string;
}

/**
 * Removes a member from a project.
 * @param request - The remove member request containing projectId and userId.
 * @returns A promise that resolves when the member is removed.
 */
export const removeMemberFromProject = async (
  request: RemoveMemberFromProjectRequest
): Promise<void> => {
  const { projectId, userId } = request;
  // Backend expects userId as integer
  const numericUserId =
    typeof userId === "number"
      ? userId
      : parseInt(String(userId).replace(/\D/g, ""), 10) || 0;

  await axiosInstance.delete(
    ENDPOINTS.projects.removeMember(projectId, String(numericUserId))
  );
};

/**
 * Request body for updating a member's role in a project
 */
export interface UpdateMemberRoleRequest {
  projectId: string;
  userId: string;
  role: string;
}

/**
 * Response from updating a member's role
 */
export interface UpdateMemberRoleResponse {
  id: number;
  name: string;
  role: string;
  updatedAt: string;
}

/**
 * Updates a member's role in a project.
 * @param request - The update member role request containing projectId, userId, and new role.
 * @returns A promise that resolves to the updated member response.
 */
export const updateMemberRole = async (
  request: UpdateMemberRoleRequest
): Promise<UpdateMemberRoleResponse> => {
  const { projectId, userId, role } = request;
  // Backend expects userId as integer
  const numericUserId =
    typeof userId === "number"
      ? userId
      : parseInt(String(userId).replace(/\D/g, ""), 10) || 0;

  const { data } = await axiosInstance.patch<UpdateMemberRoleResponse>(
    ENDPOINTS.projects.updateMemberRole(projectId, String(numericUserId)),
    { role }
  );
  return data;
};

/**
 * Updates a project.
 * @param request - The update project request containing projectId and fields to update.
 * @returns A promise that resolves to the updated project response.
 *
 * Note: Changing the access level requires the userId to be provided.
 * Only project admins can change the access level.
 */
export const updateProject = async (
  request: UpdateProjectRequest
): Promise<UpdateProjectResponse> => {
  const { projectId, userId, ...updateData } = request;

  // Build the request body with only defined fields
  const body: Record<string, any> = {};
  if (updateData.name !== undefined) body.name = updateData.name;
  if (updateData.description !== undefined)
    body.description = updateData.description;
  if (updateData.access !== undefined) body.access = updateData.access;
  if (updateData.category !== undefined) body.category = updateData.category;

  // Build headers - include X-User-Id if userId is provided (required for access changes)
  const headers: Record<string, string> = {};
  if (userId !== undefined) {
    const numericUserId =
      typeof userId === "number"
        ? userId
        : parseInt(String(userId).replace(/\D/g, ""), 10) || 0;
    headers["X-User-Id"] = String(numericUserId);
  }

  const { data } = await axiosInstance.patch<UpdateProjectResponse>(
    ENDPOINTS.projects.update(projectId),
    body,
    { headers }
  );
  return data;
};

/**
 * Deletes a project.
 * @param projectId - The ID of the project to delete.
 * @returns A promise that resolves when the project is deleted.
 */
export const deleteProject = async (projectId: string): Promise<void> => {
  await axiosInstance.delete(ENDPOINTS.projects.delete(projectId));
};
