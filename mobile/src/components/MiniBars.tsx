import { StyleSheet, Text, View } from "react-native";
import { colors, font, spacing } from "../theme";

export interface BarPoint { label: string; values: { value: number; color: string }[] }

/** Tiny dependency-free stacked bar chart (no native chart library needed) */
export default function MiniBars({ data, height = 120 }: { data: BarPoint[]; height?: number }) {
  const max = Math.max(1, ...data.map((d) => d.values.reduce((s, v) => s + v.value, 0)));
  return (
    <View>
      <View style={[styles.row, { height }]}>
        {data.map((d, i) => (
          <View key={i} style={styles.col} accessible accessibilityLabel={`${d.label}: ${d.values.reduce((s, v) => s + v.value, 0)}`}>
            <View style={{ width: "70%", justifyContent: "flex-end", height }}>
              {d.values.map((v, j) => (
                <View key={j} style={{ height: (v.value / max) * (height - 4), backgroundColor: v.color, borderTopLeftRadius: j === d.values.length - 1 ? 3 : 0, borderTopRightRadius: j === d.values.length - 1 ? 3 : 0 }} />
              ))}
            </View>
          </View>
        ))}
      </View>
      <View style={styles.labels}>
        {data.map((d, i) => (
          <Text key={i} style={styles.label} numberOfLines={1}>{i % Math.ceil(data.length / 7) === 0 ? d.label : ""}</Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-end", gap: 2 },
  col: { flex: 1, alignItems: "center", justifyContent: "flex-end" },
  labels: { flexDirection: "row", marginTop: spacing.xs },
  label: { flex: 1, color: colors.textMuted, fontSize: 10, textAlign: "center" },
});
