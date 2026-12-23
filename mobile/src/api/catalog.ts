import { api } from "./client";
import type {
  Category, ManualStockReason, Paged, Product, ProductInput, ProductOption, StockAdjustment,
} from "../types";

export const categoryApi = {
  list: () => api.get<Category[]>("/categories"),
  create: (data: { name: string; description?: string }) => api.post<Category>("/categories", data),
  update: (id: number, data: { name?: string; description?: string }) => api.put<Category>(`/categories/${id}`, data),
  remove: (id: number) => api.del<unknown>(`/categories/${id}`),
};

export const productApi = {
  list: (params?: { search?: string; categoryId?: number; lowStock?: boolean }) =>
    api.get<Product[]>("/products", params),
  search: (q: string) => api.get<ProductOption[]>("/products/search", { q }),
  get: (id: number) => api.get<Product>(`/products/${id}`),
  create: (data: ProductInput) => api.post<Product>("/products", data),
  update: (id: number, data: Partial<ProductInput> & { isActive?: boolean }) =>
    api.put<Product>(`/products/${id}`, data),
  remove: (id: number) => api.del<unknown>(`/products/${id}`),
  adjustStock: (id: number, data: { change: number; reason: ManualStockReason; note?: string }) =>
    api.post<{ product: Product; adjustment: StockAdjustment }>(`/products/${id}/adjust-stock`, data),
  history: (id: number, page = 1) =>
    api.get<Paged<StockAdjustment>>(`/products/${id}/stock-history`, { page, limit: 20 }),
};
