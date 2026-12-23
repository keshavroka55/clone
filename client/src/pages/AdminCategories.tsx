import { tr } from "../prefs";
import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Badge } from "../components/ui/badge";
import {
  Table, TableBody, TableCell,
  TableHead, TableHeader, TableRow,
} from "../components/ui/table";
import { Skeleton } from "../components/ui/skeleton";
import {
  Dialog, DialogContent, DialogDescription,
  DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "../components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "../components/ui/alert-dialog";
import { Label } from "../components/ui/label";
import { Plus, Pencil, Trash2, Search, Loader2, Tag } from "lucide-react";
import { toast } from "sonner";
import { useCategoryStore } from "../store/category.store";
import { Category } from "../types/category.types";

export default function AdminCategories() {
  const { categories, loading, fetchCategories, createCategory, updateCategory, deleteCategory } =
    useCategoryStore();

  const [searchQuery, setSearchQuery] = useState("");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; name: string } | null>(null);
  const [form, setForm] = useState({ name: "", description: "" });

  useEffect(() => {
    fetchCategories();
  }, []);

  const filteredCategories = categories.filter((c) =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const resetForm = () => setForm({ name: "", description: "" });

  const handleAdd = async () => {
    if (!form.name.trim()) { toast.error("Category name is required"); return; }
    try {
      await createCategory({ name: form.name, description: form.description });
      toast.success("Category created successfully");
      setIsAddOpen(false);
      resetForm();
    } catch (error: any) {
      toast.error(error.message || "Failed to create category");
    }
  };

  const handleEditOpen = (category: Category) => {
    setSelectedCategory(category);
    setForm({ name: category.name, description: category.description || "" });
    setIsEditOpen(true);
  };

  const handleEdit = async () => {
    if (!selectedCategory) return;
    if (!form.name.trim()) { toast.error("Category name is required"); return; }
    try {
      await updateCategory(selectedCategory.id, { name: form.name, description: form.description });
      toast.success("Category updated successfully");
      setIsEditOpen(false);
      resetForm();
    } catch (error: any) {
      toast.error(error.message || "Failed to update category");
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
      await deleteCategory(deleteTarget.id);
      toast.success("Category deleted successfully");
      setConfirmOpen(false);
      setDeleteTarget(null);
    } catch (error: any) {
      toast.error(error.message || "Failed to delete category");
    } finally {
      setDeleting(false);
    }
  };

  /* ── Shared dialog form fields ── */
  const renderCategoryFormFields = () => (
    <div className="grid gap-4 p-4 rounded-xl bg-primary border border-border">
      <div className="grid gap-2">
        <Label className="text-sm font-medium text-text-secondary">Category Name *</Label>
        <input
          className="input w-full focus:outline-none focus:ring-2 focus:ring-accent"
          placeholder="e.g. Vegetables"
          value={form.name}
          onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
        />
      </div>
      <div className="grid gap-2">
        <Label className="text-sm font-medium text-text-secondary">{tr("Description")}</Label>
        <input
          className="input w-full focus:outline-none focus:ring-2 focus:ring-accent"
          placeholder="e.g. Fresh farm vegetables"
          value={form.description}
          onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
        />
      </div>
    </div>
  );

  return (
    <div className="space-y-6 p-6 app-bg min-h-screen">

      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-secondary border border-border">
            <Tag className="w-5 h-5 text-accent" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-text-primary">Category Management</h2>
            <p className="text-sm text-text-secondary">Manage your product categories</p>
          </div>
        </div>

        {/* Add Dialog Trigger */}
        <Dialog open={isAddOpen} onOpenChange={(open) => { setIsAddOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <button className="btn-primary flex items-center gap-2 text-sm font-medium">
              <Plus className="w-4 h-4" />
              {tr("Add Category")}
            </button>
          </DialogTrigger>
          <DialogContent className="bg-secondary border border-border text-text-primary shadow-card rounded-2xl sm:max-w-md">
            <DialogHeader className="p-4 rounded-xl bg-primary border border-border mb-2">
              <DialogTitle className="text-base font-semibold text-text-primary">Add New Category</DialogTitle>
              <DialogDescription className="text-sm text-text-secondary">Create a new product category</DialogDescription>
            </DialogHeader>
            {renderCategoryFormFields()}
            <DialogFooter className="pt-2 flex gap-2 justify-end">
              <button
                className="px-4 py-2 rounded-xl text-sm font-medium border border-border text-text-secondary hover:text-text-primary hover:bg-secondary-light transition"
                onClick={() => setIsAddOpen(false)}
              >
                {tr("Cancel")}
              </button>
              <button
                className="btn-primary flex items-center gap-2 text-sm"
                onClick={handleAdd}
                disabled={loading}
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                Add Category
              </button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* ── Table Card ── */}
      <div className="card">
        {/* Card Header */}
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-semibold text-text-primary">
              {tr("Categories")}
              <span className="ml-2 px-2 py-0.5 text-xs rounded-lg bg-accent/10 text-accent font-medium border border-accent/20">
                {filteredCategories.length}
              </span>
            </h3>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
            <input
              className="input w-full pl-9 text-sm focus:outline-none focus:ring-2 focus:ring-accent"
              placeholder="Search categories..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {/* Table */}
        {loading && categories.length === 0 ? (
          <div className="space-y-3 py-2">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-10 w-full rounded-xl bg-primary animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="responsive-table w-full text-sm">
              <thead>
                <tr className="bg-primary border-b border-border">
                  <th className="px-4 py-3 text-left text-xs font-semibold text-text-secondary uppercase tracking-wide">#</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-text-secondary uppercase tracking-wide">{tr("Name")}</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-text-secondary uppercase tracking-wide">{tr("Description")}</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-text-secondary uppercase tracking-wide">{tr("Products")}</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-text-secondary uppercase tracking-wide">{tr("Status")}</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-text-secondary uppercase tracking-wide">{tr("Actions")}</th>
                </tr>
              </thead>
              <tbody>
                {filteredCategories.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center text-text-secondary py-12">
                      <div className="flex flex-col items-center gap-2">
                        <Tag className="w-8 h-8 text-text-secondary/40" />
                        <span>{tr("No categories found")}</span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredCategories.map((category, index) => (
                    <tr
                      key={category.id}
                      className="border-b border-border last:border-0 hover:bg-primary/60 transition-colors"
                    >
                      <td className="px-4 py-3 text-text-secondary">{index + 1}</td>
                      <td className="px-4 py-3 font-medium text-text-primary">{category.name}</td>
                      <td className="px-4 py-3 text-text-secondary">{category.description || "—"}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded-lg bg-secondary-light text-text-secondary text-xs font-medium">
                          {category._count?.products ?? 0} products
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                            category.isActive
                              ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                              : "bg-secondary-light text-text-secondary border border-border"
                          }`}
                        >
                          {category.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <button
                            onClick={() => handleEditOpen(category)}
                            className="p-2 rounded-lg text-text-secondary hover:text-text-primary hover:bg-secondary-light transition"
                            title={tr("Edit")}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteOpen(category.id, category.name)}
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
      <Dialog open={isEditOpen} onOpenChange={(open) => { setIsEditOpen(open); if (!open) resetForm(); }}>
        <DialogContent className="bg-secondary border border-border text-text-primary shadow-card rounded-2xl sm:max-w-md">
          <DialogHeader className="p-4 rounded-xl bg-primary border border-border mb-2">
            <DialogTitle className="text-base font-semibold text-text-primary">{tr("Edit Category")}</DialogTitle>
            <DialogDescription className="text-sm text-text-secondary">Update category details</DialogDescription>
          </DialogHeader>
          {renderCategoryFormFields()}
          <DialogFooter className="pt-2 flex gap-2 justify-end">
            <button
              className="px-4 py-2 rounded-xl text-sm font-medium border border-border text-text-secondary hover:text-text-primary hover:bg-secondary-light transition"
              onClick={() => setIsEditOpen(false)}
            >
              {tr("Cancel")}
            </button>
            <button
              className="btn-primary flex items-center gap-2 text-sm"
              onClick={handleEdit}
              disabled={loading}
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              Save Changes
            </button>
          </DialogFooter>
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
            <AlertDialogTitle className="text-base font-semibold text-text-primary">Delete category?</AlertDialogTitle>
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