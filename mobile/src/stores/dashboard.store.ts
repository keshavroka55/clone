import { create } from "zustand";
import { reportApi } from "../api/reports";
import { errorMessage } from "../utils/format";
import type { Overview } from "../types";

interface State { overview: Overview | null; loading: boolean; error: string | null; load: () => Promise<void>; reset: () => void }

export const useDashboardStore = create<State>((set) => ({
  overview: null, loading: false, error: null,
  load: async () => {
    set({ loading: true, error: null });
    try { set({ overview: await reportApi.overview(), loading: false }); }
    catch (e) { set({ error: errorMessage(e, "Could not load dashboard"), loading: false }); }
  },
  reset: () => set({ overview: null, error: null }),
}));
