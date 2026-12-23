import { api, request } from "./client";
import type { StoreProfile, User } from "../types";

export const authApi = {
  // /auth/login returns { token, user } without the usual envelope
  login: (email: string, password: string) =>
    request<{ token: string; user: User }>("POST", "/auth/login", { body: { email, password }, auth: false }),
  me: () => api.get<User>("/auth/me"),
  logout: () => api.post<{ message: string }>("/auth/logout"),
  changePassword: (currentPassword: string, newPassword: string) =>
    api.put<{ message: string }>("/auth/change-password", { currentPassword, newPassword }),
};

export const storeProfileApi = {
  get: () => api.get<StoreProfile | null>("/store-profile/me"),
  save: (data: Omit<StoreProfile, "id">) => api.put<StoreProfile>("/store-profile/me", data),
};
