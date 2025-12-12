import { axiosInstance } from "@/lib/axios-instance";
import { ENDPOINTS } from "../endpoints";
import {
  CreateTeamRequest,
  UpdateTeamRequest,
  Team,
  User,
  Project,
} from "@/hooks/types";

/**
 * Fetches a list of teams.
 * @returns A promise that resolves to the list of teams.
 */

const transformTeams = (data: any): Team => {
  return {
    ...data,
    members: data.members.map((member: any) => ({
      ...member,
      display_name: member.name,
      initials: member.name
        .split(" ")
        .map((n: string) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2),
    })),
  };
};

export const getTeams = async (): Promise<{ teams: Team[]; total: number }> => {
  const { data } = await axiosInstance.get(ENDPOINTS.teams.all);

  return {
    teams: data.teams.map(transformTeams),
    total: data.total,
  };
};

export const getTeamById = async (id: string): Promise<Team> => {
  const { data } = await axiosInstance.get(ENDPOINTS.teams.get(id));
  return transformTeams(data);
};

export const createTeam = async (team: CreateTeamRequest): Promise<Team> => {
  const { data } = await axiosInstance.post(ENDPOINTS.teams.create, team);
  return transformTeams(data);
};

export const updateTeam = async (
  id: string,
  updates: UpdateTeamRequest
): Promise<Team> => {
  const { data } = await axiosInstance.patch(
    ENDPOINTS.teams.update(id),
    updates
  );
  return transformTeams(data);
};

export const deleteTeam = async (id: string): Promise<void> => {
  await axiosInstance.delete(ENDPOINTS.teams.delete(id));
};

export const addMemberToTeam = async (
  teamId: string,
  userId: string
): Promise<User> => {
  const { data } = await axiosInstance.post(ENDPOINTS.teams.members(teamId), {
    userId,
  });
  return data;
};

export const removeMemberFromTeam = async (
  teamId: string,
  userId: string
): Promise<void> => {
  await axiosInstance.delete(ENDPOINTS.teams.member(teamId, userId));
};

export const addProjectToTeam = async (
  teamId: string,
  projectId: string
): Promise<Project> => {
  const { data } = await axiosInstance.post(ENDPOINTS.teams.projects(teamId), {
    projectId,
  });
  return data;
};

export const removeProjectFromTeam = async (
  teamId: string,
  projectId: string
): Promise<void> => {
  await axiosInstance.delete(ENDPOINTS.teams.project(teamId, projectId));
};
