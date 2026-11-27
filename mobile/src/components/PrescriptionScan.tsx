import { useState } from "react";
import { Alert, Image, Platform, View } from "react-native";
import { Button, Text, useTheme } from "react-native-paper";
import * as ImagePicker from "expo-image-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { cart, useCart } from "@/lib/cart";
import type { Store } from "@/lib/types";

export function PrescriptionScan({ store, onDone, disabled = false }: { store: Store; onDone?: () => void; disabled?: boolean }) {
  const theme = useTheme();
  const basket = useCart();
  const [busy, setBusy] = useState(false);
  const photo = basket.storeId === store._id ? basket.prescription : undefined;
  const choose = async (camera: boolean) => {
    setBusy(true);
    try {
      // Android's system photo picker needs no storage permission (blocked in app.json).
      const permission = camera ? await ImagePicker.requestCameraPermissionsAsync() : Platform.OS === "android" ? { granted: true } : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) { Alert.alert("الروشتة", "محتاجين إذن الكاميرا أو الصور"); return; }
      const options: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 1 };
      const result = camera ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
      const asset = result.canceled ? undefined : result.assets[0];
      if (!asset?.uri) return;
      const mime = asset.mimeType ?? "image/jpeg";
      if (!["image/jpeg", "image/png", "image/webp", "image/heic"].includes(mime)) throw new Error("اختار صورة JPEG أو PNG أو WebP");
      // Shrink on-device first: readable for the pharmacist, ~2MB max on the wire.
      const ctx = ImageManipulator.manipulate(asset.uri);
      if ((asset.width ?? 0) > 1600) ctx.resize({ width: 1600 });
      const rendered = await ctx.renderAsync();
      const out = await rendered.saveAsync({ compress: 0.7, format: SaveFormat.JPEG, base64: true });
      if (!out.base64) throw new Error("تعذر تجهيز الصورة");
      const image = `data:image/jpeg;base64,${out.base64}`;
      if (image.length > 2_800_000) throw new Error("حجم الصورة كبير، اختار صورة أصغر");
      cart.attachPrescription(store, { image });
    } catch (error) { Alert.alert("الروشتة", error instanceof Error ? error.message : "تعذر تجهيز الصورة"); }
    finally { setBusy(false); }
  };
  return <View style={{ gap: 12 }}>
    <Text variant="titleSmall">روشتة الطلب</Text>
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      <Button mode="outlined" icon="image-plus" disabled={disabled || busy} onPress={() => void choose(false)}>من الصور</Button>
      <Button mode="outlined" icon="camera" disabled={disabled || busy} onPress={() => void choose(true)}>صوّر الروشتة</Button>
    </View>
    {busy && <Text>جاري تجهيز الصورة…</Text>}
    {photo && <>
      <Image source={{ uri: photo.image }} accessibilityLabel="صورة الروشتة المرفقة" resizeMode="contain" style={{ width: "100%", height: 220, borderRadius: 8, backgroundColor: theme.colors.surfaceVariant }} />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <Button icon="delete-outline" disabled={disabled || busy} onPress={() => cart.removePrescription()}>إزالة</Button>
        {onDone && <Button mode="contained" disabled={disabled || busy} onPress={onDone}>متابعة الطلب</Button>}
      </View>
    </>}
  </View>;
}
