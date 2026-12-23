import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, font, radius, spacing } from "../theme";
import Button from "./Button";

export function Loading({ label }: { label?: string }) {
  return (
    <View style={styles.center}>
      <ActivityIndicator color={colors.accent} size="large" />
      {label ? <Text style={styles.muted}>{label}</Text> : null}
    </View>
  );
}

export function EmptyState({ icon = "file-tray-outline", title, message, actionLabel, onAction }: {
  icon?: keyof typeof Ionicons.glyphMap; title: string; message?: string; actionLabel?: string; onAction?: () => void;
}) {
  return (
    <View style={styles.center}>
      <Ionicons name={icon} size={44} color={colors.textMuted} />
      <Text style={styles.title}>{title}</Text>
      {message ? <Text style={[styles.muted, { textAlign: "center" }]}>{message}</Text> : null}
      {actionLabel && onAction ? <Button label={actionLabel} onPress={onAction} small style={{ marginTop: spacing.sm }} /> : null}
    </View>
  );
}

export function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={styles.banner} accessibilityRole="alert">
      <Ionicons name="alert-circle" size={20} color={colors.danger} />
      <Text style={styles.bannerText}>{message}</Text>
      {onRetry ? <Text onPress={onRetry} style={styles.retry}>Retry</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: "center", justifyContent: "center", gap: spacing.sm, padding: spacing.xxl },
  title: { color: colors.text, fontSize: font.lg, fontWeight: "600", textAlign: "center" },
  muted: { color: colors.textMuted, fontSize: font.sm },
  banner: { flexDirection: "row", alignItems: "center", gap: spacing.sm, backgroundColor: colors.danger + "1A", borderColor: colors.danger + "55", borderWidth: 1, borderRadius: radius.md, padding: spacing.md },
  bannerText: { color: colors.text, fontSize: font.sm, flex: 1 },
  retry: { color: colors.accent, fontWeight: "700", fontSize: font.sm, padding: spacing.xs },
});
