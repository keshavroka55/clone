import { useEffect, useState } from "react";
import { Text } from "react-native";
import Screen from "./Screen";
import Field from "./Field";
import Button from "./Button";
import { Card } from "./Card";
import { Loading } from "./Feedback";
import { storeProfileApi } from "../api/auth";
import { useAuthStore } from "../stores/auth.store";
import { notify } from "../utils/confirm";
import { colors, font } from "../theme";
import { errorMessage } from "../utils/format";

/** Used by the first-run setup gate and by Settings → Store details */
export default function StoreProfileForm({ onSaved, intro }: { onSaved: () => void; intro?: string }) {
  const refreshUser = useAuthStore((s) => s.refreshUser);
  const [ready, setReady] = useState(false);
  const [storeName, setStoreName] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [pan, setPan] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    storeProfileApi.get()
      .then((p) => { if (p) { setStoreName(p.storeName); setAddress(p.address); setPhone(p.phone); setPan(p.pan); } })
      .catch((e) => notify("Could not load store details", errorMessage(e)))
      .finally(() => setReady(true));
  }, []);

  const save = async () => {
    if (saving) return;
    if (![storeName, address, phone, pan].every((v) => v.trim())) return notify("All fields are required", "They are printed on your bills.");
    setSaving(true);
    try {
      await storeProfileApi.save({ storeName: storeName.trim(), address: address.trim(), phone: phone.trim(), pan: pan.trim() });
      await refreshUser();
      onSaved();
    } catch (e) { notify("Could not save", errorMessage(e)); }
    finally { setSaving(false); }
  };

  if (!ready) return <Loading />;

  return (
    <Screen>
      {!!intro && <Text style={{ color: colors.textMuted, fontSize: font.md }}>{intro}</Text>}
      <Card>
        <Field label="Store name *" value={storeName} onChangeText={setStoreName} />
        <Field label="Address *" value={address} onChangeText={setAddress} />
        <Field label="Phone *" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        <Field label="PAN *" value={pan} onChangeText={setPan} keyboardType="number-pad" />
      </Card>
      <Button label="Save store details" icon="checkmark" loading={saving} onPress={save} />
    </Screen>
  );
}
