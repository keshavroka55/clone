import { tr } from "../../i18n";
import { useCallback, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import Screen from "../../components/Screen";
import Button from "../../components/Button";
import Field from "../../components/Field";
import Chips from "../../components/Chips";
import Sheet from "../../components/Sheet";
import ProductForm from "../../components/ProductForm";
import { Badge, Card, KeyValue, SectionTitle } from "../../components/Card";
import { ErrorBanner, Loading } from "../../components/Feedback";
import { productApi } from "../../api/catalog";
import { useCatalogStore } from "../../stores/catalog.store";
import { useFocusLoad } from "../../hooks/useFocusLoad";
import { confirm, notify } from "../../utils/confirm";
import { colors, font, spacing } from "../../theme";
import { errorMessage, formatDate, formatMoney, sanitizeInt } from "../../utils/format";
import type { ManualStockReason, Product, ProductInput, StockAdjustment, StockReason } from "../../types";

const REASON_LABEL: Record<StockReason, string> = {
  INITIAL: "Opening stock", RESTOCK: "Restock", SALE: "Sale", SALE_REVERSAL: "Sale deleted",
  DAMAGE: "Damaged / expired", CORRECTION: "Correction", OTHER: "Other",
};
const REASONS: { value: ManualStockReason; label: string; sign: 1 | -1 | 0 }[] = [
  { value: "RESTOCK", label: "Restock", sign: 1 },
  { value: "DAMAGE", label: "Damaged", sign: -1 },
  { value: "CORRECTION", label: "Correction", sign: 0 },
  { value: "OTHER", label: "Other", sign: 0 },
];

export default function ProductDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const upsert = useCatalogStore((s) => s.upsertProduct);
  const [product, setProduct] = useState<Product | null>(null);
  const [history, setHistory] = useState<StockAdjustment[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  // adjust stock sheet
  const [sheet, setSheet] = useState(false);
  const [reason, setReason] = useState<ManualStockReason>("RESTOCK");
  const [direction, setDirection] = useState<1 | -1>(1);
  const [qty, setQty] = useState("");
  const [note, setNote] = useState("");

  const load = useCallback(async () => {
    try {
      const [p, h] = await Promise.all([productApi.get(Number(id)), productApi.history(Number(id), 1)]);
      setProduct(p); setHistory(h.items); setPage(1); setPages(h.pages); setError("");
    } catch (e) { setError(errorMessage(e, "Could not load product")); }
  }, [id]);
  const { refreshing, refresh } = useFocusLoad(load);

  if (error && !product) return <Screen><ErrorBanner message={error} onRetry={load} /></Screen>;
  if (!product) return <Loading />;

  const def = REASONS.find((r) => r.value === reason)!;
  const sign = def.sign !== 0 ? def.sign : direction;
  const amount = Number(qty);
  const valid = Number.isInteger(amount) && amount > 0;
  const preview = valid ? product.stock + sign * amount : null;

  const saveEdit = async (input: ProductInput) => {
    setSaving(true);
    try {
      const updated = await productApi.update(product.id, input);
      setProduct(updated); upsert(updated); setEditing(false);
    } catch (e) { notify("Could not save", errorMessage(e)); }
    finally { setSaving(false); }
  };

  const adjust = async () => {
    if (!valid) return notify("Enter a whole number greater than 0");
    setSaving(true);
    try {
      await productApi.adjustStock(product.id, { change: sign * amount, reason, note: note.trim() || undefined });
      setSheet(false); setQty(""); setNote("");
      await load();
      const fresh = await productApi.get(product.id);
      upsert(fresh);
    } catch (e) { notify("Could not adjust stock", errorMessage(e)); }
    finally { setSaving(false); }
  };

  const loadMore = async () => {
    try {
      const h = await productApi.history(product.id, page + 1);
      setHistory((l) => [...l, ...h.items]); setPage(h.page); setPages(h.pages);
    } catch (e) { notify("Could not load more", errorMessage(e)); }
  };

  const remove = async () => {
    if (!(await confirm("Delete product?", `${product.name} will be hidden from your catalogue. Past bills and sales are kept.`))) return;
    try {
      await productApi.remove(product.id);
      useCatalogStore.setState((s) => ({ products: s.products.filter((p) => p.id !== product.id) }));
      router.back();
    } catch (e) { notify("Could not delete", errorMessage(e)); }
  };

  if (editing) {
    return (
      <>
        <Stack.Screen options={{ title: `Edit ${product.name}` }} />
        <ProductForm initial={product} submitting={saving} onSubmit={saveEdit} />
      </>
    );
  }

  const isLow = product.stock <= product.lowStockAlert;

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Stack.Screen options={{ title: product.name }} />
      <Card>
        <View style={styles.top}>
          <View style={{ flex: 1 }}>
            <Text style={styles.stockBig}>{product.stock} <Text style={styles.unit}>{product.unit}</Text></Text>
            <Text style={styles.muted}>in stock</Text>
          </View>
          {product.stock <= 0 ? <Badge label="OUT OF STOCK" tone="danger" /> : isLow ? <Badge label="LOW STOCK" tone="warning" /> : <Badge label="OK" tone="success" />}
        </View>
        <KeyValue label={tr("Price")} value={`${formatMoney(product.price)} / ${product.unit}`} />
        <KeyValue label={tr("Category")} value={product.category.name} />
        <KeyValue label="Alert at" value={`${product.lowStockAlert} ${product.unit}`} />
        {!!product.description && <Text style={styles.muted}>{product.description}</Text>}
      </Card>

      <View style={{ gap: spacing.sm }}>
        <Button label={tr("Adjust stock")} icon="swap-vertical" onPress={() => setSheet(true)} />
        <Button label="Edit details" icon="create" variant="secondary" onPress={() => setEditing(true)} />
      </View>

      <Card>
        <SectionTitle title={tr("Stock history")} />
        {history.length === 0 && <Text style={styles.muted}>No movements recorded yet.</Text>}
        {history.map((h) => (
          <View key={h.id} style={styles.hRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.hTitle}>{REASON_LABEL[h.reason]}</Text>
              <Text style={styles.muted}>{formatDate(h.createdAt)}{h.note ? ` · ${h.note}` : ""}</Text>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text style={[styles.hChange, { color: h.change > 0 ? colors.success : colors.danger }]}>{h.change > 0 ? "+" : ""}{h.change}</Text>
              <Text style={styles.muted}>{h.previousStock} → {h.newStock}</Text>
            </View>
          </View>
        ))}
        {page < pages && <Button label={tr("Load more")} variant="ghost" small onPress={loadMore} />}
      </Card>

      <Button label="Delete product" icon="trash" variant="danger" onPress={remove} />

      <Sheet visible={sheet} title={`Adjust ${product.name}`} onClose={() => setSheet(false)}>
        <Chips options={REASONS.map((r) => ({ value: r.value, label: r.label }))} value={reason} onChange={setReason} />
        {def.sign === 0 && (
          <Chips options={[{ value: 1, label: "Add stock" }, { value: -1, label: "Remove stock" }]} value={direction} onChange={(v) => setDirection(v as 1 | -1)} />
        )}
        <Field label={`Quantity (${product.unit})`} value={qty} onChangeText={(t) => setQty(sanitizeInt(t))} keyboardType="number-pad" placeholder="e.g. 25" autoFocus />
        {preview !== null && <Text style={[styles.muted, preview < 0 && { color: colors.danger }]}>New stock will be {preview} {product.unit}{preview < 0 ? " — not possible" : ""}</Text>}
        <Field label={tr("Note (optional)")} value={note} onChangeText={setNote} placeholder="e.g. Delivery from supplier" />
        <Button label={tr("Save")} loading={saving} disabled={!valid || (preview !== null && preview < 0)} onPress={adjust} />
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  stockBig: { color: colors.text, fontSize: 40, fontWeight: "800" },
  unit: { fontSize: font.lg, color: colors.textMuted, fontWeight: "600" },
  muted: { color: colors.textMuted, fontSize: font.sm },
  hRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  hTitle: { color: colors.text, fontSize: font.md, fontWeight: "600" },
  hChange: { fontSize: font.md, fontWeight: "800" },
});
