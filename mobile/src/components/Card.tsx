import { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View, ViewStyle } from "react-native";
import { colors, font, radius, spacing } from "../theme";

export function Card({ children, style, onPress }: { children: ReactNode; style?: ViewStyle; onPress?: () => void }) {
  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        android_ripple={{ color: "rgba(255,255,255,0.08)" }}
        style={({ pressed }) => [styles.card, style, pressed && { opacity: 0.85 }]}
      >
        {children}
      </Pressable>
    );
  }
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.sectionRow}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action ? (
        <Pressable onPress={onAction} hitSlop={12} accessibilityRole="button">
          <Text style={styles.sectionAction}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

type Tone = "success" | "warning" | "danger" | "info" | "muted";
const TONE: Record<Tone, string> = {
  success: colors.success, warning: colors.warning, danger: colors.danger, info: colors.accent, muted: colors.textMuted,
};

export function Badge({ label, tone = "muted" }: { label: string; tone?: Tone }) {
  return (
    <View style={[styles.badge, { backgroundColor: TONE[tone] + "26", borderColor: TONE[tone] + "55" }]}>
      <Text style={[styles.badgeText, { color: TONE[tone] }]}>{label}</Text>
    </View>
  );
}

export function KeyValue({ label, value, strong, tone }: { label: string; value: string; strong?: boolean; tone?: string }) {
  return (
    <View style={styles.kv}>
      <Text style={styles.kvLabel}>{label}</Text>
      <Text style={[styles.kvValue, strong && { fontWeight: "700", fontSize: font.lg }, tone ? { color: tone } : null]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md, borderWidth: 1, borderColor: colors.border },
  sectionRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sectionTitle: { color: colors.text, fontSize: font.lg, fontWeight: "700" },
  sectionAction: { color: colors.accent, fontSize: font.sm, fontWeight: "600" },
  badge: { alignSelf: "flex-start", paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: radius.sm, borderWidth: 1 },
  badgeText: { fontSize: font.xs, fontWeight: "700" },
  kv: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.md },
  kvLabel: { color: colors.textMuted, fontSize: font.sm },
  kvValue: { color: colors.text, fontSize: font.md, flexShrink: 1, textAlign: "right" },
});
