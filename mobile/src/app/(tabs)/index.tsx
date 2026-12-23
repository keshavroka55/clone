import { tr } from "../../i18n";
import { StyleSheet, Text, View, Pressable } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Screen from "../../components/Screen";
import Button from "../../components/Button";
import { Card, KeyValue, SectionTitle } from "../../components/Card";
import { ErrorBanner, Loading } from "../../components/Feedback";
import { useDashboardStore } from "../../stores/dashboard.store";
import { useAuthStore } from "../../stores/auth.store";
import { useFocusLoad } from "../../hooks/useFocusLoad";
import { colors, font, radius, spacing, TOUCH } from "../../theme";
import { formatMoneyShort } from "../../utils/format";

export default function Dashboard() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const { overview, loading, error, load } = useDashboardStore();
  const { refreshing, refresh } = useFocusLoad(load);

  if (!overview && loading) return <Loading label="Loading your shop…" />;


  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <View>
        <Text style={styles.hello}>Hello, {user?.name?.split(" ")[0] ?? "there"} 👋</Text>
        <Text style={styles.muted}>Here is how the shop is doing</Text>
      </View>

      {!!error && <ErrorBanner message={error} onRetry={load} />}

      {overview && (
        <>
          <Button label={tr("New bill")} icon="receipt" onPress={() => router.push("/bills/new")} />

          <SectionTitle title={tr("Needs attention")} />
          <View style={styles.grid}>
            <Tile icon="warning" tone={overview.inventory.outOfStockCount > 0 ? colors.danger : colors.warning} label={tr("Low stock")} value={String(overview.inventory.lowStockCount)} hint={overview.inventory.outOfStockCount ? `${overview.inventory.outOfStockCount} out of stock` : "items"} onPress={() => router.push({ pathname: "/products", params: { low: "1" } })} />
            <Tile icon="book" tone={colors.accent} label={tr("Customers owe")} value={formatMoneyShort(overview.khata.outstandingTotal)} hint={`${overview.khata.customersWithBalance} customers`} onPress={() => router.push("/khata")} />
            <Tile icon="document-text" tone={colors.warning} label={tr("Draft bills")} value={String(overview.bills.draftCount)} hint="not confirmed" onPress={() => router.push("/bills")} />
          </View>

          {overview.inventory.lowStock.length > 0 && (
            <Card>
              <SectionTitle title={tr("Restock soon")} action={tr("See all")} onAction={() => router.push({ pathname: "/products", params: { low: "1" } })} />
              {overview.inventory.lowStock.slice(0, 5).map((i) => (
                <KeyValue key={i.id} label={i.name} value={`${i.stock} ${i.unit}`} tone={i.stock <= 0 ? colors.danger : colors.warning} />
              ))}
            </Card>
          )}

        </>
      )}
    </Screen>
  );
}

function Tile({ icon, tone, label, value, hint, onPress }: { icon: keyof typeof Ionicons.glyphMap; tone: string; label: string; value: string; hint: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.tile, pressed && { opacity: 0.85 }]} accessibilityRole="button" accessibilityLabel={`${label}: ${value}, ${hint}`}>
      <View style={[styles.tileIcon, { backgroundColor: tone + "26" }]}><Ionicons name={icon} size={20} color={tone} /></View>
      <Text style={styles.tileLabel}>{label}</Text>
      <Text style={styles.tileValue}>{value}</Text>
      <Text style={styles.tileHint}>{hint}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hello: { color: colors.text, fontSize: font.xl, fontWeight: "800" },
  muted: { color: colors.textMuted, fontSize: font.sm },
  big: { color: colors.text, fontSize: 34, fontWeight: "800" },
  quick: { flexDirection: "row", gap: spacing.md },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  tile: { width: "47.8%", backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, gap: 2, minHeight: TOUCH * 2 },
  tileIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center", marginBottom: 6 },
  tileLabel: { color: colors.textMuted, fontSize: font.xs },
  tileValue: { color: colors.text, fontSize: font.xl, fontWeight: "800" },
  tileHint: { color: colors.textMuted, fontSize: font.xs },
  legend: { flexDirection: "row", gap: spacing.lg, justifyContent: "center", marginTop: spacing.sm },
  rank: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: 4 },
  rankNo: { color: colors.accent, fontWeight: "800", width: 20, textAlign: "center" },
  rankName: { color: colors.text, fontSize: font.md, fontWeight: "600" },
  rankMoney: { color: colors.text, fontWeight: "700", fontSize: font.sm },
});
