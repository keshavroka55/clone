import { tr } from "../../i18n";
import { useEffect } from "react";
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import Field from "../../components/Field";
import Chips from "../../components/Chips";
import Fab from "../../components/Fab";
import { Badge, Card } from "../../components/Card";
import { EmptyState, ErrorBanner, Loading } from "../../components/Feedback";
import { useBillsStore } from "../../stores/bills.store";
import { useFocusLoad } from "../../hooks/useFocusLoad";
import { useDebounced } from "../../hooks/useDebounced";
import { colors, font, spacing } from "../../theme";
import { formatDate, formatMoney, toNum } from "../../utils/format";
import { statusTone } from "../../utils/status";
import type { Bill } from "../../types";

const STATUS = [
  { value: "" as const, label: "All" },
  { value: "CONFIRMED" as const, label: "Confirmed" },
  { value: "DRAFT" as const, label: "Draft" },
  { value: "CANCELLED" as const, label: "Cancelled" },
];

export default function BillsTab() {
  const router = useRouter();
  const { bills, loading, loadingMore, error, search, status, total, setFilters, load, loadMore } = useBillsStore();
  const { refreshing, refresh } = useFocusLoad(load);
  const debounced = useDebounced(search);

  // reload when the search text settles or the status chip changes
  useEffect(() => { void load(); }, [debounced, status]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <View style={styles.root}>
      <View style={styles.filters}>
        <Field placeholder="Search bill number or customer" value={search} onChangeText={(t) => setFilters({ search: t })} autoCorrect={false} returnKeyType="search" />
        <Chips options={STATUS} value={status} onChange={(s) => setFilters({ status: s })} />
      </View>
      {!!error && <View style={{ paddingHorizontal: spacing.lg }}><ErrorBanner message={error} onRetry={load} /></View>}
      {loading && bills.length === 0 ? (
        <Loading />
      ) : (
        <FlatList
          data={bills}
          keyExtractor={(b) => String(b.id)}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.accent} colors={[colors.accent]} />}
          onEndReached={loadMore}
          onEndReachedThreshold={0.4}
          ListHeaderComponent={total > 0 ? <Text style={styles.count}>{total} bill{total === 1 ? "" : "s"}</Text> : undefined}
          ListEmptyComponent={<EmptyState icon="receipt-outline" title={tr("No bills found")} message="Create your first bill with the + button" />}
          ListFooterComponent={loadingMore ? <ActivityIndicator color={colors.accent} style={{ margin: spacing.lg }} /> : undefined}
          renderItem={({ item }) => <BillRow bill={item} onPress={() => router.push(`/bills/${item.id}`)} />}
        />
      )}
      <Fab label={tr("New bill")} onPress={() => router.push("/bills/new")} />
    </View>
  );
}

function BillRow({ bill, onPress }: { bill: Bill; onPress: () => void }) {
  const due = toNum(bill.totalAmount) - toNum(bill.paidAmount);
  return (
    <Card onPress={onPress}>
      <View style={styles.rowTop}>
        <Text style={styles.number}>{bill.billNumber}</Text>
        <Badge label={bill.status} tone={statusTone(bill.status)} />
      </View>
      <Text style={styles.customer} numberOfLines={1}>{bill.customerName}</Text>
      <View style={styles.rowTop}>
        <Text style={styles.muted}>{formatDate(bill.saleDate)} · {bill.items.length} item{bill.items.length === 1 ? "" : "s"}</Text>
        <Text style={styles.amount}>{formatMoney(bill.totalAmount)}</Text>
      </View>
      {bill.status === "CONFIRMED" && due > 0 && <Text style={styles.due}>Remaining {formatMoney(due)}</Text>}
    </Card>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  filters: { padding: spacing.lg, paddingBottom: spacing.sm, gap: spacing.sm },
  list: { padding: spacing.lg, paddingTop: spacing.sm, paddingBottom: 100, gap: spacing.md },
  count: { color: colors.textMuted, fontSize: font.xs, marginBottom: spacing.xs },
  rowTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.md },
  number: { color: colors.accent, fontWeight: "700", fontSize: font.sm },
  customer: { color: colors.text, fontSize: font.lg, fontWeight: "700" },
  muted: { color: colors.textMuted, fontSize: font.sm, flexShrink: 1 },
  amount: { color: colors.text, fontWeight: "800", fontSize: font.md },
  due: { color: colors.warning, fontSize: font.sm, fontWeight: "600" },
});
