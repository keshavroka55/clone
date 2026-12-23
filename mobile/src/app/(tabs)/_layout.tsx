import { ColorValue } from "react-native";
import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../../theme";

type IconName = keyof typeof Ionicons.glyphMap;
const tab = (title: string, icon: IconName, focused: IconName) => ({
  title,
  tabBarIcon: ({ color, focused: f, size }: { color: ColorValue; focused: boolean; size: number }) => (
    <Ionicons name={f ? focused : icon} size={size} color={color as string} />
  ),
});

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.text,
        headerTitleStyle: { fontWeight: "700" },
        headerShadowVisible: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarLabelStyle: { fontSize: 12, fontWeight: "600" },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="index" options={tab("Home", "home-outline", "home")} />
      <Tabs.Screen name="bills" options={tab("Bills", "receipt-outline", "receipt")} />
      <Tabs.Screen name="products" options={tab("Products", "cube-outline", "cube")} />
      <Tabs.Screen name="khata" options={tab("Khata", "book-outline", "book")} />
      <Tabs.Screen name="more" options={tab("More", "menu-outline", "menu")} />
    </Tabs>
  );
}
