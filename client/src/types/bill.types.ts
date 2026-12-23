export type BillStatus = "DRAFT" | "CONFIRMED" | "CANCELLED";

export const BILL_STATUS: Record<BillStatus, BillStatus> = {
  DRAFT: "DRAFT",
  CONFIRMED: "CONFIRMED",
  CANCELLED: "CANCELLED",
};

export interface BillItem {
  id?: number;
  serialNo?: number;
  productId: number | null;
  description: string;
  quantity: number | string;
  unit: string;
  rate: number | string;
  amount: number;
}

export interface Bill {
  id: number;
  billNumber: string;
  customerName: string;
  customerAddress: string | null;
  customerPAN: string | null;
  saleDate: string;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  paidAmount: number;
  amountInWords: string | null;
  note: string | null;
  status: BillStatus;
  createdAt: string;
  updatedAt: string;
  createdBy: { name: string };
  items: BillItem[];
}

export interface BillFormData {
  customerName: string;
  customerAddress: string;
  customerPAN: string;
  saleDate: string;
  paidAmount: number | string;
  items: BillItem[];
  note: string;
  status: BillStatus;
}

export interface BillFilters {
  search: string;
  startDate: string;
  endDate: string;
  status: BillStatus | "";
}

export interface BillPagination {
  page: number;
  pages: number;
  total: number;
}

export interface BillSummaryEntry {
  total: number;
  count: number;
}

export interface BillSummary {
  daily: BillSummaryEntry;
  weekly: BillSummaryEntry;
  monthly: BillSummaryEntry;
}

export interface BillListResponse {
  bills: Bill[];
  page: number;
  pages: number;
  total: number;
}

// Product shape returned from /products/search
export interface ProductOption {
  id: number;
  name: string;
  price: number | string;
  unit: string;
  stock: number;
}

export const DEFAULT_BILL_ITEM: BillItem = {
  productId: null,
  description: "",
  quantity: 1,
  unit: "kg",
  rate: "",
  amount: 0,
};

export const DEFAULT_BILL_FORM: BillFormData = {
  customerName: "",
  customerAddress: "",
  customerPAN: "",
  saleDate: new Date().toISOString().split("T")[0],
  paidAmount: 0,
  items: [{ ...DEFAULT_BILL_ITEM }],
  note: "",
  status: "CONFIRMED",
};