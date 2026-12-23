import { ComponentRef, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as WebBrowser from "expo-web-browser";
import * as Crypto from "expo-crypto";
import { api, setToken } from "../api/client";
import { authApi } from "../api/auth";
import { tr, useLang } from "../i18n";
import Field from "../components/Field";
import Button from "../components/Button";
import { useAuthStore } from "../stores/auth.store";
import { getApiUrl, getDefaultApiUrl, hydrateClient, setApiUrl } from "../api/client";
import { colors, font, radius, spacing } from "../theme";
import { errorMessage } from "../utils/format";

export default function LoginScreen() {
  const login = useAuthStore((s) => s.login);
  const insets = useSafeAreaInsets();
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showServer, setShowServer] = useState(false);
  const [server, setServer] = useState(getApiUrl());

  const { lang, toggle } = useLang();

  const google = async () => {
    setError("");
    try {
      if (showServer) await setApiUrl(server);
      const verifier = Crypto.randomUUID() + Crypto.randomUUID();
      const challenge = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, verifier);
      const result = await WebBrowser.openAuthSessionAsync(`${getApiUrl()}/auth/google?challenge=${challenge}`, "grocerystore://login");
      if (result.type !== "success") return;
      const code = /[?&]code=([^&#]+)/.exec(result.url)?.[1];
      if (!code) return setError("Google sign-in failed");
      const { token } = await api.post<{ token: string }>("/auth/google/exchange", { code, verifier });
      await setToken(token);
      useAuthStore.setState({ status: "signedIn", user: await authApi.me() });
    } catch (e) {
      setError(errorMessage(e, "Google sign-in failed"));
    }
  };

  const forgot = async () => {
    if (!email.trim()) return setError("Enter your email first");
    try {
      await api.post("/auth/forgot-password", { email: email.trim() });
      setError("If the email exists, a reset link has been sent");
    } catch (e) {
      setError(errorMessage(e, "Could not send the link"));
    }
  };

  const submit = async () => {
    if (!email.trim() || !password) return setError("Enter your email and password");
    setError("");
    setLoading(true);
    try {
      if (showServer) await setApiUrl(server);
      await login(email, password);
    } catch (e) {
      setError(errorMessage(e, "Login failed"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={[styles.container, { paddingTop: insets.top + spacing.xxl, paddingBottom: insets.bottom + spacing.xl }]} keyboardShouldPersistTaps="handled">
        <View style={styles.logo}><Ionicons name="storefront" size={40} color="#fff" /></View>
        <Text style={styles.title}>Grocery Store</Text>
        <Text style={styles.subtitle}>Sign in to manage your shop</Text>

        <View style={{ gap: spacing.md, marginTop: spacing.xl }}>
          <Field label={tr("Email")} value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" returnKeyType="next" onSubmitEditing={() => passwordRef.current?.focus()} />
          <View>
            <Field ref={passwordRef} label={tr("Password")} value={password} onChangeText={setPassword} secureTextEntry={!showPassword} autoCapitalize="none" autoComplete="password" textContentType="password" returnKeyType="go" onSubmitEditing={submit} />
            <Pressable onPress={() => setShowPassword((v) => !v)} style={styles.eye} hitSlop={12} accessibilityRole="button" accessibilityLabel={showPassword ? "Hide password" : "Show password"}>
              <Ionicons name={showPassword ? "eye-off" : "eye"} size={22} color={colors.textMuted} />
            </Pressable>
          </View>

          {!!error && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}
          <Button label={tr("Sign in")} onPress={submit} loading={loading} />
          <Pressable onPress={forgot} style={{ alignSelf: "center", padding: spacing.sm }} accessibilityRole="button">
            <Text style={styles.link}>{tr("Forgot password?")}</Text>
          </Pressable>
          <Button label={tr("Continue with Google")} icon="logo-google" variant="secondary" onPress={google} />
          <Button label={lang === "en" ? "नेपाली" : "English"} variant="ghost" small onPress={toggle} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: spacing.xl, flexGrow: 1 },
  logo: { alignSelf: "center", width: 80, height: 80, borderRadius: 24, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center" },
  title: { color: colors.text, fontSize: font.xxl, fontWeight: "800", textAlign: "center", marginTop: spacing.lg },
  subtitle: { color: colors.textMuted, fontSize: font.md, textAlign: "center", marginTop: spacing.xs },
  eye: { position: "absolute", right: spacing.md, bottom: 13 },
  error: { color: colors.danger, backgroundColor: colors.danger + "1A", padding: spacing.md, borderRadius: radius.md, fontSize: font.sm },
  link: { color: colors.accent, fontSize: font.sm, fontWeight: "600" },
});
