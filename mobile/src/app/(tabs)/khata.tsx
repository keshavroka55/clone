import { useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import Field from "../../components/Field";
import Chips from "../../components/Chips";
import Fab from "../../components/Fab";
import { Card } from "../../components/Card";
import { EmptyState, ErrorBanner, Loading } from "../../components/Feedback";
import { useKhataStore } from "../../stores/khata.store";
import { useFocusLoad } from "../../hooks/useFocusLoad";
import { colors, font, spacing } from "../../theme";
import { formatMoney, formatMoneyShort, toNum } from "../../utils/format";

export default function KhataTab() {
  const router = useRouter();
  const { customers, loading, error, load } = useKhataStore();
  const { refreshing, refresh } = useFocusLoad(load);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "due">("all");

  const totalDue = useMemo(() => customers.reduce((s, c) => s + Math.max(0, toNum(c.khata?.balance)), 0), [customers]);
  const dueCount = useMemo(() => customers.filter((c) => toNum(c.khata?.balance) > 0).length, [customers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) =>
      c.isActive &&
      (!q || c.name.toLowerCase().includes(q) || c.phone.includes(q)) &&
      (filter === "all" || toNum(c.khata?.balance) > 0)
    );
  }, [customers, search, filter]);

  return (
    <View style={styles.root}>
      <View style={styles.top}>
        <Card style={{ backgroundColor: colors.accent + "22", borderWidth: 1, borderColor: colors.accent + "55" }}>
          <Text style={styles.muted}>Customers owe you</Text>
          <Text style={styles.big}>{formatMoneyShort(totalDue)}</Text>
          <Text style={styles.muted}>{dueCount} customer{dueCount === 1 ? "" : "s"} with balance</Text>
        </Card>
        <Field placeholder="Search name or phone" value={search} onChangeText={setSearch} autoCorrect={false} />
        <Chips options={[{ value: "all" as const, label: "All" }, { value: "due" as const, label: "Owes money" }]} value={filter} onChange={setFilter} />
      </View>
      {!!error && <View style={{ paddingHorizontal: spacing.lg }}><ErrorBanner message={error} onRetry={load} /></View>}
      {loading && customers.length === 0 ? (
        <Loading />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(c) => String(c.id)}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.accent} colors={[colors.accent]} />}
          ListEmptyComponent={<EmptyState icon="people-outline" title="No customers" message="Add a customer with the + button" />}
          renderItem={({ item }) => {
            const balance = toNum(item.khata?.balance);
            return (
              <Card onPress={() => router.push(`/customers/${item.id}`)} style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
                  <Text style={styles.muted}>{item.phone}</Text>
                </View>
                <Text style={[styles.balance, { color: balance > 0 ? colors.warning : balance < 0 ? colors.accent : colors.success }]}>{balance > 0 ? formatMoney(balance) : balance < 0 ? `Advance ${formatMoney(-balance)}` : "Settled"}</Text>
              </Card>
            );
          }}
        />
      )}
      <Fab label="Add customer" icon="person-add" onPress={() => router.push("/customers/new")} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  top: { padding: spacing.lg, paddingBottom: spacing.sm, gap: spacing.sm },
  list: { padding: spacing.lg, paddingTop: spacing.sm, paddingBottom: 100, gap: spacing.md },
  big: { color: colors.text, fontSize: 32, fontWeight: "800" },
  muted: { color: colors.textMuted, fontSize: font.sm },
  name: { color: colors.text, fontSize: font.md, fontWeight: "700" },
  balance: { fontSize: font.md, fontWeight: "800" },
});
