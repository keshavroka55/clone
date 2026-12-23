import { tr } from "../../i18n";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter, Href } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Screen from "../../components/Screen";
import { colors, font, radius, spacing, TOUCH } from "../../theme";

interface Item { icon: keyof typeof Ionicons.glyphMap; label: string; hint: string; href: Href }

const ITEMS: Item[] = [
  { icon: "pricetags", label: "Categories", hint: "Group your products", href: "/categories" },
  { icon: "settings", label: "Settings", hint: "Store details, password, sign out", href: "/settings" },
];

export default function More() {
  const router = useRouter();
  return (
    <Screen>
      {ITEMS.map((i) => (
        <Pressable key={i.label} onPress={() => router.push(i.href)} style={({ pressed }) => [styles.row, pressed && { opacity: 0.85 }]} accessibilityRole="button" accessibilityLabel={`${i.label}. ${i.hint}`}>
          <View style={styles.icon}><Ionicons name={i.icon} size={22} color={colors.accent} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>{tr(i.label)}</Text>
            <Text style={styles.hint}>{i.hint}</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
        </Pressable>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: TOUCH + 16, backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md },
  icon: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.accent + "22", alignItems: "center", justifyContent: "center" },
  label: { color: colors.text, fontSize: font.md, fontWeight: "700" },
  hint: { color: colors.textMuted, fontSize: font.sm },
});
