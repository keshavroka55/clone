import { tr } from "../../prefs";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from "../ui/dialog";
import { productService } from "../../services/product.service";
import { useProductStore } from "../../store/product.store";
import type { Product } from "../../types/product.types";
import type { ManualStockReason } from "../../types/stock.types";

const REASONS: { value: ManualStockReason; label: string; sign: 1 | -1 | 0 }[] = [
  { value: "RESTOCK", label: "Restock (stock received)", sign: 1 },
  { value: "DAMAGE", label: "Damaged / expired", sign: -1 },
  { value: "CORRECTION", label: "Count correction", sign: 0 },
  { value: "OTHER", label: "Other", sign: 0 },
];

interface Props {
  product: Product | null;
  onClose: () => void;
}

export default function StockAdjustDialog({ product, onClose }: Props) {
  const [reason, setReason] = useState<ManualStockReason>("RESTOCK");
  const [quantity, setQuantity] = useState("");
  const [direction, setDirection] = useState<1 | -1>(1);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (product) {
      setReason("RESTOCK");
      setQuantity("");
      setDirection(1);
      setNote("");
    }
  }, [product]);

  const reasonDef = REASONS.find((r) => r.value === reason)!;
  const sign = reasonDef.sign !== 0 ? reasonDef.sign : direction;
  const qty = Number(quantity);
  const valid = Number.isInteger(qty) && qty > 0;
  const preview = product && valid ? product.stock + sign * qty : null;

  const submit = async () => {
    if (!product || !valid) {
      toast.error("Enter a whole number greater than 0");
      return;
    }
    setSaving(true);
    try {
      await productService.adjustStock(product.id, {
        change: sign * qty,
        reason,
        note: note.trim() || undefined,
      });
      toast.success("Stock updated");
      await useProductStore.getState().fetchProducts();
      onClose();
    } catch (error: any) {
      toast.error(error.message || "Failed to adjust stock");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={!!product} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto bg-secondary border border-border text-text-primary rounded-2xl">
        <DialogHeader>
          <DialogTitle>{tr("Adjust stock")}</DialogTitle>
          <DialogDescription className="text-text-secondary">
            {product?.name} — currently {product?.stock} {product?.unit}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid gap-2">
            <label className="text-sm text-text-secondary">{tr("Reason")}</label>
            <select className="input w-full" value={reason} onChange={(e) => setReason(e.target.value as ManualStockReason)}>
              {REASONS.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
          </div>

          {reasonDef.sign === 0 && (
            <div className="grid grid-cols-2 gap-2">
              {([1, -1] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDirection(d)}
                  className={`rounded-xl border px-3 py-2 text-sm font-medium transition ${
                    direction === d
                      ? "bg-accent/15 border-accent text-accent"
                      : "border-border text-text-secondary hover:text-text-primary"
                  }`}
                >
                  {d === 1 ? "Add stock" : "Remove stock"}
                </button>
              ))}
            </div>
          )}

          <div className="grid gap-2">
            <label className="text-sm text-text-secondary">Quantity ({product?.unit})</label>
            <input
              className="input w-full"
              type="number"
              inputMode="numeric"
              min="1"
              step="1"
              placeholder="e.g. 25"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
            {preview !== null && (
              <p className={`text-xs ${preview < 0 ? "text-red-400" : "text-text-secondary"}`}>
                New stock will be <span className="font-semibold">{preview}</span> {product?.unit}
                {preview < 0 && " — not possible"}
              </p>
            )}
          </div>

          <div className="grid gap-2">
            <label className="text-sm text-text-secondary">{tr("Note (optional)")}</label>
            <input className="input w-full" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Delivery from Ram Traders" />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl bg-secondary-light text-sm text-text-primary">{tr("Cancel")}</button>
            <button type="button" onClick={submit} disabled={saving || !valid || (preview !== null && preview < 0)} className="btn-primary text-sm flex items-center gap-2 disabled:opacity-50">
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              Save
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
