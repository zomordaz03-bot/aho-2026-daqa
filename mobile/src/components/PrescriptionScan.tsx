import { useState } from "react";
import { ActivityIndicator, Alert, Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTheme } from "react-native-paper";
import * as ImagePicker from "expo-image-picker";
import { MaterialCommunityIcons } from "@/components/Icon";
import { auth } from "@/lib/api";
import { cart } from "@/lib/cart";
import { formatEGP } from "@/lib/format";
import { MAPS_PROXY_URL } from "@/lib/maps";
import { BRAND } from "@/lib/theme";
import type { Product, Store } from "@/lib/types";

type RxItem = { name: string; dose: string | null; quantity: number; productId: string | null };

/** "صوّر الروشتة" — reads a prescription with the website's AI endpoint and fills the pharmacy basket. */
export function PrescriptionScan({ store, products, onDone }: { store: Store; products: Product[]; onDone: () => void }) {
  const c = useTheme().colors;
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [items, setItems] = useState<RxItem[] | null>(null);
  const [picked, setPicked] = useState<Record<number, boolean>>({});
  const byId = new Map(products.map((p) => [p._id, p]));

  const send = async (asset: ImagePicker.ImagePickerAsset) => {
    if (!asset.base64) return;
    const image = `data:image/jpeg;base64,${asset.base64}`;
    setPreview(asset.uri);
    setItems(null);
    setOpen(true);
    setBusy(true);
    try {
      const token = auth.get()?.accessToken;
      const res = await fetch(`${MAPS_PROXY_URL}/api/prescription`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ storeId: store._id, image }),
      });
      const body = (await res.json().catch(() => null)) as { ok?: boolean; error?: string; data?: { items: RxItem[] } } | null;
      if (!res.ok || !body?.ok) throw new Error(body?.error || "تعذر قراءة الروشتة");
      const list = body.data!.items;
      setItems(list);
      setPicked(Object.fromEntries(list.map((i, n) => [n, !!i.productId && !!byId.get(i.productId)?.isAvailable])));
    } catch (e) {
      setOpen(false);
      Alert.alert("الروشتة", e instanceof Error ? e.message : "تعذر قراءة الروشتة");
    } finally {
      setBusy(false);
    }
  };

  const choose = async (camera: boolean) => {
    if (!auth.get()?.accessToken) {
      Alert.alert("الروشتة", "سجّل دخولك الأول عشان ترفع الروشتة");
      return;
    }
    const perm = camera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("الروشتة", "محتاجين إذن الوصول للكاميرا أو الصور");
      return;
    }
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 0.5, base64: true };
    const r = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (!r.canceled && r.assets[0]) send(r.assets[0]);
  };

  const start = () =>
    Alert.alert("صوّر الروشتة", "اختار الطريقة", [
      { text: "الكاميرا", onPress: () => choose(true) },
      { text: "من الصور", onPress: () => choose(false) },
      { text: "إلغاء", style: "cancel" },
    ]);

  const addSelected = () => {
    let n = 0;
    items?.forEach((i, idx) => {
      const p = i.productId ? byId.get(i.productId) : undefined;
      if (picked[idx] && p?.isAvailable) {
        cart.add(store, p, i.quantity);
        n++;
      }
    });
    setOpen(false);
    Alert.alert("الروشتة", n ? `اتضاف ${n} صنف للسلة، والصيدلي هيراجع الروشتة` : "الروشتة اتبعتت للصيدلي يراجعها");
    if (n) onDone();
  };

  return (
    <>
      <Pressable onPress={start} accessibilityRole="button" style={[styles.cta, { borderColor: BRAND, backgroundColor: c.surface }]}>
        <View style={styles.ctaIcon}>
          <MaterialCommunityIcons name="camera" size={22} color="#fff" />
        </View>
        <View style={{ flex: 1, alignItems: "flex-start" }}>
          <Text style={{ fontWeight: "900", fontSize: 14, color: c.onSurface }}>صوّر الروشتة</Text>
          <Text style={{ fontSize: 12, color: c.onSurfaceVariant, textAlign: "left" }}>هنقرا الأدوية ونضيف المتوفر منها للسلة على طول</Text>
        </View>
      </Pressable>

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => !busy && setOpen(false)}>
        <View style={styles.backdrop}>
          <View style={[styles.sheet, { backgroundColor: c.surface }]}>
            <View style={styles.head}>
              <Text style={{ fontSize: 18, fontWeight: "900", color: c.onSurface }}>أدوية الروشتة</Text>
              {!busy && (
                <Pressable onPress={() => setOpen(false)} hitSlop={12} accessibilityLabel="إغلاق">
                  <MaterialCommunityIcons name="close" size={22} color={c.onSurface} />
                </Pressable>
              )}
            </View>
            <ScrollView contentContainerStyle={{ paddingBottom: 12 }}>
              {!!preview && <Image source={{ uri: preview }} style={styles.preview} resizeMode="contain" />}
              {busy && (
                <View style={{ alignItems: "center", paddingVertical: 28, gap: 8 }}>
                  <ActivityIndicator color={BRAND} size="large" />
                  <Text style={{ color: c.onSurfaceVariant }}>بنقرا الروشتة...</Text>
                </View>
              )}
              {items?.length === 0 && (
                <Text style={{ textAlign: "center", color: c.onSurfaceVariant, paddingVertical: 20 }}>
                  ماقدرناش نحدد أدوية، الصيدلي هيراجع الصورة ويكلمك.
                </Text>
              )}
              {items?.map((i, idx) => {
                const p = i.productId ? byId.get(i.productId) : undefined;
                const ok = !!p?.isAvailable;
                return (
                  <Pressable
                    key={idx}
                    disabled={!ok}
                    onPress={() => setPicked((s) => ({ ...s, [idx]: !s[idx] }))}
                    style={[styles.row, { borderColor: c.outlineVariant }]}
                  >
                    <MaterialCommunityIcons
                      name={picked[idx] ? "checkbox-marked" : "checkbox-blank-outline"}
                      size={24}
                      color={ok ? BRAND : c.outlineVariant}
                    />
                    <View style={{ flex: 1, alignItems: "flex-start" }}>
                      <Text numberOfLines={1} style={{ fontWeight: "800", color: c.onSurface }}>
                        {i.name}{i.dose ? ` — ${i.dose}` : ""}
                      </Text>
                      <Text style={{ fontSize: 12, color: ok ? "#059669" : c.onSurfaceVariant, textAlign: "left" }}>
                        {ok ? `متوفر: ${p!.name} · ${formatEGP(p!.price)} × ${i.quantity}` : "غير متوفر حاليًا — الصيدلي هيوفّره أو يقترح بديل"}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
            {!!items && (
              <>
                <Pressable onPress={addSelected} style={styles.add} accessibilityRole="button">
                  <Text style={{ color: "#fff", fontWeight: "900" }}>أضف المختار للسلة</Text>
                </Pressable>
                <Text style={{ textAlign: "center", fontSize: 11, color: c.onSurfaceVariant, marginTop: 6 }}>
                  صورة الروشتة اتبعتت للصيدلي عشان يراجعها قبل التوصيل.
                </Text>
              </>
            )}
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  cta: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 18, borderWidth: 1.5, borderStyle: "dashed" },
  ctaIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: BRAND, alignItems: "center", justifyContent: "center" },
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  sheet: { maxHeight: "90%", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 18, paddingBottom: 28 },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  preview: { width: "100%", height: 160, borderRadius: 16, backgroundColor: "#F1F5F9", marginBottom: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderWidth: 1, borderRadius: 16, marginBottom: 8 },
  add: { backgroundColor: BRAND, borderRadius: 16, paddingVertical: 14, alignItems: "center", marginTop: 8 },
});
