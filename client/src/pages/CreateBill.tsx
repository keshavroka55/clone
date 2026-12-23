import { tr } from "../prefs";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import useBillStore from "../store/billStore";
import { productApi } from "../api/productApi";
import { buildBillPayload, updateItemField, addItemRow, removeItemRow, calcTotals } from "../services/billService";
import { DEFAULT_BILL_FORM, DEFAULT_BILL_ITEM } from "../types/bill.types";
import type { BillFormData, BillItem, BillStatus } from "../types/bill.types";
import { usePrefs } from "../prefs";
import { featchAllCustomers } from "../services/customerService";
import { formatNepaliNumber } from "../utils/numberFormat";

export default function CreateBill() {
  const navigate = useNavigate();
  const { createBill, submitting, error, clearError } = useBillStore();

  const [form, setForm] = useState<BillFormData>({ ...DEFAULT_BILL_FORM });
  const [createdBill, setCreatedBill] = useState<null | Awaited<ReturnType<typeof createBill>>>(null);
  const [formError, setFormError] = useState<string>("");

  const { t } = usePrefs();
  const [products, setProducts] = useState<any[]>([]);
  const [people, setPeople] = useState<any[]>([]);
  const [query, setQuery] = useState("");
  useEffect(() => {
    const list = (r: any) => (Array.isArray(r) ? r : r?.data?.data ?? r?.data ?? []);
    productApi.getAll().then((r) => setProducts(list(r))).catch(() => {});
    featchAllCustomers().then((r) => setPeople(list(r))).catch(() => {});
  }, []);

  // ── Item field change ───────────────────────────────────────
  const handleItemChange = (
    idx: number,
    field: keyof BillItem,
    value: string | number
  ) => {
    setForm((f) => ({
      ...f,
      items: updateItemField(f.items, idx, { [field]: value }),
    }));
  };

  // ── Submit ──────────────────────────────────────────────────
  const handleSubmit = async (status: BillStatus) => {
    clearError();
    setFormError("");

    if (!form.customerName.trim()) {
      setFormError("Customer name is required.");
      return;
    }

    if (!form.saleDate) {
      setFormError("Bill date is required.");
      return;
    }

    const payload = buildBillPayload(form, status);
    if (payload.items.length === 0) {
      setFormError("Please add at least one item with description before creating the bill.");
      return;
    }

    const bill = await createBill(payload);
    if (bill) {
      setCreatedBill(bill);
    }
  };

  const { totalAmount } = calcTotals(form.items);
  const paidAmount = Math.max(0, Number(form.paidAmount) || 0);
  const remainingAmount = Math.max(0, totalAmount - paidAmount);

  // ── Success screen ──────────────────────────────────────────
  if (createdBill) {
    return (
      <div className="app-bg min-h-screen">
        <div className="mx-auto w-full max-w-lg p-6">
          <div className="card text-center p-8 space-y-4">
            <div className="text-6xl">✅</div>
            <h2 className="text-2xl font-bold text-text-primary">Bill Created!</h2>
            <p className="text-text-secondary text-sm">
              <span className="text-accent font-mono font-semibold">{createdBill.billNumber}</span>{" "}
              for{" "}
              <span className="font-medium text-text-primary">{createdBill.customerName}</span>
            </p>
            <p className="text-3xl font-bold text-accent">
              Rs. {formatNepaliNumber(Number(createdBill.totalAmount), {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </p>
            <div className="flex flex-wrap gap-3 justify-center pt-4">
              <button
                onClick={() => navigate(`/admin/bills/${createdBill.id}`)}
                className="btn-primary"
              >
                View & Print
              </button>
              <button
                onClick={() => {
                  setCreatedBill(null);
                  setForm({ ...DEFAULT_BILL_FORM, items: [{ ...DEFAULT_BILL_ITEM }] });
                }}
                className="px-5 py-2 bg-secondary-light text-text-primary rounded-xl text-sm hover:bg-secondary transition"
              >
                {tr("New Bill")}
              </button>
              <button
                onClick={() => navigate("/admin/bills")}
                className="px-5 py-2 bg-secondary-light text-text-primary rounded-xl text-sm hover:bg-secondary transition"
              >
                View History
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const money = (n: number) => "रु " + formatNepaliNumber(n, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const field = "input w-full";
  const set = (k: keyof BillFormData, v: string) => { setFormError(""); setForm((f) => ({ ...f, [k]: v })); };
  const pickName = (v: string) => {
    const c = people.find((p) => p.name === v);
    setForm((f) => ({ ...f, customerName: v, customerAddress: c?.address || f.customerAddress }));
  };
  const addProduct = (p: any) => setForm((f) => {
    let at = f.items.findIndex((x) => x.productId === p.id);
    if (at >= 0) return { ...f, items: updateItemField(f.items, at, { quantity: Number(f.items[at].quantity) + 1 }) };
    at = f.items.findIndex((x) => !String(x.description).trim());
    const items = at >= 0 ? f.items : addItemRow(f.items);
    return { ...f, items: updateItemField(items, at >= 0 ? at : items.length - 1, { productId: p.id, description: p.name, unit: p.unit, rate: Number(p.price), quantity: 1 }) };
  });

  return (
    <div className="app-bg min-h-screen">
      <div className="mx-auto max-w-2xl p-4 space-y-5">
        <h1 className="text-2xl font-bold">{t("New bill")}</h1>

        <section className="card space-y-3">
          <input className={field} list="people" aria-label={t("Customer name")} placeholder={t("Customer name")} value={form.customerName} onChange={(e) => pickName(e.target.value)} />
          <datalist id="people">{people.map((p) => <option key={p.id} value={p.name}>{p.phone}</option>)}</datalist>
          <details>
            <summary className="cursor-pointer text-sm text-accent py-1">{t("Date, address, PAN, note")}</summary>
            <div className="grid sm:grid-cols-2 gap-3 pt-3">
              <input type="date" className={field} aria-label={tr("Date")} value={form.saleDate} onChange={(e) => set("saleDate", e.target.value)} />
              <input className={field} placeholder={t("Address")} value={form.customerAddress} onChange={(e) => set("customerAddress", e.target.value)} />
              <input className={field} placeholder="PAN" value={form.customerPAN} onChange={(e) => set("customerPAN", e.target.value)} />
              <input className={field} placeholder={t("Note")} value={form.note} onChange={(e) => set("note", e.target.value)} />
            </div>
          </details>
        </section>

        {products.length > 0 && (
          <section className="space-y-2">
            <input className={field} type="search" placeholder={t("Search product")} value={query} onChange={(e) => setQuery(e.target.value)} />
            <div className="flex flex-wrap gap-2">
              {products.filter((p) => p.name.toLowerCase().includes(query.toLowerCase())).slice(0, 12).map((p) => (
                <button type="button" key={p.id} onClick={() => addProduct(p)} className="rounded-xl border border-border bg-secondary px-3 py-2 text-left">
                  <span className="block font-medium">{p.name}</span>
                  <span className="block text-xs text-text-secondary">रु {p.price}/{p.unit}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        <section className="space-y-3">
          {form.items.map((item, idx) => (
            <div key={idx} className="card space-y-2">
              <div className="flex gap-2">
                <input className={field} aria-label={t("Item")} placeholder={t("Item")} value={String(item.description)} onChange={(e) => handleItemChange(idx, "description", e.target.value)} />
                {form.items.length > 1 && <button type="button" aria-label="Remove item" className="px-3 text-2xl text-text-secondary" onClick={() => setForm((f) => ({ ...f, items: removeItemRow(f.items, idx) }))}>×</button>}
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input type="number" min="0" step="0.01" inputMode="decimal" className={field} aria-label={t("Quantity")} placeholder={t("Quantity")} value={String(item.quantity)} onChange={(e) => handleItemChange(idx, "quantity", e.target.value)} />
                <select className={field} aria-label={tr("Unit")} value={item.unit} onChange={(e) => handleItemChange(idx, "unit", e.target.value)}>
                  {["kg", "pcs", "litre", "dozen", "g", "pack", "bundle"].map((u) => <option key={u}>{u}</option>)}
                </select>
                <input type="number" min="0" step="0.01" inputMode="decimal" className={field} aria-label={t("Rate")} placeholder={t("Rate")} value={String(item.rate)} readOnly={item.productId !== null} onChange={(e) => handleItemChange(idx, "rate", e.target.value)} />
              </div>
              <p className="text-right font-semibold">{money(Number(item.amount))}</p>
            </div>
          ))}
          <button type="button" className="w-full rounded-xl border border-dashed border-border py-3 text-accent" onClick={() => setForm((f) => ({ ...f, items: addItemRow(f.items) }))}>+ {t("Other item")}</button>
        </section>

        <div className="sticky bottom-20 md:bottom-0 card space-y-3">
          {(formError || error) && <p role="alert" className="text-sm text-red-500">{formError || error}</p>}
          <div className="flex justify-between text-xl font-bold"><span>{t("Total")}</span><span>{money(totalAmount)}</span></div>
          <div className="flex gap-2">
            <input type="number" min="0" inputMode="decimal" className={field} placeholder={t("Paid now")} value={String(form.paidAmount)} onChange={(e) => set("paidAmount", e.target.value)} />
            <button type="button" className="shrink-0 px-3 text-accent" onClick={() => set("paidAmount", String(totalAmount))}>{t("Full")}</button>
          </div>
          <p className="text-sm text-text-secondary">{t("Remaining")}: {money(remainingAmount)}</p>
          <div className="flex gap-2">
            <button type="button" disabled={submitting} onClick={() => handleSubmit("DRAFT")} className="rounded-xl border border-border px-4">{t("Draft")}</button>
            <button type="button" disabled={submitting} onClick={() => handleSubmit("CONFIRMED")} className="btn-primary flex-1 py-3 font-semibold">{t("Save bill")}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
