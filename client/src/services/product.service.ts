// src/services/product.service.ts
import api from "../api/axiosInstance";
import { Product, CreateProductPayload, UpdateProductPayload } from "../types/product.types";
import type { AdjustStockPayload, StockAdjustment, StockHistoryPage } from "../types/stock.types";

export const productService = {
  getAll: async (params?: {
    categoryId?: number;
    search?: string;
    lowStock?: boolean;
  }): Promise<Product[]> => {
    const response = await api.get<Product[]>("/products", { params });
    return response.data;
  },

  search: async (q: string): Promise<Product[]> => {
    const response = await api.get<Product[]>("/products/search", { params: { q } });
    return response.data;
  },

  getLowStock: async (): Promise<Product[]> => {
    const response = await api.get<Product[]>("/products/low-stock");
    return response.data;
  },

  getById: async (id: number): Promise<Product> => {
    const response = await api.get<Product>(`/products/${id}`);
    return response.data;
  },

  create: async (payload: CreateProductPayload): Promise<Product> => {
    const response = await api.post<Product>("/products", payload);
    return response.data;
  },

  update: async (id: number, payload: UpdateProductPayload): Promise<Product> => {
    const response = await api.put<Product>(`/products/${id}`, payload);
    return response.data;
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/products/${id}`);
  },

  /** Restock / damage / count correction. `change` is signed (+ in, - out). */
  adjustStock: async (
    id: number,
    payload: AdjustStockPayload
  ): Promise<{ product: Product; adjustment: StockAdjustment }> => {
    const response = await api.post<{ product: Product; adjustment: StockAdjustment }>(
      `/products/${id}/adjust-stock`,
      payload
    );
    return response.data;
  },

  getStockHistory: async (
    id: number,
    params?: { page?: number; limit?: number }
  ): Promise<StockHistoryPage> => {
    const response = await api.get<StockHistoryPage>(`/products/${id}/stock-history`, { params });
    return response.data;
  },
};