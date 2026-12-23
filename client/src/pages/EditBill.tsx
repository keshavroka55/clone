import { tr } from "../prefs";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import useBillStore from "../store/billStore";
import { productApi } from "../api/productApi";
import {
  buildBillPayload,
  updateItemField,
  addItemRow,
  removeItemRow,
  calcTotals,
  amountToWords,
} from "../services/billService";
import type {
  BillFormData,
  BillItem,
  BillStatus,
  ProductOption,
} from "../types/bill.types";
import { formatNepaliNumber } from "../utils/numberFormat";

export default function EditBill() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    currentBill,
    loading,
    submitting,
    error,
    fetchBillById,
    updateBill,
    clearCurrentBill,
    clearError,
  } = useBillStore();

  const [form, setForm] = useState<BillFormData | null>(null);
  const [suggestions, setSuggestions] = useState<ProductOption[]>([]);
  const [activeRow, setActiveRow] = useState<number | null>(null);

  // ── Load existing bill into form ────────────────────────────
  useEffect(() => {
    if (id) fetchBillById(Number(id));
    return () => clearCurrentBill();
  }, [id]);

  useEffect(() => {
    if (currentBill) {
      setForm({
        customerName: currentBill.customerName,
        customerAddress: currentBill.customerAddress ?? "",
        customerPAN: currentBill.customerPAN ?? "",
        saleDate: currentBill.saleDate.split("T")[0],
        paidAmount: currentBill.paidAmount ?? 0,
        note: currentBill.note ?? "",
        status: currentBill.status,
        items: currentBill.items.map((item) => ({
          id: item.id,
          serialNo: item.serialNo,
          productId: item.productId ?? null,
          description: String(item.description),
          quantity: item.quantity,
          unit: item.unit,
          rate: item.rate,
          amount: Number(item.amount),
        })),
      });
    }
  }, [currentBill]);

  // ── Product search ──────────────────────────────────────────
  const handleDescriptionChange = async (value: string, idx: number) => {
    setForm((f) =>
      f
        ? {
            ...f,
            items: updateItemField(f.items, idx, {
              description: value,
              productId: null,
            }),
          }
        : f
    );
    setActiveRow(idx);
    if (value.length < 1) return setSuggestions([]);
    try {
      const { data } = await productApi.search(value);
      setSuggestions(Array.isArray(data) ? data : []);
    } catch {
      setSuggestions([]);
    }
  };

  const selectProduct = (product: ProductOption, idx: number) => {
    setForm((f) =>
      f
        ? {
            ...f,
            items: updateItemField(f.items, idx, {
              description: product.name,
              rate: Number(product.price),
              unit: product.unit,
              productId: product.id,
            }),
          }
        : f
    );
    setSuggestions([]);
    setActiveRow(null);
  };

  const handleItemChange = (
    idx: number,
    field: keyof BillItem,
    value: string | number
  ) => {
    setForm((f) =>
      f ? { ...f, items: updateItemField(f.items, idx, { [field]: value }) } : f
    );
  };

  // ── Submit ──────────────────────────────────────────────────
  const handleSubmit = async (status: BillStatus) => {
    if (!form || !id) return;
    clearError();
    const payload = buildBillPayload(form, status);
    if (payload.items.length === 0) return alert("Add at least one item.");
    const updated = await updateBill(Number(id), payload);
    if (updated) navigate(`/admin/bills/${id}`);
  };

  // ── Loading / not found ─────────────────────────────────────
  if (loading || !form) {
    return (
      <div className="app-bg min-h-screen flex items-center justify-center">
        <div className="text-text-secondary text-sm animate-pulse">
          {loading ? "Loading bill..." : "Preparing form..."}
        </div>
      </div>
    );
  }

  const { totalAmount } = calcTotals(form.items);
  const paidAmount = Math.max(0, Number(form.paidAmount) || 0);
  const remainingAmount = Math.max(0, totalAmount - paidAmount);

  return (
    <div className="app-bg min-h-screen">
      <div className="mx-auto w-full max-w-6xl p-4 sm:p-6">
        {/* ── Header ── */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-text-primary">{tr("Edit Bill")}</h1>
            <p className="text-text-secondary mt-1 font-mono">
              {currentBill?.billNumber}
            </p>
          </div>
          <button
            onClick={() => navigate(`/admin/bills/${id}`)}
            className="text-text-secondary hover:text-text-primary transition text-sm"
          >
            ← Cancel
          </button>
        </div>

        {/* ── Error ── */}
        {error && (
          <div className="mb-6 flex items-center justify-between bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-xl">
            <span>{error}</span>
            <button onClick={clearError} className="text-lg leading-none hover:text-red-300">×</button>
          </div>
        )}

        <div className="card space-y-6">
          {/* ── Customer Info ── */}
          <div>
            <h2 className="text-lg font-semibold text-text-primary mb-4">{tr("Customer Information")}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-2">
                  {tr("Customer Name")} <span className="text-text-secondary">(श्री)</span>
                </label>
                <input
                  type="text"
                  className="input w-full"
                  value={form.customerName}
                  onChange={(e) =>
                    setForm((f) => f ? { ...f, customerName: e.target.value } : f)
                  }
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-2">
                  {tr("Date")} <span className="text-text-secondary">(मिति)</span>
                </label>
                <input
                  type="date"
                  className="input w-full"
                  value={form.saleDate}
                  onChange={(e) =>
                    setForm((f) => f ? { ...f, saleDate: e.target.value } : f)
                  }
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-2">
                  {tr("Address")} <span className="text-text-secondary">(ठेगाना)</span>
                </label>
                <input
                  type="text"
                  className="input w-full"
                  value={form.customerAddress}
                  onChange={(e) =>
                    setForm((f) => f ? { ...f, customerAddress: e.target.value } : f)
                  }
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-2">
                  PAN No. <span className="text-text-secondary">(क्रेताको पान नं)</span>
                </label>
                <input
                  type="text"
                  className="input w-full"
                  value={form.customerPAN}
                  onChange={(e) =>
                    setForm((f) => f ? { ...f, customerPAN: e.target.value } : f)
                  }
                />
              </div>
            </div>
          </div>

          {/* ── Items Table ── */}
          <div>
            <h2 className="text-lg font-semibold text-text-primary mb-4">{tr("Items")}</h2>
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="responsive-table w-full text-sm">
                <thead className="bg-secondary-light">
                  <tr className="border-b border-border">
                    <th className="px-4 py-3 text-left w-12 text-text-secondary font-medium">सि.नं.</th>
                    <th className="px-4 py-3 text-left text-text-secondary font-medium">विवरण</th>
                    <th className="px-4 py-3 text-center w-28 text-text-secondary font-medium">परिमाण</th>
                    <th className="px-4 py-3 text-center w-24 text-text-secondary font-medium">{tr("Unit")}</th>
                    <th className="px-4 py-3 text-right w-28 text-text-secondary font-medium">दर</th>
                    <th className="px-4 py-3 text-right w-28 text-text-secondary font-medium">रकम</th>
                    <th className="px-4 py-3 w-8"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {form.items.map((item, idx) => (
                    <tr key={idx} className="hover:bg-secondary-light/50 transition relative">
                      <td className="px-4 py-2 text-center text-text-secondary font-medium">
                        {idx + 1}
                      </td>

                      <td className="px-4 py-2 relative">
                        <input
                          type="text"
                          className="input w-full"
                          value={String(item.description)}
                          onChange={(e) =>
                            handleDescriptionChange(e.target.value, idx)
                          }
                          onBlur={() =>
                            setTimeout(() => setSuggestions([]), 150)
                          }
                          placeholder="Type product or name..."
                        />
                        {activeRow === idx && suggestions.length > 0 && (
                          <ul className="absolute left-0 top-full z-50 w-full bg-secondary border border-border shadow-card rounded-xl max-h-48 overflow-y-auto mt-1">
                            {suggestions.map((p) => (
                              <li
                                key={p.id}
                                onMouseDown={() => selectProduct(p, idx)}
                                className="flex items-center justify-between px-4 py-2 hover:bg-secondary-light cursor-pointer transition"
                              >
                                <span className="font-medium text-text-primary">
                                  {p.name}
                                </span>
                                <span className="text-xs text-text-secondary">
                                  Rs.{p.price}/{p.unit}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </td>

                      <td className="px-4 py-2">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          className="input w-full text-right"
                          value={String(item.quantity)}
                          onChange={(e) =>
                            handleItemChange(idx, "quantity", e.target.value)
                          }
                        />
                      </td>

                      <td className="px-4 py-2">
                        <select
                          className="input w-full bg-secondary"
                          value={item.unit}
                          onChange={(e) =>
                            handleItemChange(idx, "unit", e.target.value)
                          }
                        >
                          {["kg", "pcs", "litre", "dozen", "g", "pack", "bundle"].map(
                            (u) => <option key={u} className="bg-secondary">{u}</option>
                          )}
                        </select>
                      </td>

                      <td className="px-4 py-2">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          className="input w-full text-right"
                          value={String(item.rate)}
                          readOnly={item.productId !== null}
                          onChange={(e) =>
                            handleItemChange(idx, "rate", e.target.value)
                          }
                          placeholder="0.00"
                        />
                      </td>

                      <td className="px-4 py-2 text-right font-semibold text-text-primary">
                        {Number(item.amount).toFixed(2)}
                      </td>

                      <td className="px-4 py-2 text-center">
                        {form.items.length > 1 && (
                          <button
                            onClick={() =>
                              setForm((f) =>
                                f
                                  ? { ...f, items: removeItemRow(f.items, idx) }
                                  : f
                              )
                            }
                            className="text-red-400 hover:text-red-500 text-xl leading-none transition w-6 h-6 flex items-center justify-center"
                          >
                            ×
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>

                <tfoot className="border-t border-border bg-secondary-light">
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-3 text-right font-semibold text-text-primary"
                    >
                      जम्मा (Total)
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-accent text-lg">
                      Rs. {formatNepaliNumber(totalAmount, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <button
              onClick={() =>
                setForm((f) => (f ? { ...f, items: addItemRow(f.items) } : f))
              }
              className="mt-4 px-5 py-2 text-sm bg-accent/10 text-accent border border-accent/20 rounded-xl hover:bg-accent/20 transition font-medium"
            >
              + Add Item Row
            </button>
          </div>

          {/* ── Amount in words ── */}
          {totalAmount > 0 && (
            <div className="p-4 bg-secondary-light/50 rounded-xl border border-border">
              <p className="text-text-secondary text-sm">
                <span className="font-medium text-text-primary">अक्षेरूपी रू. </span>
                {amountToWords(totalAmount)}
              </p>
            </div>
          )}

          {/* ── Payment / Remaining ── */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-2">
                Given Amount / Payment
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                className="input w-full"
                placeholder="0.00"
                value={String(form.paidAmount)}
                onChange={(e) =>
                  setForm((f) => (f ? { ...f, paidAmount: e.target.value } : f))
                }
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-2">
                Remaining Amount
              </label>
              <div
                className={`input w-full flex items-center font-semibold ${
                  remainingAmount > 0 ? "text-red-400" : "text-green-400"
                }`}
              >
                Rs. {formatNepaliNumber(remainingAmount, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </div>
            </div>
          </div>

          {/* ── Note ── */}
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-2">
              {tr("Note (optional)")}
            </label>
            <input
              type="text"
              className="input w-full"
              placeholder="e.g. Market day, Bulk order"
              value={form.note}
              onChange={(e) =>
                setForm((f) => (f ? { ...f, note: e.target.value } : f))
              }
            />
          </div>

          {/* ── Actions ── */}
          <div className="flex flex-col sm:flex-row gap-3 justify-end pt-4 border-t border-border">
            <button
              onClick={() => navigate(`/admin/bills/${id}`)}
              className="px-6 py-2.5 bg-secondary-light text-text-primary rounded-xl text-sm hover:bg-secondary transition font-medium"
            >
              {tr("Cancel")}
            </button>
            <button
              onClick={() => handleSubmit("DRAFT")}
              disabled={submitting}
              className="px-6 py-2.5 bg-secondary-light text-text-primary rounded-xl text-sm hover:bg-secondary transition disabled:opacity-50 font-medium"
            >
              {tr("Save as Draft")}
            </button>
            <button
              onClick={() => handleSubmit("CONFIRMED")}
              disabled={submitting}
              className="btn-primary px-6 py-2.5 text-sm font-medium"
            >
              {submitting ? "Saving..." : "Update Bill"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}