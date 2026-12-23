import { tr } from "../prefs";
import { useEffect, useState } from "react";
import {
  Dialog, DialogContent, DialogDescription,
  DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "../components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "../components/ui/alert-dialog";
import {
  Select, SelectContent, SelectItem,
  SelectTrigger, SelectValue,
} from "../components/ui/select";
import { Label } from "../components/ui/label";
import { Plus, Pencil, Trash2, Search, Loader2, Package } from "lucide-react";
import { toast } from "sonner";
import { useProductStore } from "../store/product.store";
import { Product } from "../types/product.types";
import { formatNepaliNumber } from "../utils/numberFormat";

const UNITS = ["kg", "pcs", "litre", "dozen", "gram", "pack"];

const defaultForm = {
  name: "",
  description: "",
  price: "",
  unit: "kg",
};

/* ── Shared select styles ── */
const selectTriggerClass =
  "input flex items-center justify-between focus:ring-2 focus:ring-accent focus:outline-none";
const selectContentClass =
  "bg-secondary border border-border rounded-xl shadow-card text-text-primary";
const selectItemClass =
  "text-text-secondary hover:text-text-primary hover:bg-secondary-light focus:bg-secondary-light focus:text-text-primary cursor-pointer rounded-lg transition";

export default function AdminProducts() {
  const { products, loading, fetchProducts, createProduct, updateProduct, deleteProduct } =
    useProductStore();

  const [searchQuery, setSearchQuery] = useState("");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; name: string } | null>(null);
  const [form, setForm] = useState(defaultForm);

  useEffect(() => {
    fetchProducts();
  }, []);

  const filteredProducts = products.filter((p) =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const resetForm = () => setForm(defaultForm);

  const validateForm = () => {
    if (!form.name.trim()) { toast.error("Product name is required"); return false; }
    if (!form.price || isNaN(Number(form.price))) { toast.error("Valid price is required"); return false; }
    return true;
  };

  // Data sent to the API, shared by add and edit
  const buildPayload = () => ({
    name: form.name.trim(),
    description: form.description.trim() || undefined,
    price: Number(form.price),
    unit: form.unit,
  });

  const handleAdd = async () => {
    if (!validateForm()) return;
    try {
      await createProduct(buildPayload());
      toast.success("Product created successfully");
      setIsAddOpen(false);
      resetForm();
    } catch (error: any) {
      toast.error(error.message || "Failed to create product");
    }
  };

  const handleEditOpen = (product: Product) => {
    setSelectedProduct(product);
    setForm({
      name: product.name,
      description: product.description || "",
      price: String(product.price),
      unit: product.unit,
    });
    setIsEditOpen(true);
  };

  const handleEdit = async () => {
    if (!selectedProduct || !validateForm()) return;
    try {
      await updateProduct(selectedProduct.id, buildPayload());
      toast.success("Product updated successfully");
      setIsEditOpen(false);
      resetForm();
    } catch (error: any) {
      toast.error(error.message || "Failed to update product");
    }
  };

  const handleDeleteOpen = (id: number, name: string) => {
    setDeleteTarget({ id, name });
    setConfirmOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteProduct(deleteTarget.id);
      toast.success("Product deleted successfully");
      setConfirmOpen(false);
      setDeleteTarget(null);
    } catch (error: any) {
      toast.error(error.message || "Failed to delete product");
    } finally {
      setDeleting(false);
    }
  };

  /* ── Prevent Enter key from submitting ── */
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
    }
  };

  /* ── Product form fields (shared between add & edit) ── */
  const renderProductFormFields = () => (
    <div className="space-y-4 p-4 rounded-xl bg-primary border border-border">
      {/* Name */}
      <div className="grid gap-2">
        <Label className="text-sm font-medium text-text-secondary">Product Name *</Label>
        <input
          className="input w-full focus:outline-none focus:ring-2 focus:ring-accent"
          placeholder="e.g. Tomato"
          value={form.name}
          onKeyDown={handleKeyDown}
          onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
        />
      </div>

      {/* Price + Unit */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="grid gap-2">
          <Label className="text-sm font-medium text-text-secondary">Price (Rs.) *</Label>
          <input
            className="input w-full focus:outline-none focus:ring-2 focus:ring-accent"
            type="number"
            placeholder="0.00"
            step="0.01"
            value={form.price}
            onKeyDown={handleKeyDown}
            onChange={(e) => setForm((prev) => ({ ...prev, price: e.target.value }))}
          />
        </div>
        <div className="grid gap-2">
          <Label className="text-sm font-medium text-text-secondary">{tr("Unit")}</Label>
          <Select value={form.unit} onValueChange={(v) => setForm((prev) => ({ ...prev, unit: v }))}>
            <SelectTrigger className={selectTriggerClass}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent className={selectContentClass}>
              {UNITS.map((u) => (
                <SelectItem key={u} value={u} className={selectItemClass}>{u}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Description */}
      <div className="grid gap-2">
        <Label className="text-sm font-medium text-text-secondary">{tr("Description")}</Label>
        <textarea
          className="input w-full focus:outline-none focus:ring-2 focus:ring-accent resize-none"
          placeholder="Enter product description"
          rows={3}
          value={form.description}
          onKeyDown={handleKeyDown}
          onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
        />
      </div>
    </div>
  );

  /* ── Shared dialog footer buttons ── */
  const DialogButtons = ({
    onCancel,
    onConfirm,
    confirmLabel,
  }: {
    onCancel: () => void;
    onConfirm: () => void;
    confirmLabel: string;
  }) => (
    <DialogFooter className="pt-2 flex gap-2 justify-end">
      <button
        type="button"
        className="px-4 py-2 rounded-xl text-sm font-medium border border-border text-text-secondary hover:text-text-primary hover:bg-secondary-light transition"
        onClick={onCancel}
      >
        {tr("Cancel")}
      </button>
      <button
        type="button"
        className="btn-primary flex items-center gap-2 text-sm"
        onClick={onConfirm}
        disabled={loading}
      >
        {loading && <Loader2 className="w-4 h-4 animate-spin" />}
        {confirmLabel}
      </button>
    </DialogFooter>
  );

  return (
    <div className="space-y-6 p-6 app-bg min-h-screen">

      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-secondary border border-border">
            <Package className="w-5 h-5 text-accent" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-text-primary">Product Management</h2>
            <p className="text-sm text-text-secondary">Manage your products</p>
          </div>
        </div>

        {/* Add Dialog */}
        <Dialog open={isAddOpen} onOpenChange={(open) => { setIsAddOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <button className="btn-primary flex items-center gap-2 text-sm font-medium">
              <Plus className="w-4 h-4" />
              Add Product
            </button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-secondary border border-border text-text-primary shadow-card rounded-2xl">
            <DialogHeader className="p-4 rounded-xl bg-primary border border-border mb-2">
              <DialogTitle className="text-base font-semibold text-text-primary">Add New Product</DialogTitle>
              <DialogDescription className="text-sm text-text-secondary">Add a new product</DialogDescription>
            </DialogHeader>
            {renderProductFormFields()}
            <DialogButtons
              onCancel={() => setIsAddOpen(false)}
              onConfirm={handleAdd}
              confirmLabel="Add Product"
            />
          </DialogContent>
        </Dialog>
      </div>

      {/* ── Table Card ── */}
      <div className="card">
        {/* Card Header */}
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-semibold text-text-primary">
              {tr("Products")}
              <span className="ml-2 px-2 py-0.5 text-xs rounded-lg bg-accent/10 text-accent font-medium border border-accent/20">
                {filteredProducts.length}
              </span>
            </h3>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            {/* Search */}
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
              <input
                className="input w-full pl-9 text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Table */}
        {loading && products.length === 0 ? (
          <div className="space-y-3 py-2">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-10 w-full rounded-xl bg-primary animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="responsive-table w-full text-sm">
              <thead>
                <tr className="bg-primary border-b border-border">
                  <th className="px-4 py-3 text-left text-xs font-semibold text-text-secondary uppercase tracking-wide">{tr("Name")}</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-text-secondary uppercase tracking-wide">{tr("Price")}</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-text-secondary uppercase tracking-wide">{tr("Unit")}</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-text-secondary uppercase tracking-wide">{tr("Actions")}</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="text-center text-text-secondary py-12">
                      <div className="flex flex-col items-center gap-2">
                        <Package className="w-8 h-8 text-text-secondary/40" />
                        <span>No products found</span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((product) => (
                    <tr
                      key={product.id}
                      className="border-b border-border last:border-0 hover:bg-primary/60 transition-colors"
                    >
                      <td className="px-4 py-3 font-medium text-text-primary">{product.name}</td>
                      <td className="px-4 py-3 text-text-primary font-medium">
                        Rs. {formatNepaliNumber(Number(product.price), {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded-lg bg-secondary-light text-text-secondary text-xs font-medium">
                          {product.unit}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <button
                            onClick={() => handleEditOpen(product)}
                            className="p-2 rounded-lg text-text-secondary hover:text-text-primary hover:bg-secondary-light transition"
                            title={tr("Edit")}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteOpen(product.id, product.name)}
                            className="p-2 rounded-lg text-text-secondary hover:text-red-400 hover:bg-red-500/10 transition"
                            title={tr("Delete")}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Edit Dialog ── */}
      <Dialog
        open={isEditOpen}
        onOpenChange={(open) => {
          setIsEditOpen(open);
          if (!open) { resetForm(); setSelectedProduct(null); }
        }}
      >
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-secondary border border-border text-text-primary shadow-card rounded-2xl">
          <DialogHeader className="p-4 rounded-xl bg-primary border border-border mb-2">
            <DialogTitle className="text-base font-semibold text-text-primary">Edit Product</DialogTitle>
            <DialogDescription className="text-sm text-text-secondary">Update product details</DialogDescription>
          </DialogHeader>
          {renderProductFormFields()}
          <DialogButtons
            onCancel={() => setIsEditOpen(false)}
            onConfirm={handleEdit}
            confirmLabel="Save Changes"
          />
        </DialogContent>
      </Dialog>

      {/* ── Delete Confirm ── */}
      <AlertDialog
        open={confirmOpen}
        onOpenChange={(open) => {
          if (open || deleting) return;
          setConfirmOpen(false);
          setDeleteTarget(null);
        }}
      >
        <AlertDialogContent className="bg-secondary border border-border text-text-primary shadow-card rounded-2xl sm:max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-semibold text-text-primary">
              Delete product?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm text-text-secondary">
              {deleteTarget
                ? `Are you sure you want to delete "${deleteTarget.name}"? This action cannot be undone.`
                : "This action cannot be undone."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex gap-2 justify-end pt-2">
            <AlertDialogCancel
              disabled={deleting}
              className="px-4 py-2 rounded-xl text-sm font-medium border border-border text-text-secondary hover:text-text-primary hover:bg-secondary-light transition bg-transparent"
            >
              {tr("Cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              className="px-4 py-2 rounded-xl text-sm font-semibold bg-red-600 hover:bg-red-700 text-white transition flex items-center gap-2"
              onClick={handleDeleteConfirm}
            >
              {deleting && <Loader2 className="w-4 h-4 animate-spin" />}
              {deleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}