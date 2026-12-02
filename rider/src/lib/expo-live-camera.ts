import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import * as FileSystem from "expo-file-system";
import type { LiveCapture } from "../../../shared/rider-commerce";
import { isMockedFix, validPoint } from "../../../shared/rider-commerce";

/** Native-only implementation: no gallery, base64, EXIF export or persistent photo storage. */
export async function getProofLocation() {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (permission.status !== "granted") throw new Error("اسمح بالموقع لتوثيق الطلب");
  const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
  if (isMockedFix(position)) throw new Error("تم اكتشاف موقع وهمي (Fake GPS). اقفل برنامج تغيير الموقع وحاول تاني");
  const point = { lat: position.coords.latitude, lng: position.coords.longitude };
  if (!validPoint(point)) throw new Error("تعذر تحديد موقع التصوير");
  return point;
}
export async function captureLive(): Promise<LiveCapture | null> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (permission.status !== "granted") throw new Error("اسمح بالكاميرا لتصوير إثبات الطلب");
  // Check GPS permission before opening the camera; refresh coordinates after capture.
  await getProofLocation();
  const result = await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], allowsEditing: false,
    quality: 0.8, exif: false, base64: false, cameraType: ImagePicker.CameraType.back });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (!asset?.uri) throw new Error("لم يتم التقاط صورة");
  const capturedAt = new Date().toISOString();
  try { return { uri: asset.uri, capturedAt, location: await getProofLocation() }; }
  catch (error) { await discardCapture(asset.uri); throw error; }
}
export async function discardCapture(uri: string) {
  await FileSystem.deleteAsync(uri, { idempotent: true });
}