import { tr } from "../i18n";
import { useState } from "react";
import { FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";
import { Stack } from "expo-router";
import Field from "../components/Field";
import Button from "../components/Button";
import Fab from "../components/Fab";
import Sheet from "../components/Sheet";
import { Card } from "../components/Card";
import { EmptyState, ErrorBanner } from "../components/Feedback";
import { categoryApi } from "../api/catalog";
import { useCatalogStore } from "../stores/catalog.store";
import { useFocusLoad } from "../hooks/useFocusLoad";
import { confirm, notify } from "../utils/confirm";
import { colors, font, spacing } from "../theme";
import { errorMessage } from "../utils/format";
import type { Category } from "../types";

export default function Categories() {
  const { categories, error, loadCategories } = useCatalogStore();
  const { refreshing, refresh } = useFocusLoad(loadCategories);
  const [editing, setEditing] = useState<Category | "new" | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const open = (c: Category | "new") => {
    setEditing(c);
    setName(c === "new" ? "" : c.name);
    setDescription(c === "new" ? "" : c.description ?? "");
  };

  const save = async () => {
    if (!name.trim()) return notify("Category name is required");
    if (saving) return;
    setSaving(true);
    try {
      const data = { name: name.trim(), description: description.trim() || undefined };
      if (editing === "new") await categoryApi.create(data);
      else if (editing) await categoryApi.update(editing.id, data);
      setEditing(null);
      await loadCategories();
    } catch (e) { notify("Could not save category", errorMessage(e)); }
    finally { setSaving(false); }
  };

  const remove = async (c: Category) => {
    if (!(await confirm("Delete category?", `"${c.name}" will be removed.`))) return;
    try { await categoryApi.remove(c.id); await loadCategories(); }
    catch (e) { notify("Could not delete", errorMessage(e)); }
  };

  return (
    <View style={styles.root}>
      <Stack.Screen options={{ title: tr("Categories") }} />
      {!!error && <View style={{ padding: spacing.lg }}><ErrorBanner message={error} onRetry={loadCategories} /></View>}
      <FlatList
        data={categories}
        keyExtractor={(c) => String(c.id)}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.accent} colors={[colors.accent]} />}
        ListEmptyComponent={<EmptyState icon="pricetags-outline" title="No categories" message="Group your products, e.g. Vegetables, Dairy, Grains" />}
        renderItem={({ item }) => (
          <Card onPress={() => open(item)}>
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.muted}>{item._count?.products ?? 0} product{item._count?.products === 1 ? "" : "s"}{item.description ? ` · ${item.description}` : ""}</Text>
          </Card>
        )}
      />
      <Fab label="Add category" onPress={() => open("new")} />
      <Sheet visible={editing !== null} title={editing === "new" ? "New category" : "Edit category"} onClose={() => setEditing(null)}>
        <Field label={tr("Name")} value={name} onChangeText={setName} autoFocus />
        <Field label={tr("Description")} value={description} onChangeText={setDescription} placeholder={tr("Optional")} />
        <Button label={tr("Save")} loading={saving} onPress={save} />
        {editing && editing !== "new" && <Button label="Delete category" variant="danger" onPress={() => { const c = editing; setEditing(null); void remove(c); }} />}
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  list: { padding: spacing.lg, paddingBottom: 100, gap: spacing.md },
  name: { color: colors.text, fontSize: font.md, fontWeight: "700" },
  muted: { color: colors.textMuted, fontSize: font.sm },
});
