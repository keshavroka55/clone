import { useLang } from "../i18n";
import { useEffect } from "react";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useAuthStore } from "../stores/auth.store";
import { colors } from "../theme";

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const lang = useLang((s) => s.lang);
  const { status, user, init } = useAuthStore();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => { void init(); }, [init]);

  useEffect(() => {
    if (status !== "loading") void SplashScreen.hideAsync();
  }, [status]);

  // Route guard: signed-out → login; signed-in without a store profile → setup (same as the web app)
  useEffect(() => {
    if (status === "loading") return;
    const first = segments[0] as string | undefined;
    if (status === "signedOut") {
      if (first !== "login") router.replace("/login");
      return;
    }
    if (first === "login") {
      router.replace("/");
    } else if (user && user.storeProfileCompleted === false && first !== "store-setup") {
      router.replace("/store-setup");
    }
  }, [status, user, segments, router]);

  if (status === "loading") return null;

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Stack key={lang}
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.text,
          headerTitleStyle: { fontWeight: "700" },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ headerShown: false }} />
      </Stack>
    </SafeAreaProvider>
  );
}
