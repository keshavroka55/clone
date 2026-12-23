import { useCallback, useEffect, useState } from "react";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import BillForm from "../../../components/BillForm";
import { ErrorBanner, Loading } from "../../../components/Feedback";
import { billApi } from "../../../api/bills";
import { notify } from "../../../utils/confirm";
import { errorMessage } from "../../../utils/format";
import type { Bill, BillInput } from "../../../types";

export default function EditBill() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [bill, setBill] = useState<Bill | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    try { setBill(await billApi.get(Number(id))); } catch (e) { setError(errorMessage(e, "Could not load bill")); }
  }, [id]);
  useEffect(() => { void load(); }, [load]);

  const save = async (input: BillInput) => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await billApi.update(Number(id), input);
      router.back();
    } catch (e) {
      notify("Could not save bill", errorMessage(e));
      setSubmitting(false);
    }
  };

  if (error) return <ErrorBanner message={error} onRetry={load} />;
  if (!bill) return <Loading />;
  return (
    <>
      <Stack.Screen options={{ title: `Edit ${bill.billNumber}` }} />
      <BillForm initial={bill} submitting={submitting} onSubmit={save} />
    </>
  );
}
