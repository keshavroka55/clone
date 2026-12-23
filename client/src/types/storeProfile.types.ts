export interface StoreProfile {
  id: number;
  storeName: string;
  address: string;
  phone: string;
  pan: string;
  createdAt: string;
  updatedAt: string;
}

export interface UpsertStoreProfilePayload {
  storeName: string;
  address: string;
  phone: string;
  pan: string;
}
