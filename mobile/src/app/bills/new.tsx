import { tr } from "../../i18n";
import { useState } from "react";
import { Stack, useRouter } from "expo-router";
import BillForm from "../../components/BillForm";
import { billApi } from "../../api/bills";
import { notify } from "../../utils/confirm";
import { errorMessage } from "../../utils/format";
import type { BillInput } from "../../types";

export default function NewBill() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  const create = async (input: BillInput) => {
    if (submitting) return; // guards against double taps creating two bills
    setSubmitting(true);
    try {
      const bill = await billApi.create(input);
      router.replace(`/bills/${bill.id}`);
    } catch (e) {
      notify("Could not create bill", errorMessage(e));
      setSubmitting(false);
    }
  };

  return (
    <>
      <Stack.Screen options={{ title: tr("New bill") }} />
      <BillForm submitting={submitting} onSubmit={create} />
    </>
  );
}
