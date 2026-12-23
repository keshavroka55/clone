import { tr } from "../i18n";
import { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Screen from "./Screen";
import { productApi } from "../api/catalog";
import Field from "./Field";
import Button from "./Button";
import Chips from "./Chips";
import { Card, KeyValue, SectionTitle } from "./Card";
import ProductPicker from "./ProductPicker";
import CustomerPicker from "./CustomerPicker";
import { colors, font, radius, spacing } from "../theme";
import { formatMoney, isValidDateOnly, sanitizeDecimal, toDateOnly, toNum } from "../utils/format";
import type { Bill, BillInput, BillStatus, ProductOption } from "../types";

const UNITS = ["kg", "pcs", "litre", "dozen", "g", "pack", "bundle"].map((u) => ({ value: u, label: u }));

interface ItemState { key: number; productId: number | null; description: string; quantity: string; unit: string; rate: string }

let nextKey = 1;
const blankItem = (): ItemState => ({ key: nextKey++, productId: null, description: "", quantity: "1", unit: "kg", rate: "" });

interface Props {
  initial?: Bill;
  submitting: boolean;
  onSubmit: (input: BillInput) => void;
}

export default function BillForm({ initial, submitting, onSubmit }: Props) {
  const [customerName, setCustomerName] = useState(initial?.customerName ?? "");
  const [address, setAddress] = useState(initial?.customerAddress ?? "");
  const [pan, setPan] = useState(initial?.customerPAN ?? "");
  const [date, setDate] = useState(initial ? initial.saleDate.slice(0, 10) : toDateOnly());
  const [note, setNote] = useState(initial?.note ?? "");
  const [paid, setPaid] = useState(initial ? String(toNum(initial.paidAmount) || "") : "");
  const [items, setItems] = useState<ItemState[]>(
    initial?.items.length
      ? initial.items.map((i) => ({
          key: nextKey++, productId: i.productId, description: i.description,
          quantity: String(toNum(i.quantity)), unit: i.unit, rate: String(toNum(i.rate)),
        }))
      : [blankItem()]
  );
  const [pickerFor, setPickerFor] = useState<number | null>(null);
  const [customerPicker, setCustomerPicker] = useState(false);
  const [error, setError] = useState("");

  const total = useMemo(() => items.reduce((s, i) => s + toNum(i.quantity) * toNum(i.rate), 0), [items]);
  const paidNum = Math.min(toNum(paid), total);

  const patch = (key: number, p: Partial<ItemState>) => setItems((list) => list.map((i) => (i.key === key ? { ...i, ...p } : i)));

  const pickProduct = (p: ProductOption) => {
    if (pickerFor !== null) patch(pickerFor, { productId: p.id, description: p.name, unit: p.unit, rate: String(toNum(p.price)) });
  };

  const [quick, setQuick] = useState<ProductOption[]>([]);
  useEffect(() => { productApi.list().then((r) => setQuick(r.slice(0, 12))).catch(() => {}); }, []);
  const addProduct = (p: ProductOption) => setItems((list) => {
    const same = list.find((i) => i.productId === p.id);
    if (same) return list.map((i) => (i === same ? { ...i, quantity: String(toNum(i.quantity) + 1) } : i));
    const row = { ...blankItem(), productId: p.id, description: p.name, unit: p.unit, rate: String(toNum(p.price)) };
    return [...list.filter((i) => i.description.trim()), row];
  });

  const submit = (status: BillStatus) => {
    setError("");
    if (!customerName.trim()) return setError("Customer name is required");
    if (!isValidDateOnly(date)) return setError("Date must look like 2026-12-31");
    const filled = items.filter((i) => i.description.trim());
    if (filled.length === 0) return setError("Add at least one item");
    for (const [n, i] of filled.entries()) {
      if (toNum(i.quantity) <= 0) return setError(`Item ${n + 1}: quantity must be more than 0`);
      if (toNum(i.rate) <= 0) return setError(`Item ${n + 1}: rate must be more than 0`);
    }
    onSubmit({
      customerName: customerName.trim(),
      customerAddress: address.trim() || undefined,
      customerPAN: pan.trim() || undefined,
      saleDate: date,
      paidAmount: paidNum,
      note: note.trim() || undefined,
      status,
      items: filled.map((i) => ({
        productId: i.productId, description: i.description.trim(), quantity: toNum(i.quantity), unit: i.unit, rate: toNum(i.rate),
      })),
    });
  };

  return (
    <Screen>
      <Card>
        <SectionTitle title={tr("Customer")} action={tr("From khata")} onAction={() => setCustomerPicker(true)} />
        <Field label="Name *" value={customerName} onChangeText={setCustomerName} placeholder="Customer name" />
        <Field label={tr("Address")} value={address} onChangeText={setAddress} placeholder={tr("Optional")} />
        <Field label="PAN" value={pan} onChangeText={setPan} placeholder={tr("Optional")} keyboardType="number-pad" />
        <Field label="Date *" value={date} onChangeText={setDate} placeholder="YYYY-MM-DD" keyboardType="numbers-and-punctuation" maxLength={10} />
      </Card>

      <SectionTitle title={tr("Items")} />
      {quick.length > 0 && (
        <View style={styles.quick}>
          {quick.map((p) => (
            <Pressable key={p.id} style={styles.chip} onPress={() => addProduct(p)} accessibilityRole="button" accessibilityLabel={`Add ${p.name}`}>
              <Text style={styles.chipName}>{p.name}</Text>
              <Text style={styles.itemNo}>{formatMoney(p.price)}/{p.unit}</Text>
            </Pressable>
          ))}
        </View>
      )}
      {items.map((item, idx) => (
        <Card key={item.key}>
          <View style={styles.itemHeader}>
            <Text style={styles.itemNo}>Item {idx + 1}</Text>
            {items.length > 1 && (
              <Pressable onPress={() => setItems((l) => l.filter((i) => i.key !== item.key))} hitSlop={12} accessibilityRole="button" accessibilityLabel={`Remove item ${idx + 1}`}>
                <Ionicons name="trash-outline" size={22} color={colors.danger} />
              </Pressable>
            )}
          </View>
          <Field
            value={item.description}
            onChangeText={(t) => patch(item.key, { description: t, productId: null })}
            placeholder="Item name"
          />
          <Button label={tr("Pick from products")} icon="search" variant="secondary" small onPress={() => setPickerFor(item.key)} />
          <View style={styles.pair}>
            <View style={{ flex: 1 }}>
              <Field label={tr("Quantity")} value={item.quantity} onChangeText={(t) => patch(item.key, { quantity: sanitizeDecimal(t) })} keyboardType="decimal-pad" selectTextOnFocus />
            </View>
            <View style={{ flex: 1 }}>
              <Field label="Rate (Rs.)" value={item.rate} onChangeText={(t) => patch(item.key, { rate: sanitizeDecimal(t) })} keyboardType="decimal-pad" placeholder="0" />
            </View>
          </View>
          <Chips options={UNITS} value={item.unit} onChange={(u) => patch(item.key, { unit: u })} />
          <KeyValue label={tr("Amount")} value={formatMoney(toNum(item.quantity) * toNum(item.rate))} strong />
        </Card>
      ))}
      <Button label={tr("Add another item")} icon="add" variant="ghost" onPress={() => setItems((l) => [...l, blankItem()])} />

      <Card>
        <Field label={tr("Amount paid now (Rs.)")} value={paid} onChangeText={(t) => setPaid(sanitizeDecimal(t))} keyboardType="decimal-pad" placeholder="0" />
        <Field label={tr("Note")} value={note} onChangeText={setNote} placeholder={tr("Optional")} multiline />
        <KeyValue label={tr("Total")} value={formatMoney(total)} strong />
        <KeyValue label={tr("Paid")} value={formatMoney(paidNum)} />
        <KeyValue label={tr("Remaining")} value={formatMoney(total - paidNum)} tone={total - paidNum > 0 ? colors.warning : colors.success} />
      </Card>

      {!!error && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}

      <View style={{ gap: spacing.sm }}>
        <Button label={tr("Confirm bill")} icon="checkmark-circle" loading={submitting} onPress={() => submit("CONFIRMED")} />
        <Button label={tr("Save as draft")} variant="secondary" disabled={submitting} onPress={() => submit("DRAFT")} />
      </View>

      <ProductPicker visible={pickerFor !== null} onClose={() => setPickerFor(null)} onPick={pickProduct} />
      <CustomerPicker
        visible={customerPicker}
        onClose={() => setCustomerPicker(false)}
        onPick={(c) => { setCustomerName(c.name); if (c.address) setAddress(c.address); }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  quick: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  chip: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, minHeight: 48 },
  chipName: { color: colors.text, fontSize: font.md, fontWeight: "600" },
  itemHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  itemNo: { color: colors.textMuted, fontSize: font.sm, fontWeight: "600" },
  pair: { flexDirection: "row", gap: spacing.md },
  error: { color: colors.danger, fontSize: font.sm, backgroundColor: colors.danger + "1A", padding: spacing.md, borderRadius: radius.md },
});
