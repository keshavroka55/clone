import { tr } from "../prefs";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import useBillStore from "../store/billStore";
import { formatNepaliNumber } from "../utils/numberFormat";
import type { BillStatus } from "../types/bill.types";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "../components/ui/alert-dialog";
import { Plus, Receipt, Search, Pencil, Trash2, ChevronLeft, ChevronRight } from "lucide-react";

const STATUS_BADGE: Record<BillStatus, string> = {
  CONFIRMED: "bg-green-500/10 text-green-400 border border-green-500/20",
  DRAFT: "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20",
  CANCELLED: "bg-red-500/10 text-red-400 border border-red-500/20",
};

// Shared button styles
const outlineButton =
  "px-4 py-2 text-sm rounded-xl border border-border text-text-secondary hover:text-text-primary hover:bg-secondary-light transition";
const iconButton = "p-2 rounded-lg text-text-secondary transition";
const pageButton =
  "w-8 h-8 flex items-center justify-center rounded-lg text-sm font-medium transition disabled:opacity-30 disabled:cursor-not-allowed";
const pageIdle = "border border-border text-text-secondary hover:bg-secondary-light hover:text-text-primary";

export default function AdminBills() {
  const navigate = useNavigate();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; billNumber: string } | null>(null);

  const {
    bills, pagination, filters, loading, error,
    setFilters, resetFilters, fetchBills, deleteBill, clearError,
  } = useBillStore();

  useEffect(() => { fetchBills(1); }, []);

  const handleSearch = (e: React.FormEvent) => { e.preventDefault(); fetchBills(1); };
  const handleReset = () => { resetFilters(); fetchBills(1); };

  const handleDeleteOpen = (id: number, billNumber: string) => {
    setDeleteTarget({ id, billNumber });
    setConfirmOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const ok = await deleteBill(deleteTarget.id);
    if (ok) { setConfirmOpen(false); setDeleteTarget(null); fetchBills(pagination.page); }
    setDeleting(false);
  };

  // Show at most 5 page numbers around the current page
  const firstPage = Math.max(1, Math.min(pagination.page - 2, pagination.pages - 4));
  const pageNumbers = Array.from(
    { length: Math.min(5, pagination.pages) },
    (_, i) => firstPage + i
  );

  return (
    <div className="app-bg min-h-screen p-4 sm:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-text-primary">{tr("Bill History")}</h2>
          <p className="mt-1 text-sm text-text-secondary">{pagination.total} total bills</p>
        </div>
        <button onClick={() => navigate("/admin/bills/create")} className="btn-primary flex items-center gap-2 w-fit">
          <Plus className="w-4 h-4" />
          {tr("New Bill")}
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          <span>{error}</span>
          <button onClick={clearError} aria-label="Dismiss error" className="text-lg leading-none hover:text-red-300">×</button>
        </div>
      )}

      {/* Filters */}
      <form onSubmit={handleSearch} className="card flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
          <input
            type="text"
            placeholder="Search bill # or customer..."
            value={filters.search}
            onChange={(e) => setFilters({ search: e.target.value })}
            className="input w-full !pl-9 text-sm"
          />
        </div>
        <div className="lg:w-48">
          <select
            value={filters.status}
            onChange={(e) => setFilters({ status: e.target.value as BillStatus | "" })}
            className="input w-full text-sm cursor-pointer"
          >
            <option value="">{tr("All Status")}</option>
            <option value="CONFIRMED">{tr("Confirmed")}</option>
            <option value="DRAFT">{tr("Draft")}</option>
            <option value="CANCELLED">{tr("Cancelled")}</option>
          </select>
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={handleReset} className={outlineButton}>{tr("Reset")}</button>
          <button type="submit" className="btn-primary text-sm">{tr("Search")}</button>
        </div>
      </form>

      {/* Bill list */}
      <div className="card !p-0 overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center gap-3 py-20 text-sm text-text-secondary">
            <div className="w-6 h-6 rounded-full border-2 border-accent border-t-transparent animate-spin" />
            {tr("Loading bills...")}
          </div>
        ) : bills.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-20 text-text-secondary">
            <div className="rounded-2xl bg-secondary-light p-4">
              <Receipt className="w-8 h-8 opacity-40" />
            </div>
            <p className="text-sm">{tr("No bills found")}</p>
            <button className="btn-primary text-sm" onClick={() => navigate("/admin/bills/create")}>
              {tr("Create your first bill")}
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {bills.map((bill) => (
              <li key={bill.id} className="relative flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 hover:bg-secondary-light transition">
                {/* after:inset-0 makes the whole row clickable */}
                <button
                  type="button"
                  onClick={() => navigate(`/admin/bills/${bill.id}`)}
                  className="min-w-0 basis-full sm:basis-0 sm:flex-1 text-left after:absolute after:inset-0"
                >
                  <span className="block truncate font-semibold text-text-primary">{bill.customerName}</span>
                  <span className="block text-sm text-text-secondary">
                    {bill.billNumber} · {new Date(bill.saleDate).toLocaleDateString()}
                  </span>
                </button>
                <span className="font-bold text-text-primary tabular-nums sm:w-36 sm:text-right">
                  रु {formatNepaliNumber(Number(bill.totalAmount))}
                </span>
                <span className="sm:w-28 sm:text-center">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_BADGE[bill.status]}`}>
                    {bill.status}
                  </span>
                </span>
                {/* z-10 keeps these above the clickable row */}
                <span className="relative z-10 ml-auto sm:ml-0 flex gap-1">
                  <button
                    type="button"
                    title={tr("Edit")}
                    aria-label={tr("Edit")}
                    onClick={() => navigate(`/admin/bills/${bill.id}/edit`)}
                    className={`${iconButton} hover:text-accent hover:bg-accent/10`}
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    title={tr("Delete")}
                    aria-label={tr("Delete")}
                    onClick={() => handleDeleteOpen(bill.id, bill.billNumber)}
                    className={`${iconButton} hover:text-red-400 hover:bg-red-500/10`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm text-text-secondary">
          <span>Page {pagination.page} of {pagination.pages}</span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => fetchBills(pagination.page - 1)}
              disabled={pagination.page === 1}
              aria-label="Previous page"
              className={`${pageButton} ${pageIdle}`}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            {pageNumbers.map((p) => (
              <button
                key={p}
                onClick={() => fetchBills(p)}
                className={`${pageButton} ${pagination.page === p ? "bg-accent text-white" : pageIdle}`}
              >
                {p}
              </button>
            ))}
            <button
              onClick={() => fetchBills(pagination.page + 1)}
              disabled={pagination.page === pagination.pages}
              aria-label="Next page"
              className={`${pageButton} ${pageIdle}`}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Delete confirmation */}
      <AlertDialog
        open={confirmOpen}
        onOpenChange={(open) => {
          if (open || deleting) return;
          setConfirmOpen(false);
          setDeleteTarget(null);
        }}
      >
        <AlertDialogContent className="bg-secondary border border-border rounded-2xl text-text-primary sm:max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-semibold text-text-primary">{tr("Delete bill?")}</AlertDialogTitle>
            <AlertDialogDescription className="text-sm text-text-secondary">
              {deleteTarget
                ? `Are you sure you want to delete ${deleteTarget.billNumber}? This action cannot be undone.`
                : "This action cannot be undone."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting} className={`${outlineButton} bg-transparent`}>
              {tr("Cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              onClick={handleDeleteConfirm}
              className="rounded-xl bg-red-500 px-4 py-2 text-sm font-medium text-white hover:bg-red-600 transition"
            >
              {deleting ? "Please wait..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}