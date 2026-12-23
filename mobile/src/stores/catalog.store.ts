import { create } from "zustand";
import { categoryApi, productApi } from "../api/catalog";
import { errorMessage } from "../utils/format";
import type { Category, Product } from "../types";

interface CatalogState {
  products: Product[];
  categories: Category[];
  loading: boolean;
  error: string | null;
  loadProducts: () => Promise<void>;
  loadCategories: () => Promise<void>;
  /** Replace one product in the list (after edit / stock change) */
  upsertProduct: (product: Product) => void;
}

export const useCatalogStore = create<CatalogState>((set) => ({
  products: [],
  categories: [],
  loading: false,
  error: null,

  // Filtering/search happens on the device: a grocery catalogue is a few hundred rows
  loadProducts: async () => {
    set({ loading: true, error: null });
    try {
      set({ products: await productApi.list(), loading: false });
    } catch (e) {
      set({ error: errorMessage(e, "Could not load products"), loading: false });
    }
  },

  loadCategories: async () => {
    try {
      set({ categories: await categoryApi.list() });
    } catch (e) {
      set({ error: errorMessage(e, "Could not load categories") });
    }
  },

  upsertProduct: (product) =>
    set((s) => ({
      products: s.products.some((p) => p.id === product.id)
        ? s.products.map((p) => (p.id === product.id ? { ...p, ...product } : p))
        : [...s.products, product],
    })),
}));
