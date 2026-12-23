import type { ExpoConfig } from "expo/config";

/**
 * API address is read at build time from EXPO_PUBLIC_API_URL (see .env.example).
 * Android blocks plain http:// in release builds; set EXPO_PUBLIC_ALLOW_CLEARTEXT=1
 * only for local development against http://<LAN-IP>:5000/api.
 */
const allowCleartext = process.env.EXPO_PUBLIC_ALLOW_CLEARTEXT === "1";

const config: ExpoConfig = {
  name: "Grocery Store",
  slug: "grocery-store-mobile",
  scheme: "grocerystore",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/icon.png",
  userInterfaceStyle: "dark",
  backgroundColor: "#0B1120",
  android: {
    package: "com.grocerystore.manager",
    adaptiveIcon: {
      backgroundColor: "#0B1120",
      foregroundImage: "./assets/android-icon-foreground.png",
      backgroundImage: "./assets/android-icon-background.png",
      monochromeImage: "./assets/android-icon-monochrome.png",
    },
    softwareKeyboardLayoutMode: "resize",
    predictiveBackGestureEnabled: false,
  },
  plugins: [
    "expo-router",
    "expo-secure-store",
    [
      "expo-splash-screen",
      { image: "./assets/splash-icon.png", backgroundColor: "#0B1120", imageWidth: 160 },
    ],
    ["expo-build-properties", { android: { usesCleartextTraffic: allowCleartext } }],
  ],
  experiments: { typedRoutes: true },
  extra: {
    eas: { projectId: "837fab59-ab59-41ed-b994-3d31d5091a86" },
  },
};

export default config;
