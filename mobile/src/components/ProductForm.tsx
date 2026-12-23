import { tr } from "../i18n";
import { useEffect, useState } from "react";
import { StyleSheet, Text } from "react-native";
import Screen from "./Screen";
import Field from "./Field";
import Button from "./Button";
import Chips from "./Chips";
import { Card } from "./Card";
import { useCatalogStore } from "../stores/catalog.store";
import { colors, font, spacing } from "../theme";
import { sanitizeDecimal, sanitizeInt, toNum } from "../utils/format";
import type { Product, ProductInput } from "../types";

const UNITS = ["kg", "pcs", "litre", "dozen", "gram", "pack"].map((u) => ({ value: u, label: u }));

interface Props {
  initial?: Product;
  submitting: boolean;
  onSubmit: (input: ProductInput) => void;
}

/** Create or edit. Stock of an existing product is changed through "Adjust stock" so it is logged. */
export default function ProductForm({ initial, submitting, onSubmit }: Props) {
  const { categories, loadCategories } = useCatalogStore();
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [price, setPrice] = useState(initial ? String(toNum(initial.price)) : "");
  const [stock, setStock] = useState("");
  const [lowStock, setLowStock] = useState(String(initial?.lowStockAlert ?? 10));
  const [unit, setUnit] = useState(initial?.unit ?? "kg");
  const [categoryId, setCategoryId] = useState<number | 0>(initial?.categoryId ?? 0);
  const [error, setError] = useState("");

  useEffect(() => { void loadCategories(); }, [loadCategories]);

  const submit = () => {
    setError("");
    if (!name.trim()) return setError("Product name is required");
    if (toNum(price) <= 0) return setError("Enter a price greater than 0");
    if (!categoryId) return setError("Choose a category");
    onSubmit({
      name: name.trim(),
      description: description.trim() || undefined,
      price: toNum(price),
      ...(initial ? {} : { stock: Number(stock || 0) }),
      lowStockAlert: Number(lowStock || 10),
      unit,
      categoryId,
    });
  };

  return (
    <Screen>
      <Card>
        <Field label="Product name *" value={name} onChangeText={setName} placeholder="e.g. Tomato" />
        <Field label="Price (Rs.) *" value={price} onChangeText={(t) => setPrice(sanitizeDecimal(t))} keyboardType="decimal-pad" placeholder="0" />
        <Text style={styles.label}>{tr("Unit")}</Text>
        <Chips options={UNITS} value={unit} onChange={setUnit} />
        <Text style={styles.label}>Category *</Text>
        {categories.length === 0 ? (
          <Text style={styles.hint}>No categories yet. Add one from More → Categories first.</Text>
        ) : (
          <Chips options={categories.map((c) => ({ value: c.id, label: c.name }))} value={categoryId} onChange={setCategoryId} />
        )}
        {!initial && (
          <Field label="Opening stock" value={stock} onChangeText={(t) => setStock(sanitizeInt(t))} keyboardType="number-pad" placeholder="0" hint="Whole numbers only" />
        )}
        <Field label="Low-stock alert at" value={lowStock} onChangeText={(t) => setLowStock(sanitizeInt(t))} keyboardType="number-pad" hint="You are warned when stock falls to this number" />
        <Field label={tr("Description")} value={description} onChangeText={setDescription} placeholder={tr("Optional")} multiline />
      </Card>
      {!!error && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}
      <Button label={initial ? "Save changes" : "Add product"} icon="checkmark" loading={submitting} onPress={submit} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { color: colors.textMuted, fontSize: font.sm, fontWeight: "500" },
  hint: { color: colors.textMuted, fontSize: font.sm },
  error: { color: colors.danger, fontSize: font.sm, padding: spacing.sm },
});
