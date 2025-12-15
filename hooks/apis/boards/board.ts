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

const toId = (v: any): string =>
  v === undefined || v === null ? "" : String(v);

const transformBoardColumn = (c: any): BoardColumn => ({
  ...(c || {}),
  id: toId(c?.id),
});

const transformBoard = (b: any): Board => ({
  ...(b || {}),
  id: toId(b?.id),
  projectId: toId(b?.projectId ?? b?.project_id ?? b?.project?.id),
  boardColumns: Array.isArray(b?.boardColumns)
    ? b.boardColumns.map(transformBoardColumn)
    : Array.isArray(b?.columns)
    ? b.columns.map(transformBoardColumn)
    : [],
});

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
  const boards = Array.isArray(data?.boards)
    ? data.boards.map(transformBoard)
    : [];
  const total = typeof data?.total === "number" ? data.total : boards.length;
  return { boards, total };
};

export const getBoardById = async (id: string): Promise<Board> => {
  const { data } = await axiosInstance.get(ENDPOINTS.boards.get(id));
  return transformBoard(data);
};

export const createBoard = async (
  board: CreateBoardRequest
): Promise<Board> => {
  const { data } = await axiosInstance.post(ENDPOINTS.boards.create, board);
  return transformBoard(data);
};

export const updateBoard = async (
  id: string,
  updates: UpdateBoardRequest
): Promise<Board> => {
  const { data } = await axiosInstance.patch(
    ENDPOINTS.boards.update(id),
    updates
  );
  return transformBoard(data);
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
