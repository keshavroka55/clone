import { tr } from "../i18n";
import { Stack, useRouter } from "expo-router";
import { Pressable, Text } from "react-native";
import StoreProfileForm from "../components/StoreProfileForm";
import { useAuthStore } from "../stores/auth.store";
import { colors, font } from "../theme";

export default function StoreSetup() {
  const router = useRouter();
  const logout = useAuthStore((s) => s.logout);
  return (
    <>
      <Stack.Screen
        options={{
          title: "Set up your store",
          headerBackVisible: false,
          gestureEnabled: false,
          headerRight: () => (
            <Pressable onPress={logout} hitSlop={12} accessibilityRole="button"><Text style={{ color: colors.accent, fontSize: font.md, fontWeight: "600" }}>{tr("Sign out")}</Text></Pressable>
          ),
        }}
      />
      <StoreProfileForm intro="Tell us about your shop. These details appear on every bill you create." onSaved={() => router.replace("/")} />
    </>
  );
}
