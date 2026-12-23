import { api } from "./client";
import type { Bill, BillInput, BillPage, BillStatus } from "../types";

export const billApi = {
  list: (params: { search?: string; status?: BillStatus | ""; startDate?: string; endDate?: string; page?: number; limit?: number }) =>
    api.get<BillPage>("/bills", params),
  get: (id: number) => api.get<Bill>(`/bills/${id}`),
  create: (data: BillInput) => api.post<Bill>("/bills", data),
  update: (id: number, data: BillInput) => api.put<Bill>(`/bills/${id}`, data),
  remove: (id: number) => api.del<unknown>(`/bills/${id}`),
};
