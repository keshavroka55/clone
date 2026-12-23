import { Pressable, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing } from "../theme";

export default function Fab({ onPress, icon = "add", label }: { onPress: () => void; icon?: keyof typeof Ionicons.glyphMap; label: string }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      android_ripple={{ color: "rgba(255,255,255,0.3)", radius: 32 }}
      style={({ pressed }) => [styles.fab, pressed && { opacity: 0.85 }]}
    >
      <Ionicons name={icon} size={28} color="#fff" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: "absolute", right: spacing.lg, bottom: spacing.lg, width: 60, height: 60, borderRadius: 30,
    backgroundColor: colors.accent, alignItems: "center", justifyContent: "center", elevation: 6,
  },
});
