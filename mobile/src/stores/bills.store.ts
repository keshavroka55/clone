import { create } from "zustand";
import { billApi } from "../api/bills";
import { errorMessage } from "../utils/format";
import type { Bill, BillStatus } from "../types";

interface BillsState {
  bills: Bill[];
  page: number;
  pages: number;
  total: number;
  search: string;
  status: BillStatus | "";
  loading: boolean;
  loadingMore: boolean;
  error: string | null;
  setFilters: (f: { search?: string; status?: BillStatus | "" }) => void;
  load: () => Promise<void>;
  loadMore: () => Promise<void>;
}

const PAGE_SIZE = 20;

export const useBillsStore = create<BillsState>((set, get) => ({
  bills: [],
  page: 1,
  pages: 1,
  total: 0,
  search: "",
  status: "",
  loading: false,
  loadingMore: false,
  error: null,

  setFilters: (f) => set((s) => ({ search: f.search ?? s.search, status: f.status ?? s.status })),

  load: async () => {
    const { search, status } = get();
    set({ loading: true, error: null });
    try {
      const data = await billApi.list({ search: search.trim(), status, page: 1, limit: PAGE_SIZE });
      set({ bills: data.bills, page: data.page, pages: data.pages, total: data.total, loading: false });
    } catch (e) {
      set({ error: errorMessage(e, "Could not load bills"), loading: false });
    }
  },

  loadMore: async () => {
    const { page, pages, loadingMore, loading, search, status } = get();
    if (loadingMore || loading || page >= pages) return;
    set({ loadingMore: true });
    try {
      const data = await billApi.list({ search: search.trim(), status, page: page + 1, limit: PAGE_SIZE });
      set((s) => ({ bills: [...s.bills, ...data.bills], page: data.page, pages: data.pages, loadingMore: false }));
    } catch (e) {
      set({ error: errorMessage(e, "Could not load more bills"), loadingMore: false });
    }
  },
}));
