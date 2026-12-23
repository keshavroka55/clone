import { tr } from "../../i18n";
import { useState } from "react";
import { Stack, useRouter } from "expo-router";
import Screen from "../../components/Screen";
import Field from "../../components/Field";
import Button from "../../components/Button";
import { Card } from "../../components/Card";
import { customerApi } from "../../api/khata";
import { notify } from "../../utils/confirm";
import { errorMessage, sanitizeInt } from "../../utils/format";

export default function NewCustomer() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (saving) return;
    if (!name.trim()) return notify("Name is required");
    if (phone.length < 7) return notify("Enter a valid phone number");
    setSaving(true);
    try {
      const { customer } = await customerApi.create({ name: name.trim(), phone, address: address.trim() || undefined });
      router.replace(`/customers/${customer.id}`);
    } catch (e) {
      notify("Could not add customer", errorMessage(e));
      setSaving(false);
    }
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: "Add customer" }} />
      <Card>
        <Field label="Name *" value={name} onChangeText={setName} />
        <Field label="Phone *" value={phone} onChangeText={(t) => setPhone(sanitizeInt(t))} keyboardType="phone-pad" maxLength={15} />
        <Field label={tr("Address")} value={address} onChangeText={setAddress} placeholder={tr("Optional")} />
      </Card>
      <Button label="Save customer" icon="checkmark" loading={saving} onPress={save} />
    </Screen>
  );
}
