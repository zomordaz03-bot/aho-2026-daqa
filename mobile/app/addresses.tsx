import { useMemo, useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";
import {
  Appbar,
  Button,
  Card,
  Chip,
  Dialog,
  HelperText,
  IconButton,
  Portal,
  RadioButton,
  Snackbar,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { addressesApi, addressesQuery, validateAddress, type AddressInput } from "@/lib/addresses";
import LocationPicker from "@/components/LocationPicker";
import { zonesQuery } from "@/lib/queries";
import { EmptyState, ErrorState, Skeleton } from "@/components/States";
import type { Address } from "@/lib/types";
import { ACCENT } from "@/lib/theme";

const EMPTY_FORM: AddressInput = { label: "", line1: "", line2: "", zoneId: "" };

export default function Addresses() {
  const theme = useTheme();
  const router = useRouter();
  const qc = useQueryClient();

  const list = useQuery(addressesQuery());
  const zones = useQuery(zonesQuery());

  const [editing, setEditing] = useState<Address | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<AddressInput>(EMPTY_FORM);
  const [touched, setTouched] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Address | null>(null);

  const errors = useMemo(
    () => validateAddress(form, list.data ?? [], editing?._id),
    [form, list.data, editing?._id],
  );
  const valid = Object.keys(errors).length === 0;

  const invalidate = async () => {
    await qc.invalidateQueries({ queryKey: ["addresses"] });
    await qc.invalidateQueries({ queryKey: ["me"] });
  };

  const save = useMutation({
    mutationFn: (input: AddressInput) =>
      editing ? addressesApi.update(editing._id, input) : addressesApi.create(input),
    onSuccess: async () => {
      await invalidate();
      setOpen(false);
      setEditing(null);
      setForm(EMPTY_FORM);
      setToast(editing ? "تم تعديل العنوان" : "تمت إضافة العنوان");
    },
    onError: (e: Error) => setToast(e.message || "تعذّر حفظ العنوان"),
  });

  const remove = useMutation({
    mutationFn: (id: string) => addressesApi.remove(id),
    onSuccess: async () => {
      await invalidate();
      setConfirmDelete(null);
      setToast("تم حذف العنوان");
    },
    onError: (e: Error) => setToast(e.message || "تعذّر حذف العنوان"),
  });

  const makeDefault = useMutation({
    mutationFn: (id: string) => addressesApi.setDefault(id),
    onSuccess: async () => {
      await invalidate();
      setToast("تم تعيين العنوان الافتراضي");
    },
    onError: (e: Error) => setToast(e.message || "تعذّر تعيين العنوان"),
  });

  const startCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setTouched(false);
    setOpen(true);
  };

  const startEdit = (a: Address) => {
    setEditing(a);
    setForm({
      label: a.label ?? "",
      line1: a.line1,
      line2: a.line2 ?? "",
      zoneId: typeof a.zoneId === "string" ? a.zoneId : (a.zoneId?._id ?? ""),
      isDefault: a.isDefault,
      lat: a.lat,
      lng: a.lng,
    });
    setTouched(false);
    setOpen(true);
  };

  const submit = () => {
    setTouched(true);
    if (!valid) return;
    save.mutate({
      ...form,
      label: form.label?.trim() || undefined,
      line1: form.line1.trim(),
      line2: form.line2?.trim() || undefined,
    });
  };

  const zoneName = (a: Address) => {
    const id = typeof a.zoneId === "string" ? a.zoneId : a.zoneId?._id;
    if (typeof a.zoneId === "object" && a.zoneId?.nameAr) return a.zoneId.nameAr;
    return zones.data?.find((z) => z._id === id)?.nameAr ?? "منطقة غير محددة";
  };

  return (
    <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
      <Appbar.Header mode="small" statusBarHeight={0}>
        <Appbar.BackAction onPress={() => router.back()} />
        <Appbar.Content title="عناوين التوصيل" />
        <Appbar.Action icon="plus" onPress={startCreate} />
      </Appbar.Header>

      {list.isError ? (
        <ErrorState error={list.error} onRetry={() => list.refetch()} />
      ) : (
        <FlatList
          removeClippedSubviews
          initialNumToRender={6}
          maxToRenderPerBatch={8}
          updateCellsBatchingPeriod={60}
          windowSize={7}
          data={list.data ?? []}
          keyExtractor={(a) => a._id}
          contentContainerStyle={styles.list}
          refreshing={list.isRefetching}
          onRefresh={() => list.refetch()}
          renderItem={({ item }) => (
            <Card mode="outlined" style={styles.card}>
              <Card.Content style={{ gap: 6 }}>
                <View style={styles.row}>
                  <Text variant="titleSmall" style={{ fontWeight: "800", flex: 1 }}>
                    {item.label || "عنوان"}
                  </Text>
                  {item.isDefault && (
                    <Chip compact style={{ backgroundColor: theme.colors.primaryContainer }}>
                      افتراضي
                    </Chip>
                  )}
                </View>
                <Text>{item.line1}</Text>
                {!!item.line2 && (
                  <Text style={{ color: theme.colors.onSurfaceVariant }}>{item.line2}</Text>
                )}
                <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                  {zoneName(item)}
                </Text>
                <View style={styles.actions}>
                  <Button
                    compact
                    disabled={item.isDefault || makeDefault.isPending}
                    loading={makeDefault.isPending && makeDefault.variables === item._id}
                    onPress={() => makeDefault.mutate(item._id)}
                  >
                    تعيين كافتراضي
                  </Button>
                  <IconButton icon="pencil-outline" onPress={() => startEdit(item)} />
                  <IconButton
                    icon="trash-can-outline"
                    iconColor={theme.colors.error}
                    onPress={() => setConfirmDelete(item)}
                  />
                </View>
              </Card.Content>
            </Card>
          )}
          ListEmptyComponent={
            list.isLoading ? (
              <View style={{ gap: 12 }}>
                <Skeleton height={120} radius={16} />
                <Skeleton height={120} radius={16} />
              </View>
            ) : (
              <EmptyState
                title="مفيش عناوين محفوظة"
                body="ضيف عنوان عشان نوصلك بسرعة."
                actionLabel="إضافة عنوان"
                onAction={startCreate}
              />
            )
          }
        />
      )}

      <Portal>
        <Dialog visible={open} onDismiss={() => setOpen(false)} style={{ maxHeight: "88%" }}>
          <Dialog.Title>{editing ? "تعديل العنوان" : "عنوان جديد"}</Dialog.Title>
          <Dialog.ScrollArea>
            <View style={{ paddingVertical: 8, gap: 4 }}>
              <TextInput
                mode="outlined"
                label="اسم مختصر (البيت، الشغل)"
                value={form.label}
                maxLength={30}
                onChangeText={(v) => setForm((f) => ({ ...f, label: v }))}
                error={touched && Boolean(errors.label)}
              />
              <HelperText type="error" visible={touched && Boolean(errors.label)}>
                {errors.label}
              </HelperText>

              <TextInput
                mode="outlined"
                label="العنوان بالتفصيل"
                value={form.line1}
                maxLength={160}
                multiline
                onChangeText={(v) => setForm((f) => ({ ...f, line1: v }))}
                error={touched && Boolean(errors.line1)}
              />
              <HelperText type="error" visible={touched && Boolean(errors.line1)}>
                {errors.line1}
              </HelperText>

              <TextInput
                mode="outlined"
                label="علامة مميزة (اختياري)"
                value={form.line2}
                maxLength={160}
                onChangeText={(v) => setForm((f) => ({ ...f, line2: v }))}
              />

              <Text style={{ fontWeight: "700", marginTop: 8 }}>المكان على الخريطة</Text>
              <LocationPicker
                value={
                  typeof form.lat === "number" && typeof form.lng === "number"
                    ? { lat: form.lat, lng: form.lng }
                    : null
                }
                onChange={(c) => setForm((f) => ({ ...f, lat: c.lat, lng: c.lng }))}
              />
              <HelperText type="error" visible={touched && Boolean(errors.lat)}>
                {errors.lat}
              </HelperText>

              <Text style={{ fontWeight: "700", marginTop: 8 }}>المنطقة</Text>
              {zones.isLoading ? (
                <Skeleton height={80} radius={12} />
              ) : (
                <RadioButton.Group
                  value={form.zoneId}
                  onValueChange={(v) => setForm((f) => ({ ...f, zoneId: v }))}
                >
                  {(zones.data ?? []).map((z) => (
                    <RadioButton.Item key={z._id} label={z.nameAr} value={z._id} />
                  ))}
                </RadioButton.Group>
              )}
              <HelperText type="error" visible={touched && Boolean(errors.zoneId)}>
                {errors.zoneId}
              </HelperText>
              <HelperText type="error" visible={Boolean(errors.duplicate)}>
                {errors.duplicate}
              </HelperText>
            </View>
          </Dialog.ScrollArea>
          <Dialog.Actions>
            <Button onPress={() => setOpen(false)} disabled={save.isPending}>
              إلغاء
            </Button>
            <Button
              mode="contained"
              buttonColor={ACCENT}
              textColor="#1F1300"
              loading={save.isPending}
              disabled={save.isPending || (touched && !valid)}
              onPress={submit}
            >
              حفظ
            </Button>
          </Dialog.Actions>
        </Dialog>

        <Dialog visible={Boolean(confirmDelete)} onDismiss={() => setConfirmDelete(null)}>
          <Dialog.Title>حذف العنوان</Dialog.Title>
          <Dialog.Content>
            <Text>متأكد إنك عايز تحذف «{confirmDelete?.label || confirmDelete?.line1}»؟</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setConfirmDelete(null)}>تراجع</Button>
            <Button
              textColor={theme.colors.error}
              loading={remove.isPending}
              disabled={remove.isPending}
              onPress={() => confirmDelete && remove.mutate(confirmDelete._id)}
            >
              حذف
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      <Snackbar visible={Boolean(toast)} onDismiss={() => setToast(null)} duration={2500}>
        {toast ?? ""}
      </Snackbar>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, paddingBottom: 32, gap: 12 },
  card: { borderRadius: 16 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  actions: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 4 },
});
