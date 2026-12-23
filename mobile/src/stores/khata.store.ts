import { create } from "zustand";
import { customerApi } from "../api/khata";
import { errorMessage, toNum } from "../utils/format";
import type { Customer } from "../types";

interface KhataState {
  customers: Customer[];
  loading: boolean;
  error: string | null;
  load: () => Promise<void>;
}

export const useKhataStore = create<KhataState>((set) => ({
  customers: [],
  loading: false,
  error: null,
  load: async () => {
    set({ loading: true, error: null });
    try {
      const customers = await customerApi.list();
      // Who owes the most first
      customers.sort((a, b) => toNum(b.khata?.balance) - toNum(a.khata?.balance) || a.name.localeCompare(b.name));
      set({ customers, loading: false });
    } catch (e) {
      set({ error: errorMessage(e, "Could not load customers"), loading: false });
    }
  },
}));
