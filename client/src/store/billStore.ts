import { create } from "zustand";
import { billApi } from "../api/billApi";
import type {
  Bill,
  BillFilters,
  BillFormData,
  BillPagination,
  BillSummary,
} from "../types/bill.types";

interface BillState {
  // ── Data ──────────────────────────────────────────────────
  bills: Bill[];
  currentBill: Bill | null;
  summary: BillSummary | null;
  pagination: BillPagination;
  filters: BillFilters;

  // ── UI flags ───────────────────────────────────────────────
  loading: boolean;
  submitting: boolean;
  error: string | null;

  // ── Actions ────────────────────────────────────────────────
  setFilters: (filters: Partial<BillFilters>) => void;
  resetFilters: () => void;

  fetchBills: (page?: number) => Promise<void>;
  fetchBillById: (id: number) => Promise<void>;
  createBill: (formData: BillFormData) => Promise<Bill | null>;
  updateBill: (id: number, formData: BillFormData) => Promise<Bill | null>;
  deleteBill: (id: number) => Promise<boolean>;
  fetchSummary: () => Promise<void>;

  clearCurrentBill: () => void;
  clearError: () => void;
}

const DEFAULT_FILTERS: BillFilters = {
  search: "",
  startDate: "",
  endDate: "",
  status: "",
};

const DEFAULT_PAGINATION: BillPagination = {
  page: 1,
  pages: 1,
  total: 0,
};

const useBillStore = create<BillState>((set, get) => ({
  // ── Initial state ──────────────────────────────────────────
  bills: [],
  currentBill: null,
  summary: null,
  pagination: DEFAULT_PAGINATION,
  filters: DEFAULT_FILTERS,
  loading: false,
  submitting: false,
  error: null,

  // ── Filter actions ─────────────────────────────────────────
  setFilters: (filters) =>
    set((state) => ({ filters: { ...state.filters, ...filters } })),

  resetFilters: () => set({ filters: DEFAULT_FILTERS }),

  // ── Fetch all bills ────────────────────────────────────────
  fetchBills: async (page = 1) => {
    set({ loading: true, error: null });
    try {
      const { filters } = get();
      const { data } = await billApi.getAll({ ...filters, page });
      set({
        bills: data.bills,
        pagination: {
          page: data.page,
          pages: data.pages,
          total: data.total,
        },
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to fetch bills";
      set({ error: message });
    } finally {
      set({ loading: false });
    }
  },

  // ── Fetch single bill ──────────────────────────────────────
  fetchBillById: async (id) => {
    set({ loading: true, error: null, currentBill: null });
    try {
      const { data } = await billApi.getById(id);
      set({ currentBill: data });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Bill not found";
      set({ error: message });
    } finally {
      set({ loading: false });
    }
  },

  // ── Create ─────────────────────────────────────────────────
  createBill: async (formData) => {
    set({ submitting: true, error: null });
    try {
      const { data } = await billApi.create(formData);
      return data;
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to create bill";
      set({ error: message });
      return null;
    } finally {
      set({ submitting: false });
    }
  },

  // ── Update ─────────────────────────────────────────────────
  updateBill: async (id, formData) => {
    set({ submitting: true, error: null });
    try {
      const { data } = await billApi.update(id, formData);
      set({ currentBill: data });
      return data;
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to update bill";
      set({ error: message });
      return null;
    } finally {
      set({ submitting: false });
    }
  },

  // ── Delete ─────────────────────────────────────────────────
  deleteBill: async (id) => {
    try {
      await billApi.delete(id);
      set((state) => ({
        bills: state.bills.filter((b) => b.id !== id),
        pagination: {
          ...state.pagination,
          total: state.pagination.total - 1,
        },
      }));
      return true;
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to delete bill";
      set({ error: message });
      return false;
    }
  },

  // ── Summary ────────────────────────────────────────────────
  fetchSummary: async () => {
    try {
      const { data } = await billApi.getSummary();
      set({ summary: data });
    } catch {
      // non-critical — fail silently
    }
  },

  // ── Helpers ────────────────────────────────────────────────
  clearCurrentBill: () => set({ currentBill: null }),
  clearError: () => set({ error: null }),
}));

export default useBillStore;