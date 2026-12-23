import { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, font, radius, spacing, TOUCH } from "../theme";

type Variant = "primary" | "secondary" | "danger" | "ghost";

interface Props {
  label: string;
  onPress: () => void;
  variant?: Variant;
  icon?: keyof typeof Ionicons.glyphMap;
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  small?: boolean;
  children?: ReactNode;
}

const BG: Record<Variant, string> = {
  primary: colors.accent,
  secondary: colors.surfaceAlt,
  danger: colors.danger,
  ghost: "transparent",
};

export default function Button({ label, onPress, variant = "primary", icon, loading, disabled, style, small }: Props) {
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      onPress={onPress}
      disabled={inactive}
      android_ripple={{ color: "rgba(255,255,255,0.2)" }}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: BG[variant], minHeight: small ? 44 : TOUCH + 4, opacity: inactive ? 0.5 : pressed ? 0.85 : 1 },
        variant === "ghost" && { borderWidth: 1, borderColor: colors.border },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.text} />
      ) : (
        <>
          {icon && <Ionicons name={icon} size={small ? 16 : 20} color={colors.text} />}
          <Text style={[styles.label, small && { fontSize: font.sm }]}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    overflow: "hidden",
  },
  label: { color: colors.text, fontSize: font.md, fontWeight: "700" },
});
