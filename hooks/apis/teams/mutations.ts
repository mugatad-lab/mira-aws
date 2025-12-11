import { useMutation } from "@tanstack/react-query";
import { getQueryClient } from "@/lib/query-client";
import { teamKeys } from "./keys";
import {
  createTeam,
  updateTeam,
  deleteTeam,
  addMemberToTeam,
  removeMemberFromTeam,
  addProjectToTeam,
  removeProjectFromTeam,
} from "./team";
import { CreateTeamRequest, UpdateTeamRequest } from "@/hooks/types";

export const useCreateTeamMutation = () => {
  const queryClient = getQueryClient();

  return useMutation({
    mutationFn: (team: CreateTeamRequest) => createTeam(team),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: teamKeys.all });
    },
  });
};

export const useUpdateTeamMutation = () => {
  const queryClient = getQueryClient();
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: UpdateTeamRequest }) =>
      updateTeam(id, updates),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: teamKeys.get(variables.id) });
      queryClient.invalidateQueries({ queryKey: teamKeys.lists() });
    },
  });
};

export const useDeleteTeamMutation = () => {
  const queryClient = getQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteTeam(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: teamKeys.all });
    },
  });
};

export const useAddMemberToTeamMutation = () => {
  const queryClient = getQueryClient();
  return useMutation({
    mutationFn: ({ teamId, userId }: { teamId: string; userId: string }) =>
      addMemberToTeam(teamId, userId),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({
        queryKey: teamKeys.get(variables.teamId),
      });
      queryClient.invalidateQueries({ queryKey: teamKeys.all });
    },
  });
};

export const useRemoveMemberFromTeamMutation = () => {
  const queryClient = getQueryClient();
  return useMutation({
    mutationFn: ({ teamId, userId }: { teamId: string; userId: string }) =>
      removeMemberFromTeam(teamId, userId),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({
        queryKey: teamKeys.get(variables.teamId),
      });
      queryClient.invalidateQueries({ queryKey: teamKeys.all });
    },
  });
};

export const useAddProjectToTeamMutation = () => {
  const queryClient = getQueryClient();
  return useMutation({
    mutationFn: ({
      teamId,
      projectId,
    }: {
      teamId: string;
      projectId: string;
    }) => addProjectToTeam(teamId, projectId),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({
        queryKey: teamKeys.get(variables.teamId),
      });
      queryClient.invalidateQueries({ queryKey: teamKeys.all });
    },
  });
};

export const useRemoveProjectFromTeamMutation = () => {
  const queryClient = getQueryClient();
  return useMutation({
    mutationFn: ({
      teamId,
      projectId,
    }: {
      teamId: string;
      projectId: string;
    }) => removeProjectFromTeam(teamId, projectId),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({
        queryKey: teamKeys.get(variables.teamId),
      });
      queryClient.invalidateQueries({ queryKey: teamKeys.all });
    },
  });
};
