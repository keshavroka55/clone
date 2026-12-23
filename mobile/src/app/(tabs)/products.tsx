import { useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import Field from "../../components/Field";
import Chips from "../../components/Chips";
import Fab from "../../components/Fab";
import { Card } from "../../components/Card";
import { EmptyState, ErrorBanner, Loading } from "../../components/Feedback";
import { useCatalogStore } from "../../stores/catalog.store";
import { useFocusLoad } from "../../hooks/useFocusLoad";
import { colors, font, spacing } from "../../theme";
import { formatMoney } from "../../utils/format";
import type { Product } from "../../types";

export default function ProductsTab() {
  const router = useRouter();
  const { low } = useLocalSearchParams<{ low?: string }>();
  const { products, categories, loading, error, loadProducts, loadCategories } = useCatalogStore();
  const { refreshing, refresh } = useFocusLoad(async () => { await Promise.all([loadProducts(), loadCategories()]); });

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<number>(0);
  const [onlyLow, setOnlyLow] = useState(low === "1");

  // Coming from the dashboard "Low stock" tile re-applies the filter
  const lowParam = low === "1";
  const [lastLow, setLastLow] = useState(lowParam);
  if (lowParam !== lastLow) { setLastLow(lowParam); setOnlyLow(lowParam); }

  const lowCount = useMemo(() => products.filter((p) => p.stock <= p.lowStockAlert).length, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) =>
      (!q || p.name.toLowerCase().includes(q)) &&
      (!category || p.categoryId === category) &&
      (!onlyLow || p.stock <= p.lowStockAlert)
    );
  }, [products, search, category, onlyLow]);

  return (
    <View style={styles.root}>
      <View style={styles.filters}>
        <Field placeholder="Search products" value={search} onChangeText={setSearch} autoCorrect={false} />
        <Chips
          options={[{ value: "all", label: "All" }, { value: "low", label: `Low stock (${lowCount})` }]}
          value={onlyLow ? "low" : "all"}
          onChange={(v) => setOnlyLow(v === "low")}
        />
        {categories.length > 0 && (
          <Chips options={[{ value: 0, label: "All categories" }, ...categories.map((c) => ({ value: c.id, label: c.name }))]} value={category} onChange={setCategory} />
        )}
      </View>
      {!!error && <View style={{ paddingHorizontal: spacing.lg }}><ErrorBanner message={error} onRetry={loadProducts} /></View>}
      {loading && products.length === 0 ? (
        <Loading />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(p) => String(p.id)}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.accent} colors={[colors.accent]} />}
          ListEmptyComponent={<EmptyState icon="cube-outline" title="No products" message={onlyLow ? "Nothing is running low 🎉" : "Add your first product with the + button"} />}
          renderItem={({ item }) => <ProductRow product={item} onPress={() => router.push(`/products/${item.id}`)} />}
        />
      )}
      <Fab label="Add product" onPress={() => router.push("/products/new")} />
    </View>
  );
}

function ProductRow({ product: p, onPress }: { product: Product; onPress: () => void }) {
  const isLow = p.stock <= p.lowStockAlert;
  const tone = p.stock <= 0 ? colors.danger : isLow ? colors.warning : colors.success;
  return (
    <Card onPress={onPress} style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.name} numberOfLines={1}>{p.name}</Text>
        <Text style={styles.muted}>{p.category.name} · {formatMoney(p.price)}/{p.unit}</Text>
      </View>
      <View style={{ alignItems: "flex-end" }}>
        <Text style={[styles.stock, { color: tone }]}>{p.stock}</Text>
        <Text style={styles.muted}>{p.stock <= 0 ? "out of stock" : isLow ? `low · ${p.unit}` : p.unit}</Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  filters: { padding: spacing.lg, paddingBottom: spacing.sm, gap: spacing.xs },
  list: { padding: spacing.lg, paddingTop: spacing.sm, paddingBottom: 100, gap: spacing.md },
  name: { color: colors.text, fontSize: font.md, fontWeight: "700" },
  muted: { color: colors.textMuted, fontSize: font.xs },
  stock: { fontSize: font.xl, fontWeight: "800" },
});
