import { useState } from "react";
import { Stack, useRouter } from "expo-router";
import ProductForm from "../../components/ProductForm";
import { productApi } from "../../api/catalog";
import { useCatalogStore } from "../../stores/catalog.store";
import { notify } from "../../utils/confirm";
import { errorMessage } from "../../utils/format";
import type { ProductInput } from "../../types";

export default function NewProduct() {
  const router = useRouter();
  const upsert = useCatalogStore((s) => s.upsertProduct);
  const [submitting, setSubmitting] = useState(false);

  const create = async (input: ProductInput) => {
    if (submitting) return;
    setSubmitting(true);
    try {
      upsert(await productApi.create(input));
      router.back();
    } catch (e) {
      notify("Could not add product", errorMessage(e));
      setSubmitting(false);
    }
  };

  return (
    <>
      <Stack.Screen options={{ title: "Add product" }} />
      <ProductForm submitting={submitting} onSubmit={create} />
    </>
  );
}
