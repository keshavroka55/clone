import { tr } from "../../i18n";
import { useCallback, useState } from "react";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Screen from "../../components/Screen";
import Button from "../../components/Button";
import Field from "../../components/Field";
import Sheet from "../../components/Sheet";
import { Badge, Card, KeyValue, SectionTitle } from "../../components/Card";
import { ErrorBanner, Loading } from "../../components/Feedback";
import { customerApi, khataApi } from "../../api/khata";
import { useKhataStore } from "../../stores/khata.store";
import { useFocusLoad } from "../../hooks/useFocusLoad";
import { confirm, notify } from "../../utils/confirm";
import { colors, font, radius, spacing } from "../../theme";
import { errorMessage, formatDate, formatMoney, formatQty, sanitizeDecimal, toNum } from "../../utils/format";
import type { Customer, KhataEntry, KhataLedger } from "../../types";

type SheetKind = "payment" | "credit" | "reverse" | "edit" | null;

export default function CustomerDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const customerId = Number(id);
  const router = useRouter();
  const reloadList = useKhataStore((s) => s.load);

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [ledger, setLedger] = useState<KhataLedger | null>(null);
  const [entries, setEntries] = useState<KhataEntry[]>([]);
  const [error, setError] = useState("");
  const [sheet, setSheet] = useState<SheetKind>(null);
  const [saving, setSaving] = useState(false);

  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [target, setTarget] = useState<KhataEntry | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");

  const load = useCallback(async () => {
    try {
      const [c, l] = await Promise.all([customerApi.get(customerId), khataApi.ledger(customerId, 1)]);
      setCustomer(c); setLedger(l); setEntries(l.entries); setError("");
    } catch (e) { setError(errorMessage(e, "Could not load customer")); }
  }, [customerId]);
  const { refreshing, refresh } = useFocusLoad(load);

  if (error && !customer) return <Screen><ErrorBanner message={error} onRetry={load} /></Screen>;
  if (!customer || !ledger) return <Loading />;

  const balance = toNum(ledger.khata.balance);
  const page = ledger.pagination.page;
  const hasMore = page < ledger.pagination.totalPages;

  const close = () => { setSheet(null); setAmount(""); setNote(""); setTarget(null); };
  const after = async () => { close(); await load(); void reloadList(); };

  const run = async (fn: () => Promise<unknown>, failTitle: string) => {
    if (saving) return;
    setSaving(true);
    try { await fn(); await after(); }
    catch (e) { notify(failTitle, errorMessage(e)); }
    finally { setSaving(false); }
  };

  const submitMoney = () => {
    const value = toNum(amount);
    if (value <= 0) return notify("Enter an amount greater than 0");
    if (sheet === "payment" && value > balance) return notify("Too much", `The customer only owes ${formatMoney(balance)}.`);
    return run(
      () => sheet === "payment"
        ? khataApi.addPayment({ customerId, amount: value, note: note.trim() || undefined })
        : khataApi.addCredit({ customerId, amount: value, note: note.trim() || undefined }),
      sheet === "payment" ? "Could not record payment" : "Could not add credit"
    );
  };

  const submitReverse = () => {
    if (!target) return;
    if (note.trim().length < 3) return notify("Please give a reason", "At least 3 characters.");
    return run(() => khataApi.reverse(target.id, note.trim()), "Could not reverse entry");
  };

  const openEdit = () => { setName(customer.name); setPhone(customer.phone); setAddress(customer.address ?? ""); setSheet("edit"); };
  const submitEdit = () => {
    if (!name.trim() || phone.length < 7) return notify("Name and a valid phone are required");
    return run(() => customerApi.update(customerId, { name: name.trim(), phone, address: address.trim() }), "Could not update customer");
  };

  const loadMore = async () => {
    try {
      const l = await khataApi.ledger(customerId, page + 1);
      setEntries((e) => [...e, ...l.entries]); setLedger(l);
    } catch (e) { notify("Could not load more", errorMessage(e)); }
  };

  const deactivate = async () => {
    if (!(await confirm("Remove customer?", balance > 0 ? `${customer.name} still owes ${formatMoney(balance)}. Settle the khata first.` : `${customer.name} will be hidden from your list.`, "Remove"))) return;
    try { await customerApi.deactivate(customerId); void reloadList(); router.back(); }
    catch (e) { notify("Could not remove customer", errorMessage(e)); }
  };

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Stack.Screen options={{ title: customer.name }} />
      <Card>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.muted}>{balance > 0 ? "Customer owes" : balance < 0 ? "Paid in advance" : "Balance"}</Text>
            <Text style={[styles.big, { color: balance > 0 ? colors.warning : balance < 0 ? colors.accent : colors.success }]}>{balance === 0 ? "Settled" : formatMoney(Math.abs(balance))}</Text>
          </View>
          <Pressable onPress={openEdit} hitSlop={12} accessibilityRole="button" accessibilityLabel="Edit customer"><Ionicons name="create-outline" size={24} color={colors.textMuted} /></Pressable>
        </View>
        <KeyValue label="Total credit" value={formatMoney(ledger.khata.totalCredit)} />
        <KeyValue label="Total paid" value={formatMoney(ledger.khata.totalPaid)} />
        <Pressable onPress={() => Linking.openURL(`tel:${customer.phone}`)} style={styles.call} accessibilityRole="button" accessibilityLabel={`Call ${customer.phone}`}>
          <Ionicons name="call" size={18} color={colors.accent} />
          <Text style={styles.callText}>{customer.phone}</Text>
        </Pressable>
        {!!customer.address && <Text style={styles.muted}>{customer.address}</Text>}
      </Card>

      <View style={{ flexDirection: "row", gap: spacing.md }}>
        <Button label="Got payment" icon="cash" onPress={() => setSheet("payment")} disabled={balance <= 0} style={{ flex: 1 }} />
        <Button label="Add credit" icon="add-circle" variant="secondary" onPress={() => setSheet("credit")} style={{ flex: 1 }} />
      </View>

      <SectionTitle title="Ledger & purchases" />
      {entries.length === 0 && <Text style={styles.muted}>No transactions yet.</Text>}
      {entries.map((e) => {
        const isCredit = e.type === "CREDIT";
        return (
          <Card key={e.id}>
            <View style={styles.row}>
              <View style={{ flex: 1, gap: 2 }}>
                <Badge label={isCredit ? "CREDIT" : "PAYMENT"} tone={isCredit ? "warning" : "success"} />
                <Text style={styles.muted}>{formatDate(e.entryDate)}</Text>
              </View>
              <Text style={[styles.amount, { color: isCredit ? colors.warning : colors.success }]}>{isCredit ? "+" : "−"}{formatMoney(e.amount)}</Text>
            </View>
            {!!e.bill && (
              <View style={styles.bill}>
                <Text style={styles.billTitle}>{e.bill.billNumber ?? "Bill"} · {formatMoney(e.bill.totalAmount)}</Text>
                {e.bill.items?.map((i) => <Text key={i.id} style={styles.muted}>• {i.description} — {formatQty(i.quantity)} {i.unit}</Text>)}
              </View>
            )}
            {!!e.note && <Text style={styles.muted}>{e.note}</Text>}
            <Pressable onPress={() => { setTarget(e); setSheet("reverse"); }} hitSlop={8} accessibilityRole="button" accessibilityLabel="Reverse this entry">
              <Text style={styles.reverse}>Reverse entry</Text>
            </Pressable>
          </Card>
        );
      })}
      {hasMore && <Button label={tr("Load more")} variant="ghost" onPress={loadMore} />}

      <Button label="Remove customer" icon="trash" variant="ghost" onPress={deactivate} />

      <Sheet visible={sheet === "payment" || sheet === "credit"} title={sheet === "payment" ? "Record payment" : "Add credit"} onClose={close}>
        <Field label="Amount (Rs.)" value={amount} onChangeText={(t) => setAmount(sanitizeDecimal(t))} keyboardType="decimal-pad" autoFocus hint={sheet === "payment" ? `Customer owes ${formatMoney(balance)}` : undefined} />
        <Field label={tr("Note (optional)")} value={note} onChangeText={setNote} />
        <Button label={tr("Save")} loading={saving} onPress={submitMoney} />
      </Sheet>

      <Sheet visible={sheet === "reverse"} title="Reverse entry" onClose={close}>
        <Text style={styles.muted}>A reversal adds an opposite entry. The original stays in the ledger for your records.</Text>
        <Field label="Reason *" value={note} onChangeText={setNote} placeholder="e.g. Wrong customer" autoFocus />
        <Button label="Reverse entry" variant="danger" loading={saving} onPress={submitReverse} />
      </Sheet>

      <Sheet visible={sheet === "edit"} title={tr("Edit customer")} onClose={close}>
        <Field label={tr("Name")} value={name} onChangeText={setName} />
        <Field label="Phone" value={phone} onChangeText={(t) => setPhone(t.replace(/[^0-9]/g, ""))} keyboardType="phone-pad" />
        <Field label={tr("Address")} value={address} onChangeText={setAddress} />
        <Button label={tr("Save")} loading={saving} onPress={submitEdit} />
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  big: { fontSize: 32, fontWeight: "800" },
  muted: { color: colors.textMuted, fontSize: font.sm },
  amount: { fontSize: font.lg, fontWeight: "800" },
  call: { flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: 44 },
  callText: { color: colors.accent, fontSize: font.md, fontWeight: "600" },
  bill: { backgroundColor: colors.bg, borderRadius: radius.md, padding: spacing.md, gap: 2 },
  billTitle: { color: colors.text, fontWeight: "700", fontSize: font.sm },
  reverse: { color: colors.danger, fontSize: font.sm, fontWeight: "600", paddingVertical: spacing.xs },
});
