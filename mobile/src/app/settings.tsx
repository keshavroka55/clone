import { tr } from "../i18n";
import { useState } from "react";
import { Text } from "react-native";
import { Stack, useRouter } from "expo-router";
import Constants from "expo-constants";
import Screen from "../components/Screen";
import Field from "../components/Field";
import Button from "../components/Button";
import Sheet from "../components/Sheet";
import { Card, KeyValue, SectionTitle } from "../components/Card";
import { authApi } from "../api/auth";
import { getApiUrl } from "../api/client";
import { useAuthStore } from "../stores/auth.store";
import { confirm, notify } from "../utils/confirm";
import { colors, font } from "../theme";
import { errorMessage } from "../utils/format";

export default function Settings() {
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const [pwSheet, setPwSheet] = useState(false);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [saving, setSaving] = useState(false);

  const changePassword = async () => {
    if (saving) return;
    if (!current || !next) return notify("Fill in both passwords");
    if (next.length < 6) return notify("New password must be at least 6 characters");
    if (next !== confirmPw) return notify("New passwords do not match");
    setSaving(true);
    try {
      await authApi.changePassword(current, next);
      setPwSheet(false); setCurrent(""); setNext(""); setConfirmPw("");
      notify("Password changed");
    } catch (e) { notify("Could not change password", errorMessage(e)); }
    finally { setSaving(false); }
  };

  const signOut = async () => { if (await confirm("Sign out?", "You will need to sign in again.", "Sign out", false)) await logout(); };

  return (
    <Screen>
      <Stack.Screen options={{ title: tr("Settings") }} />
      <Card>
        <SectionTitle title={tr("Account")} />
        <KeyValue label={tr("Name")} value={user?.name ?? ""} />
        <KeyValue label={tr("Email")} value={user?.email ?? ""} />
      </Card>

      <Button label={tr("Store details")} icon="storefront" variant="secondary" onPress={() => router.push("/store-details")} />
      <Button label={tr("Change password")} icon="key" variant="secondary" onPress={() => setPwSheet(true)} />
      <Button label={tr("Sign out")} icon="log-out" variant="danger" onPress={signOut} />

      <Card>
        <SectionTitle title={tr("About")} />
        <KeyValue label={tr("Version")} value={Constants.expoConfig?.version ?? "1.0.0"} />
        <Text style={{ color: colors.textMuted, fontSize: font.xs }} selectable>Server: {getApiUrl()}</Text>
      </Card>

      <Sheet visible={pwSheet} title={tr("Change password")} onClose={() => setPwSheet(false)}>
        <Field label={tr("Current password")} value={current} onChangeText={setCurrent} secureTextEntry autoCapitalize="none" />
        <Field label={tr("New password")} value={next} onChangeText={setNext} secureTextEntry autoCapitalize="none" hint="At least 6 characters" />
        <Field label={tr("Confirm new password")} value={confirmPw} onChangeText={setConfirmPw} secureTextEntry autoCapitalize="none" />
        <Button label={tr("Change password")} loading={saving} onPress={changePassword} />
      </Sheet>
    </Screen>
  );
}
