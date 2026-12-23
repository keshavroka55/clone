import { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Sheet from "./Sheet";
import Field from "./Field";
import { useKhataStore } from "../stores/khata.store";
import { colors, font, radius, spacing, TOUCH } from "../theme";
import { formatMoney, toNum } from "../utils/format";
import type { Customer } from "../types";

export default function CustomerPicker({ visible, onClose, onPick }: { visible: boolean; onClose: () => void; onPick: (c: Customer) => void }) {
  const { customers, load } = useKhataStore();
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (visible && customers.length === 0) void load();
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? customers.filter((c) => c.name.toLowerCase().includes(q) || c.phone.includes(q)) : customers;
    return list.slice(0, 50);
  }, [customers, query]);

  const close = () => { setQuery(""); onClose(); };

  return (
    <Sheet visible={visible} title="Choose customer" onClose={close}>
      <Field placeholder="Search name or phone…" value={query} onChangeText={setQuery} autoCorrect={false} />
      {filtered.length === 0 && <Text style={styles.muted}>No customers found</Text>}
      {filtered.map((c) => (
        <Pressable key={c.id} onPress={() => { onPick(c); close(); }} style={({ pressed }) => [styles.row, pressed && { opacity: 0.8 }]} accessibilityRole="button">
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{c.name}</Text>
            <Text style={styles.muted}>{c.phone}</Text>
          </View>
          {toNum(c.khata?.balance) > 0 && <Text style={styles.due}>{formatMoney(c.khata?.balance)}</Text>}
        </Pressable>
      ))}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: TOUCH + 8, backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md },
  name: { color: colors.text, fontSize: font.md, fontWeight: "600" },
  muted: { color: colors.textMuted, fontSize: font.sm },
  due: { color: colors.warning, fontWeight: "700", fontSize: font.sm },
});
