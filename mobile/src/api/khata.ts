import { api } from "./client";
import type { Customer, KhataLedger, KhataSummary } from "../types";

export const customerApi = {
  list: () => api.get<Customer[]>("/customers"),
  search: (q: string) => api.get<Customer[]>("/customers/search", { q }),
  get: (id: number) => api.get<Customer>(`/customers/${id}`),
  create: (data: { name: string; phone: string; address?: string }) =>
    api.post<{ customer: Customer; khata: KhataSummary }>("/customers", data),
  update: (id: number, data: { name?: string; phone?: string; address?: string }) =>
    api.put<Customer>(`/customers/${id}`, data),
  deactivate: (id: number) => api.del<unknown>(`/customers/${id}`),
};

export const khataApi = {
  ledger: (customerId: number, page = 1) =>
    api.get<KhataLedger>(`/khata/customer/${customerId}`, { page, limit: 20 }),
  addPayment: (data: { customerId: number; amount: number; note?: string }) =>
    api.post<unknown>("/khata/payment", data),
  addCredit: (data: { customerId: number; billId?: number; amount?: number; note?: string }) =>
    api.post<unknown>("/khata/credit", data),
  reverse: (entryId: number, reason: string) => api.post<unknown>(`/khata/reverse/${entryId}`, { reason }),
};
