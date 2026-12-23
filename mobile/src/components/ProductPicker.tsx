import { tr } from "../i18n";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import Sheet from "./Sheet";
import Field from "./Field";
import { productApi } from "../api/catalog";
import { useDebounced } from "../hooks/useDebounced";
import { colors, font, radius, spacing, TOUCH } from "../theme";
import { errorMessage, formatMoney } from "../utils/format";
import type { ProductOption } from "../types";

interface Props {
  visible: boolean;
  onClose: () => void;
  onPick: (product: ProductOption) => void;
}

export default function ProductPicker({ visible, onClose, onPick }: Props) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ProductOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const debounced = useDebounced(query.trim());

  useEffect(() => {
    if (!visible) return;
    if (!debounced) {
      setResults([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError("");
    productApi
      .search(debounced)
      .then((r) => !cancelled && setResults(r))
      .catch((e) => !cancelled && setError(errorMessage(e, "Search failed")))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [debounced, visible]);

  const close = () => { setQuery(""); setResults([]); onClose(); };

  return (
    <Sheet visible={visible} title={tr("Choose product")} onClose={close}>
      <Field placeholder="Search by name…" value={query} onChangeText={setQuery} autoFocus autoCorrect={false} returnKeyType="search" />
      {loading && <ActivityIndicator color={colors.accent} />}
      {!!error && <Text style={styles.error}>{error}</Text>}
      {!loading && !!debounced && results.length === 0 && !error && <Text style={styles.muted}>No matching products</Text>}
      {!debounced && <Text style={styles.muted}>Type a product name to search</Text>}
      {results.map((p) => (
        <Pressable
          key={p.id}
          onPress={() => { onPick(p); close(); }}
          style={({ pressed }) => [styles.row, pressed && { opacity: 0.8 }]}
          accessibilityRole="button"
          accessibilityLabel={`${p.name}, ${formatMoney(p.price)} per ${p.unit}, ${p.stock} in stock`}
        >
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{p.name}</Text>
            <Text style={styles.muted}>{p.category.name}</Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={styles.price}>{formatMoney(p.price)}/{p.unit}</Text>
            <Text style={[styles.muted, p.stock <= 0 && { color: colors.danger }]}>{p.stock} in stock</Text>
          </View>
        </Pressable>
      ))}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: TOUCH + 8, backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md },
  name: { color: colors.text, fontSize: font.md, fontWeight: "600" },
  price: { color: colors.text, fontSize: font.sm, fontWeight: "600" },
  muted: { color: colors.textMuted, fontSize: font.xs },
  error: { color: colors.danger, fontSize: font.sm },
});
