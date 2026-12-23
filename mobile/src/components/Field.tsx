import { ComponentRef, forwardRef } from "react";
import { StyleSheet, Text, TextInput, TextInputProps, View } from "react-native";
import { colors, font, radius, spacing, TOUCH } from "../theme";

interface Props extends TextInputProps {
  label?: string;
  error?: string;
  hint?: string;
}

const Field = forwardRef<ComponentRef<typeof TextInput>, Props>(({ label, error, hint, style, ...rest }, ref) => (
  <View style={styles.wrap}>
    {label ? <Text style={styles.label}>{label}</Text> : null}
    <TextInput
      ref={ref}
      placeholderTextColor={colors.textMuted}
      selectionColor={colors.accent}
      style={[styles.input, !!error && { borderColor: colors.danger }, rest.multiline && { minHeight: 88, textAlignVertical: "top", paddingTop: spacing.md }, style]}
      accessibilityLabel={label}
      {...rest}
    />
    {error ? <Text style={styles.error}>{error}</Text> : hint ? <Text style={styles.hint}>{hint}</Text> : null}
  </View>
));
Field.displayName = "Field";
export default Field;

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  label: { color: colors.text, fontSize: font.sm, fontWeight: "600" },
  input: {
    minHeight: TOUCH,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    color: colors.text,
    fontSize: font.md,
  },
  error: { color: colors.danger, fontSize: font.xs },
  hint: { color: colors.textMuted, fontSize: font.xs },
});
