import type { BillStatus } from "../types";

export const statusTone = (s: BillStatus): "success" | "warning" | "danger" =>
  s === "CONFIRMED" ? "success" : s === "DRAFT" ? "warning" : "danger";
