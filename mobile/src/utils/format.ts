/** Prisma Decimals arrive from the API as strings ("500.00"); normalise to number. */
export const toNum = (value: unknown): number => {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
};

/** Indian digit grouping (12,34,567.50) without relying on Intl support. */
export const groupIndian = (value: number, maxDecimals = 2): string => {
  const negative = value < 0;
  const fixed = Math.abs(value).toFixed(maxDecimals);
  const [intPart, decPart] = fixed.split(".");
  const last3 = intPart.slice(-3);
  const rest = intPart.slice(0, -3);
  const grouped = rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + last3 : last3;
  const dec = decPart && Number(decPart) !== 0 ? "." + decPart.replace(/0+$/, "") : "";
  return (negative ? "-" : "") + grouped + dec;
};

export const formatMoney = (value: unknown, maxDecimals = 2): string =>
  `Rs. ${groupIndian(toNum(value), maxDecimals)}`;

/** Short form for big dashboard numbers: Rs. 1.2L, Rs. 45K */
export const formatMoneyShort = (value: unknown): string => {
  const n = toNum(value);
  if (Math.abs(n) >= 10000000) return `Rs. ${(n / 10000000).toFixed(1)}Cr`;
  if (Math.abs(n) >= 100000) return `Rs. ${(n / 100000).toFixed(1)}L`;
  if (Math.abs(n) >= 10000) return `Rs. ${(n / 1000).toFixed(1)}K`;
  return formatMoney(n, 0);
};

export const formatQty = (value: unknown): string => groupIndian(toNum(value), 3);

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** 2026-12-20 / ISO timestamp → "20 Dec 2026" (uses the date part as stored) */
export const formatDate = (value?: string | null): string => {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

const pad = (n: number) => String(n).padStart(2, "0");

/** Local calendar date as YYYY-MM-DD – the same shape the web app sends for bill/sale dates */
export const toDateOnly = (d: Date = new Date()): string =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const daysAgo = (n: number): string => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return toDateOnly(d);
};

export const startOfMonth = (): string => {
  const d = new Date();
  return toDateOnly(new Date(d.getFullYear(), d.getMonth(), 1));
};

export const isValidDateOnly = (value: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value + "T00:00:00");
  return !Number.isNaN(d.getTime()) && toDateOnly(d) === value;
};

export const errorMessage = (e: unknown, fallback = "Something went wrong"): string =>
  e instanceof Error && e.message ? e.message : fallback;

/** Keep only digits and one decimal point while typing */
export const sanitizeDecimal = (text: string): string => {
  const cleaned = text.replace(/[^0-9.]/g, "");
  const firstDot = cleaned.indexOf(".");
  return firstDot === -1 ? cleaned : cleaned.slice(0, firstDot + 1) + cleaned.slice(firstDot + 1).replace(/\./g, "");
};

export const sanitizeInt = (text: string): string => text.replace(/[^0-9]/g, "");
