import { tr } from "../../../i18n";
import { useCallback, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import Screen from "../../../components/Screen";
import Button from "../../../components/Button";
import CustomerPicker from "../../../components/CustomerPicker";
import { Badge, Card, KeyValue, SectionTitle } from "../../../components/Card";
import { ErrorBanner, Loading } from "../../../components/Feedback";
import { billApi } from "../../../api/bills";
import { khataApi } from "../../../api/khata";
import { useFocusLoad } from "../../../hooks/useFocusLoad";
import { confirm, notify } from "../../../utils/confirm";
import { colors, font, spacing } from "../../../theme";
import { errorMessage, formatDate, formatMoney, formatQty, toNum } from "../../../utils/format";
import { statusTone } from "../../../utils/status";
import type { Bill, BillInput, BillStatus, Customer } from "../../../types";

const toInput = (b: Bill, status: BillStatus): BillInput => ({
  customerName: b.customerName,
  customerAddress: b.customerAddress ?? undefined,
  customerPAN: b.customerPAN ?? undefined,
  saleDate: b.saleDate.slice(0, 10),
  paidAmount: toNum(b.paidAmount),
  note: b.note ?? undefined,
  status,
  items: b.items.map((i) => ({ productId: i.productId, description: i.description, quantity: toNum(i.quantity), unit: i.unit, rate: toNum(i.rate) })),
});

export default function BillDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [bill, setBill] = useState<Bill | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [picker, setPicker] = useState(false);

  const load = useCallback(async () => {
    try { setBill(await billApi.get(Number(id))); setError(""); } catch (e) { setError(errorMessage(e, "Could not load bill")); }
  }, [id]);
  const { refreshing, refresh } = useFocusLoad(load);

  if (error && !bill) return <Screen><ErrorBanner message={error} onRetry={load} /></Screen>;
  if (!bill) return <Loading />;

  const total = toNum(bill.totalAmount);
  const paid = toNum(bill.paidAmount);

  const changeStatus = async (status: BillStatus) => {
    setBusy(true);
    try { setBill(await billApi.update(bill.id, toInput(bill, status)).then(() => billApi.get(bill.id))); }
    catch (e) { notify("Could not update bill", errorMessage(e)); }
    finally { setBusy(false); }
  };

  const remove = async () => {
    if (!(await confirm("Delete bill?", `${bill.billNumber} will be removed permanently.`))) return;
    setBusy(true);
    try { await billApi.remove(bill.id); router.back(); }
    catch (e) { notify("Could not delete", errorMessage(e)); setBusy(false); }
  };

  const addToKhata = async (customer: Customer) => {
    const note = paid > 0 ? `\n\nNote: ${formatMoney(paid)} was already paid, but the khata is credited with the full bill total. Record that part as a payment afterwards if needed.` : "";
    if (!(await confirm("Add to khata?", `${formatMoney(total)} will be added to ${customer.name}'s khata.${note}`, "Add", false))) return;
    setBusy(true);
    try {
      await khataApi.addCredit({ customerId: customer.id, billId: bill.id });
      notify("Added", `${bill.billNumber} is now in ${customer.name}'s khata.`);
    } catch (e) { notify("Could not add to khata", errorMessage(e)); }
    finally { setBusy(false); }
  };

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Stack.Screen options={{ title: bill.billNumber }} />
      <Card>
        <View style={styles.top}>
          <Text style={styles.customer}>{bill.customerName}</Text>
          <Badge label={bill.status} tone={statusTone(bill.status)} />
        </View>
        <Text style={styles.muted}>{formatDate(bill.saleDate)}</Text>
        {!!bill.customerAddress && <Text style={styles.muted}>{bill.customerAddress}</Text>}
        {!!bill.customerPAN && <Text style={styles.muted}>PAN: {bill.customerPAN}</Text>}
      </Card>

      <Card>
        <SectionTitle title={tr("Items")} />
        {bill.items.map((i, n) => (
          <View key={i.id ?? n} style={styles.item}>
            <View style={{ flex: 1 }}>
              <Text style={styles.itemName}>{i.description}</Text>
              <Text style={styles.muted}>{formatQty(i.quantity)} {i.unit} × {formatMoney(i.rate)}</Text>
            </View>
            <Text style={styles.itemAmt}>{formatMoney(toNum(i.quantity) * toNum(i.rate))}</Text>
          </View>
        ))}
      </Card>

      <Card>
        <KeyValue label={tr("Total")} value={formatMoney(total)} strong />
        <KeyValue label={tr("Paid")} value={formatMoney(paid)} />
        <KeyValue label={tr("Remaining")} value={formatMoney(total - paid)} tone={total - paid > 0 ? colors.warning : colors.success} />
        {!!bill.amountInWords && <Text style={styles.muted}>{bill.amountInWords}</Text>}
        {!!bill.note && <Text style={styles.muted}>Note: {bill.note}</Text>}
      </Card>

      <View style={{ gap: spacing.sm }}>
        {bill.status === "DRAFT" && <Button label={tr("Confirm bill")} icon="checkmark-circle" loading={busy} onPress={() => changeStatus("CONFIRMED")} />}
        <Button label="Add to customer khata" icon="book" variant="secondary" disabled={busy} onPress={() => setPicker(true)} />
        <Button label="Edit bill" icon="create" variant="secondary" disabled={busy} onPress={() => router.push(`/bills/${bill.id}/edit`)} />
        {bill.status !== "CANCELLED" && <Button label="Cancel bill" icon="close-circle" variant="ghost" disabled={busy} onPress={async () => { if (await confirm("Cancel this bill?", "It will no longer count in your sales totals.", "Cancel bill")) await changeStatus("CANCELLED"); }} />}
        {bill.status === "CANCELLED" && <Button label="Restore as draft" variant="ghost" disabled={busy} onPress={() => changeStatus("DRAFT")} />}
        <Button label="Delete bill" icon="trash" variant="danger" disabled={busy} onPress={remove} />
      </View>

      <CustomerPicker visible={picker} onClose={() => setPicker(false)} onPick={addToKhata} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.md },
  customer: { color: colors.text, fontSize: font.xl, fontWeight: "800", flex: 1 },
  muted: { color: colors.textMuted, fontSize: font.sm },
  item: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: 4 },
  itemName: { color: colors.text, fontSize: font.md, fontWeight: "600" },
  itemAmt: { color: colors.text, fontWeight: "700" },
});
