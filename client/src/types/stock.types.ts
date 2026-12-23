export type StockAdjustmentReason =
  | "INITIAL"
  | "RESTOCK"
  | "SALE"
  | "SALE_REVERSAL"
  | "DAMAGE"
  | "CORRECTION"
  | "OTHER";

/** Reasons a user can choose when adjusting stock by hand */
export type ManualStockReason = "RESTOCK" | "DAMAGE" | "CORRECTION" | "OTHER";

export interface StockAdjustment {
  id: number;
  change: number;
  previousStock: number;
  newStock: number;
  reason: StockAdjustmentReason;
  note: string | null;
  createdAt: string;
  productId: number;
  product?: { id: number; name: string; unit: string };
}

export interface StockHistoryPage {
  items: StockAdjustment[];
  total: number;
  page: number;
  pages: number;
}

export interface AdjustStockPayload {
  change: number;
  reason?: ManualStockReason;
  note?: string;
}
