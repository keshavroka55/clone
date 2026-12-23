import axiosInstance from "./axiosInstance";
import type {
  Bill,
  BillFormData,
  BillListResponse,
  BillSummary,
} from "../types/bill.types";

export interface GetBillsParams {
  search?: string;
  startDate?: string;
  endDate?: string;
  status?: string;
  page?: number;
  limit?: number;
}

export const billApi = {
  getAll: (params: GetBillsParams) =>
    axiosInstance.get<BillListResponse>("/bills", { params }),

  getById: (id: number) =>
    axiosInstance.get<Bill>(`/bills/${id}`),

  create: (data: BillFormData) =>
    axiosInstance.post<Bill>("/bills", data),

  update: (id: number, data: BillFormData) =>
    axiosInstance.put<Bill>(`/bills/${id}`, data),

  delete: (id: number) =>
    axiosInstance.delete(`/bills/${id}`),

  getSummary: () =>
    axiosInstance.get<BillSummary>("/bills/summary"),
};