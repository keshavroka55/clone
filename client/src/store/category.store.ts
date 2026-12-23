import { create } from "zustand";
import { Category, CreateCategoryPayload, UpdateCategoryPayload } from "../types/category.types";
import { categoryService } from "../services/category.service";

interface CategoryState {
  categories: Category[];
  loading: boolean;
  error: string | null;

  fetchCategories: () => Promise<void>;
  createCategory: (payload: CreateCategoryPayload) => Promise<void>;
  updateCategory: (id: number, payload: UpdateCategoryPayload) => Promise<void>;
  deleteCategory: (id: number) => Promise<void>;
  clearError: () => void;
}

export const useCategoryStore = create<CategoryState>((set) => ({
  categories: [],
  loading: false,
  error: null,

  fetchCategories: async () => {
    set({ loading: true, error: null });
    try {
      const categories = await categoryService.getAll();
      set({ categories, loading: false });
    } catch (error: any) {
      set({ error: error.message, loading: false });
    }
  },

  createCategory: async (payload) => {
    set({ loading: true, error: null });
    try {
      const newCategory = await categoryService.create(payload);
      // add to list without refetching
      set((state) => ({
        categories: [...state.categories, newCategory],
        loading: false,
      }));
    } catch (error: any) {
      set({ error: error.message, loading: false });
      throw error; // re-throw so the page can catch it for toast
    }
  },

  updateCategory: async (id, payload) => {
    set({ loading: true, error: null });
    try {
      const updated = await categoryService.update(id, payload);
      // update in list without refetching
      set((state) => ({
        categories: state.categories.map((c) => (c.id === id ? updated : c)),
        loading: false,
      }));
    } catch (error: any) {
      set({ error: error.message, loading: false });
      throw error;
    }
  },

  deleteCategory: async (id) => {
    set({ loading: true, error: null });
    try {
      await categoryService.delete(id);
      // remove from list without refetching
      set((state) => ({
        categories: state.categories.filter((c) => c.id !== id),
        loading: false,
      }));
    } catch (error: any) {
      set({ error: error.message, loading: false });
      throw error;
    }
  },

  clearError: () => set({ error: null }),
}));