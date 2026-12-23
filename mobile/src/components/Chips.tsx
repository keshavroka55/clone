import { Pressable, ScrollView, StyleSheet, Text } from "react-native";
import { colors, font, radius, spacing } from "../theme";

export interface ChipOption<T extends string | number> { value: T; label: string }

export default function Chips<T extends string | number>({ options, value, onChange }: {
  options: ChipOption<T>[]; value: T; onChange: (v: T) => void;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row} keyboardShouldPersistTaps="handled">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            onPress={() => onChange(o.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={[styles.chip, active && styles.active]}
          >
            <Text style={[styles.text, active && { color: colors.accent }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: spacing.sm, paddingVertical: spacing.xs },
  chip: { minHeight: 40, paddingHorizontal: spacing.lg, justifyContent: "center", borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  active: { borderColor: colors.accent, backgroundColor: colors.accent + "22" },
  text: { color: colors.textMuted, fontSize: font.sm, fontWeight: "600" },
});
