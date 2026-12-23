import api from "../api/axiosInstance";
import type { StoreProfile, UpsertStoreProfilePayload } from "../types/storeProfile.types";

export const storeProfileService = {
  getMine: async (): Promise<StoreProfile | null> => {
    const response = await api.get<StoreProfile | null>("/store-profile/me");
    return response.data;
  },

  saveMine: async (payload: UpsertStoreProfilePayload): Promise<StoreProfile> => {
    const response = await api.put<StoreProfile>("/store-profile/me", payload);
    return response.data;
  },
};
