import { axiosInstance } from "@/lib/axios-instance";
import { ENDPOINTS } from "../endpoints";
import {
  Board,
  BoardColumn,
  CreateBoardRequest,
  UpdateBoardRequest,
  CreateBoardColumnRequest,
  UpdateBoardColumnRequest,
} from "@/hooks/types";

/**
 * Fetches a list of boards, optionally filtered.
 * @param filters - Optional filters to apply to the query.
 * @returns A promise that resolves to the list of boards.
 */
export const getBoards = async (
  filters?: Record<string, string>
): Promise<{ boards: Board[]; total: number }> => {
  const { data } = await axiosInstance.get(ENDPOINTS.boards.all, {
    params: filters,
  });
  return { boards: data.boards, total: data.total };
};

export const getBoardById = async (id: string): Promise<Board> => {
  const { data } = await axiosInstance.get(ENDPOINTS.boards.get(id));
  return data;
};

export const createBoard = async (
  board: CreateBoardRequest
): Promise<Board> => {
  const { data } = await axiosInstance.post(ENDPOINTS.boards.create, board);
  return data;
};

export const updateBoard = async (
  id: string,
  updates: UpdateBoardRequest
): Promise<Board> => {
  const { data } = await axiosInstance.patch(
    ENDPOINTS.boards.update(id),
    updates
  );
  return data;
};

export const deleteBoard = async (id: string): Promise<void> => {
  await axiosInstance.delete(ENDPOINTS.boards.delete(id));
};

// Column Operations

export const createBoardColumn = async (
  boardId: string,
  column: CreateBoardColumnRequest
): Promise<BoardColumn> => {
  const { data } = await axiosInstance.post(
    ENDPOINTS.boards.createColumn(boardId),
    column
  );
  return data;
};

export const createBoardColumnsBatch = async (
  boardId: string,
  columns: CreateBoardColumnRequest[]
): Promise<BoardColumn[]> => {
  const { data } = await axiosInstance.post(
    ENDPOINTS.boards.createColumnsBatch(boardId),
    { columns }
  );
  return data;
};

export const updateBoardColumn = async (
  boardId: string,
  columnId: string,
  updates: UpdateBoardColumnRequest
): Promise<BoardColumn> => {
  const { data } = await axiosInstance.patch(
    ENDPOINTS.boards.updateColumn(boardId, columnId),
    updates
  );
  return data;
};

export const deleteBoardColumn = async (
  boardId: string,
  columnId: string
): Promise<void> => {
  await axiosInstance.delete(ENDPOINTS.boards.deleteColumn(boardId, columnId));
};
