import { axiosInstance } from "@/lib/axios-instance";
import { ENDPOINTS } from "../endpoints";
import { CreateUserRequest, UpdateUserRequest, User } from "@/hooks/types";

/**
 * Fetches a list of users, optionally filtered.
 * @param filters - Optional filters to apply to the query.
 * @returns A promise that resolves to the list of users.
 */

export const transformUsers = (data: any): User => {
  return {
    ...data,
    name: data.display_name,
    initials: data.display_name
      .split(" ")
      .map((n: string) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2),
  };
};
export const getUsers = async (
  filters?: Record<string, string>
): Promise<{ users: User[]; total: number }> => {
  const { data } = await axiosInstance.get(ENDPOINTS.users.all, {
    params: filters,
  });
  return { users: data.users.map(transformUsers), total: data.total };
};

export const getUserById = async (id: string): Promise<User> => {
  const { data } = await axiosInstance.get(ENDPOINTS.users.get(id));
  return transformUsers(data);
};

export const createUser = async (user: CreateUserRequest): Promise<User> => {
  const { data } = await axiosInstance.post(ENDPOINTS.users.create, user);
  return transformUsers(data);
};

export const updateUser = async (
  id: string,
  updates: UpdateUserRequest
): Promise<User> => {
  const { data } = await axiosInstance.patch(
    ENDPOINTS.users.update(id),
    updates
  );
  return transformUsers(data);
};

export const deleteUser = async (id: string): Promise<void> => {
  await axiosInstance.delete(ENDPOINTS.users.delete(id));
};
