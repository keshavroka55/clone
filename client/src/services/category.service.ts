// src/services/category.service.ts
import api from "../api/axiosInstance";
import { Category, CreateCategoryPayload, UpdateCategoryPayload } from "../types/category.types";

export const categoryService = {
  getAll: async (): Promise<Category[]> => {
    const response = await api.get<Category[]>("/categories");
    return response.data;
  },

  getById: async (id: number): Promise<Category> => {
    const response = await api.get<Category>(`/categories/${id}`);
    return response.data;
  },

  create: async (payload: CreateCategoryPayload): Promise<Category> => {
    const response = await api.post<Category>("/categories", payload);
    return response.data;
  },

  update: async (id: number, payload: UpdateCategoryPayload): Promise<Category> => {
    const response = await api.put<Category>(`/categories/${id}`, payload);
    return response.data;
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/categories/${id}`);
  },
};