import { tr } from "../../prefs";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../ui/dialog";
import { productService } from "../../services/product.service";
import type { Product } from "../../types/product.types";
import type { StockAdjustment, StockAdjustmentReason } from "../../types/stock.types";

const REASON_LABEL: Record<StockAdjustmentReason, string> = {
  INITIAL: "Opening stock",
  RESTOCK: "Restock",
  SALE: "Sale",
  SALE_REVERSAL: "Sale deleted",
  DAMAGE: "Damaged / expired",
  CORRECTION: "Correction",
  OTHER: "Other",
};

interface Props {
  product: Product | null;
  onClose: () => void;
}

export default function StockHistoryDialog({ product, onClose }: Props) {
  const [items, setItems] = useState<StockAdjustment[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async (p: number, replace: boolean) => {
    if (!product) return;
    setLoading(true);
    setError(null);
    try {
      const data = await productService.getStockHistory(product.id, { page: p, limit: 20 });
      setItems((prev) => (replace ? data.items : [...prev, ...data.items]));
      setPage(data.page);
      setPages(data.pages);
    } catch (e: any) {
      setError(e.message || "Failed to load history");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (product) {
      setItems([]);
      load(1, true);
    }
  }, [product?.id]);

  return (
    <Dialog open={!!product} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto bg-secondary border border-border text-text-primary rounded-2xl">
        <DialogHeader>
          <DialogTitle>{tr("Stock history")}</DialogTitle>
          <DialogDescription className="text-text-secondary">
            {product?.name} — {product?.stock} {product?.unit} in stock
          </DialogDescription>
        </DialogHeader>

        {error && <p className="text-sm text-red-400">{error}</p>}

        {items.length === 0 && !loading && !error ? (
          <p className="py-8 text-center text-sm text-text-secondary">
            No stock movements recorded yet. History starts from the first change after the upgrade.
          </p>
        ) : (
          <ul className="space-y-2">
            {items.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 rounded-xl bg-primary border border-border px-3 py-2.5">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-text-primary">{REASON_LABEL[a.reason]}</p>
                  <p className="text-xs text-text-secondary truncate">
                    {new Date(a.createdAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}
                    {a.note ? ` · ${a.note}` : ""}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className={`text-sm font-semibold ${a.change > 0 ? "text-emerald-400" : "text-red-400"}`}>
                    {a.change > 0 ? "+" : ""}{a.change}
                  </p>
                  <p className="text-xs text-text-secondary">{a.previousStock} → {a.newStock}</p>
                </div>
              </li>
            ))}
          </ul>
        )}

        {loading && <div className="flex justify-center py-3"><Loader2 className="w-5 h-5 animate-spin text-text-secondary" /></div>}
        {!loading && page < pages && (
          <button onClick={() => load(page + 1, false)} className="w-full rounded-xl bg-secondary-light py-2 text-sm text-text-primary">
            {tr("Load more")}
          </button>
        )}
      </DialogContent>
    </Dialog>
  );
}
