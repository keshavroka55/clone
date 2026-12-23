// src/store/khataStore.ts

import { create } from 'zustand';
import type { KhataDetail, KhataEntry, KhataSummary } from '../types/khata.types';
import * as khataService from '../services/khataService';

interface KhataState {
  khataDetail: KhataDetail | null;
  isLoading: boolean;
  isPaymentLoading: boolean;
  isCreditLoading: boolean;
  error: string | null;
  currentPage: number;

  // Actions
  loadKhata: (customerId: number, page?: number) => Promise<void>;
  recordPayment: (customerId: number, amount: number, note?: string) => Promise<void>;
  recordCredit: (payload: {
    customerId: number;
    billId?: number;
    amount?: number;
    note?: string;
    entryDate?: string;
  }) => Promise<void>;
  clearKhata: () => void;
}

export const useKhataStore = create<KhataState>((set, get) => ({
  khataDetail: null,
  isLoading: false,
  isPaymentLoading: false,
  isCreditLoading: false,
  error: null,
  currentPage: 1,

  loadKhata: async (customerId, page = 1) => {
    set({ isLoading: true, error: null, currentPage: page });
    try {
      const data = await khataService.fetchKhataByCustomer(customerId, page);
      set({ khataDetail: data, isLoading: false });
    } catch (err) {
      set({ error: (err as Error).message, isLoading: false });
    }
  },

  recordPayment: async (customerId, amount, note) => {
    set({ isPaymentLoading: true, error: null });
    try {
      const { khata } = await khataService.addPayment({
        customerId,
        amount,
        note,
      });

      // Optimistically update the summary totals without refetching
      set((state) => {
        if (!state.khataDetail) return { isPaymentLoading: false };
        return {
          isPaymentLoading: false,
          khataDetail: {
            ...state.khataDetail,
            khata: {
              ...state.khataDetail.khata,
              totalPaid: khata.totalPaid,
              balance: khata.balance,
            },
          },
        };
      });

      // Reload first page entries to show the new payment entry
      await get().loadKhata(customerId, 1);
    } catch (err) {
      set({ error: (err as Error).message, isPaymentLoading: false });
      throw err;
    }
  },

  recordCredit: async (payload) => {
    set({ isCreditLoading: true, error: null });
    try {
      const { khata } = await khataService.addCreditEntry(payload);

      set((state) => {
        if (!state.khataDetail) return { isCreditLoading: false };
        return {
          isCreditLoading: false,
          khataDetail: {
            ...state.khataDetail,
            khata: {
              ...state.khataDetail.khata,
              totalCredit: khata.totalCredit,
              balance: khata.balance,
            },
          },
        };
      });

      await get().loadKhata(payload.customerId, 1);
    } catch (err) {
      set({ error: (err as Error).message, isCreditLoading: false });
      throw err;
    }
  },

  clearKhata: () => set({ khataDetail: null, currentPage: 1, error: null }),
}));