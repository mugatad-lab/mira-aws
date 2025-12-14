import { useMutation } from "@tanstack/react-query";
import { getQueryClient } from "@/lib/query-client";
import { boardKeys } from "./keys";
import {
  createBoard,
  updateBoard,
  deleteBoard,
  createBoardColumn,
  createBoardColumnsBatch,
  updateBoardColumn,
  deleteBoardColumn,
} from "./board";
import {
  CreateBoardRequest,
  UpdateBoardRequest,
  CreateBoardColumnRequest,
  UpdateBoardColumnRequest,
} from "@/hooks/types";

// Board Mutations

export const useCreateBoardMutation = () => {
  const queryClient = getQueryClient();

  return useMutation({
    mutationFn: (board: CreateBoardRequest) => createBoard(board),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: boardKeys.all });
    },
  });
};

export const useUpdateBoardMutation = () => {
  const queryClient = getQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      updates,
    }: {
      id: string;
      updates: UpdateBoardRequest;
    }) => updateBoard(id, updates),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: boardKeys.get(variables.id) });
      queryClient.invalidateQueries({ queryKey: boardKeys.all });
    },
  });
};

export const useDeleteBoardMutation = () => {
  const queryClient = getQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteBoard(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: boardKeys.all });
    },
  });
};

// Column Mutations

export const useCreateBoardColumnMutation = () => {
  const queryClient = getQueryClient();

  return useMutation({
    mutationFn: ({
      boardId,
      column,
    }: {
      boardId: string;
      column: CreateBoardColumnRequest;
    }) => createBoardColumn(boardId, column),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({
        queryKey: boardKeys.get(variables.boardId),
      });
      queryClient.invalidateQueries({ queryKey: boardKeys.all });
    },
  });
};

export const useCreateBoardColumnsBatchMutation = () => {
  const queryClient = getQueryClient();

  return useMutation({
    mutationFn: ({
      boardId,
      columns,
    }: {
      boardId: string;
      columns: CreateBoardColumnRequest[];
    }) => createBoardColumnsBatch(boardId, columns),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({
        queryKey: boardKeys.get(variables.boardId),
      });
      queryClient.invalidateQueries({ queryKey: boardKeys.all });
    },
  });
};

export const useUpdateBoardColumnMutation = () => {
  const queryClient = getQueryClient();
  return useMutation({
    mutationFn: ({
      boardId,
      columnId,
      updates,
    }: {
      boardId: string;
      columnId: string;
      updates: UpdateBoardColumnRequest;
    }) => updateBoardColumn(boardId, columnId, updates),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({
        queryKey: boardKeys.get(variables.boardId),
      });
      queryClient.invalidateQueries({ queryKey: boardKeys.all });
    },
  });
};

export const useDeleteBoardColumnMutation = () => {
  const queryClient = getQueryClient();
  return useMutation({
    mutationFn: ({
      boardId,
      columnId,
    }: {
      boardId: string;
      columnId: string;
    }) => deleteBoardColumn(boardId, columnId),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({
        queryKey: boardKeys.get(variables.boardId),
      });
      queryClient.invalidateQueries({ queryKey: boardKeys.all });
    },
  });
};
