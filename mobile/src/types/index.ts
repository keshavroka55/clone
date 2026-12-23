/** Decimal columns are serialised as strings by Prisma; ints as numbers. */
export type Decimal = string | number;

export interface User {
  id: number;
  name: string;
  email: string;
  role: "ADMIN";
  storeProfileCompleted?: boolean;
  tokenExpiresAt?: string | null;
}

export interface StoreProfile {
  id: number;
  storeName: string;
  address: string;
  phone: string;
  pan: string;
}

export interface Category {
  id: number;
  name: string;
  description: string | null;
  isActive: boolean;
  _count?: { products: number };
}

export interface Product {
  id: number;
  name: string;
  description: string | null;
  price: Decimal;
  stock: number;
  lowStockAlert: number;
  unit: string;
  isActive: boolean;
  categoryId: number;
  category: { id: number; name: string };
}

export interface ProductOption {
  id: number;
  name: string;
  price: Decimal;
  stock: number;
  unit: string;
  category: { id: number; name: string };
}

export interface ProductInput {
  name: string;
  description?: string;
  price: number;
  stock?: number;
  lowStockAlert?: number;
  unit: string;
  categoryId: number;
}

export type StockReason =
  | "INITIAL" | "RESTOCK" | "SALE" | "SALE_REVERSAL" | "DAMAGE" | "CORRECTION" | "OTHER";
export type ManualStockReason = "RESTOCK" | "DAMAGE" | "CORRECTION" | "OTHER";

export interface StockAdjustment {
  id: number;
  change: number;
  previousStock: number;
  newStock: number;
  reason: StockReason;
  note: string | null;
  createdAt: string;
  product?: { id: number; name: string; unit: string };
}

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  pages: number;
}

export interface Sale {
  id: number;
  quantitySold: number;
  unitPrice: Decimal;
  totalRevenue: Decimal;
  saleDate: string;
  note: string | null;
  product: { id: number; name: string; unit: string };
  category: { id: number; name: string };
}

export type BillStatus = "DRAFT" | "CONFIRMED" | "CANCELLED";

export interface BillItem {
  id?: number;
  productId: number | null;
  description: string;
  quantity: Decimal;
  unit: string;
  rate: Decimal;
  amount?: Decimal;
}

export interface Bill {
  id: number;
  billNumber: string;
  customerName: string;
  customerAddress: string | null;
  customerPAN: string | null;
  saleDate: string;
  subtotal: Decimal;
  totalAmount: Decimal;
  paidAmount: Decimal;
  amountInWords: string | null;
  note: string | null;
  status: BillStatus;
  items: BillItem[];
}

export interface BillInput {
  customerName: string;
  customerAddress?: string;
  customerPAN?: string;
  saleDate: string;
  paidAmount: number;
  note?: string;
  status: BillStatus;
  items: { productId: number | null; description: string; quantity: number; unit: string; rate: number }[];
}

export interface BillPage {
  bills: Bill[];
  total: number;
  page: number;
  pages: number;
}

export interface KhataSummary {
  id: number;
  totalCredit: Decimal;
  totalPaid: Decimal;
  balance: Decimal;
}

export interface Customer {
  id: number;
  name: string;
  phone: string;
  address: string | null;
  isActive: boolean;
  khata?: KhataSummary | null;
}

export interface KhataEntry {
  id: number;
  type: "CREDIT" | "DEBIT";
  amount: Decimal;
  note: string | null;
  entryDate: string;
  bill?: {
    id: number;
    billNumber?: string;
    totalAmount: Decimal;
    items?: { id: number; description: string; quantity: Decimal; unit: string }[];
  } | null;
}

export interface KhataLedger {
  khata: KhataSummary & { customerId: number };
  entries: KhataEntry[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
}

export interface BulkPurchasePayment {
  id: number;
  amount: Decimal;
  paymentDate: string;
  note: string | null;
}

export interface BulkPurchase {
  id: number;
  sellerName: string;
  productsSummary: string;
  purchaseDate: string;
  totalAmount: Decimal;
  paidAmount: Decimal;
  remainingAmount: Decimal;
  note: string | null;
  payments?: BulkPurchasePayment[];
  _count?: { payments: number };
}

export interface BulkPurchasePage {
  purchases: BulkPurchase[];
  total: number;
  page: number;
  pages: number;
}

export interface PeriodTotals { total: number; count: number }
export interface PeriodSummary { billed: PeriodTotals; quickSales: PeriodTotals; total: number }

export interface TopProduct {
  id: number;
  name: string;
  unit: string;
  category: string;
  total_sold: number;
  total_revenue: number;
}

export interface Overview {
  inventory: { lowStockCount: number; outOfStockCount: number; lowStock: { id: number; name: string; stock: number; unit: string }[] };
  khata: { outstandingTotal: number; customersWithBalance: number };
  bills: { draftCount: number };
}

export interface CategorySale { id: number; category: string; total_sold: number; total_revenue: number }
export interface MonthlySale { month: string; month_number: number; total_qty: number; total_revenue: number }
