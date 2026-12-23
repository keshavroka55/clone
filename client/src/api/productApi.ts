import axiosInstance from "./axiosInstance"; // your existing axios setup
import { ApiResponse } from "../types/api.types";
import type { ProductOption } from "../types/bill.types";
// ─────────────────────────────────────────
// Types
// ─────────────────────────────────────────
export interface ProductSearchResult {
  id: number;
  name: string;
  price: number;
  unit: string;
  stock: number;
}

export interface GetProductsParams {
  q?: string;        // search query
  categoryId?: number;
  isActive?: boolean;
  page?: number;
  limit?: number;
}

// ─────────────────────────────────────────
// API
// ─────────────────────────────────────────
export const productApi = {
  // GET /products/search?q=tomato  ← used in BillForm dropdown
  search: (q: string) =>
    axiosInstance.get<ProductOption[]>("/products/search", {
      params: { q },
    }),

  // GET /products?page=1&limit=20
  getAll: (params?: GetProductsParams) =>
    axiosInstance.get<ApiResponse<ProductSearchResult[]>>("/products", {
      params,
    }),

  // GET /products/:id
  getById: (id: number) =>
    axiosInstance.get<ApiResponse<ProductSearchResult>>(`/products/${id}`),
};