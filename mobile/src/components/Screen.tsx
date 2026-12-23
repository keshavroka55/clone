import { ReactNode } from "react";
import { RefreshControl, ScrollView, StyleSheet, View, ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, spacing } from "../theme";

interface Props {
  children: ReactNode;
  /** Wrap in a ScrollView (default). Use false when the child is a FlatList. */
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  padded?: boolean;
  style?: ViewStyle;
}

export default function Screen({ children, scroll = true, refreshing, onRefresh, padded = true, style }: Props) {
  const insets = useSafeAreaInsets();
  const bottom = Math.max(insets.bottom, spacing.lg);

  if (!scroll) {
    return <View style={[styles.root, padded && { paddingHorizontal: spacing.lg }, style]}>{children}</View>;
  }

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[padded && { paddingHorizontal: spacing.lg }, { paddingTop: spacing.lg, paddingBottom: bottom + spacing.xl, gap: spacing.lg }, style]}
      keyboardShouldPersistTaps="handled"
      refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.accent} colors={[colors.accent]} /> : undefined}
    >
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: colors.bg } });
