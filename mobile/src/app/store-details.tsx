import { tr } from "../i18n";
import { Stack, useRouter } from "expo-router";
import StoreProfileForm from "../components/StoreProfileForm";

export default function StoreDetails() {
  const router = useRouter();
  return (
    <>
      <Stack.Screen options={{ title: tr("Store details") }} />
      <StoreProfileForm onSaved={() => router.back()} />
    </>
  );
}
