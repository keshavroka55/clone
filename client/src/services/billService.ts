import type { BillItem, BillFormData, BillStatus, ProductOption } from "../types/bill.types";
import { DEFAULT_BILL_ITEM } from "../types/bill.types";

// ── Amount calculations ─────────────────────────────────────────────────────

export function calcItemAmount(quantity: number | string, rate: number | string): number {
  const q = parseFloat(String(quantity)) || 0;
  const r = parseFloat(String(rate)) || 0;
  return parseFloat((q * r).toFixed(2));
}

export interface Totals {
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
}

export function calcTotals(items: BillItem[]): Totals {
  const subtotal = items.reduce(
    (sum, item) => sum + (parseFloat(String(item.amount)) || 0),
    0
  );
  return {
    subtotal: parseFloat(subtotal.toFixed(2)),
    taxAmount: 0,
    totalAmount: parseFloat(subtotal.toFixed(2)),
  };
}

// ── Item list helpers ───────────────────────────────────────────────────────

export function addItemRow(items: BillItem[]): BillItem[] {
  return [...items, { ...DEFAULT_BILL_ITEM }];
}

export function removeItemRow(items: BillItem[], index: number): BillItem[] {
  return items.filter((_, i) => i !== index);
}

export function updateItemField(
  items: BillItem[],
  index: number,
  fields: Partial<BillItem>
): BillItem[] {
  return items.map((item, i) => {
    if (i !== index) return item;
    const updated: BillItem = { ...item, ...fields };
    updated.amount = calcItemAmount(updated.quantity, updated.rate);
    return updated;
  });
}

export function applyProductToItem(
  items: BillItem[],
  index: number,
  product: ProductOption
): BillItem[] {
  return updateItemField(items, index, {
    description: product.name,
    rate: product.price,
    unit: product.unit,
    productId: product.id,
  });
}

// ── Number → words (Nepali lakh/crore system) ───────────────────────────────

const ones: string[] = [
  "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
  "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
  "Seventeen", "Eighteen", "Nineteen",
];
const tensWords: string[] = [
  "", "", "Twenty", "Thirty", "Forty", "Fifty",
  "Sixty", "Seventy", "Eighty", "Ninety",
];

function toWords(n: number): string {
  if (n === 0) return "Zero";
  if (n < 20) return ones[n];
  if (n < 100)
    return tensWords[Math.floor(n / 10)] + (n % 10 ? " " + ones[n % 10] : "");
  if (n < 1_000)
    return ones[Math.floor(n / 100)] + " Hundred" + (n % 100 ? " " + toWords(n % 100) : "");
  if (n < 100_000)
    return toWords(Math.floor(n / 1_000)) + " Thousand" + (n % 1_000 ? " " + toWords(n % 1_000) : "");
  if (n < 10_000_000)
    return toWords(Math.floor(n / 100_000)) + " Lakh" + (n % 100_000 ? " " + toWords(n % 100_000) : "");
  return (
    toWords(Math.floor(n / 10_000_000)) +
    " Crore" +
    (n % 10_000_000 ? " " + toWords(n % 10_000_000) : "")
  );
}

export function amountToWords(amount: number | string): string {
  const num = parseFloat(String(amount)) || 0;
  const rupees = Math.floor(num);
  const paise = Math.round((num % 1) * 100);
  let result = toWords(rupees) + " Rupees";
  if (paise > 0) result += " and " + toWords(paise) + " Paisa";
  return result + " Only";
}

// ── Build final payload before API call ─────────────────────────────────────

export function buildBillPayload(
  formData: BillFormData,
  status: BillStatus
): BillFormData & Totals {
  const validItems = formData.items
    .filter((item) => String(item.description).trim() !== "")
    .map((item, idx) => ({ ...item, serialNo: idx + 1 }));

  const totals = calcTotals(validItems);
  const normalizedPaid = Math.max(0, Number(formData.paidAmount) || 0);

  return {
    ...formData,
    status,
    paidAmount: Number(Math.min(normalizedPaid, totals.totalAmount).toFixed(2)),
    items: validItems,
    ...totals,
  };
}