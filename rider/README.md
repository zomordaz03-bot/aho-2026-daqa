# AHO Rider — Integration Kit

طبقة الـ API والـ Realtime الجاهزة للنسخ داخل تطبيق المندوب (React Native / Expo).
نفس عقود تطبيق العميل بالظبط، فأي تغيير في الباك اند بيتصلح في الطرفين بنفس الشكل.

## المحتوى

| الملف                     | المسؤولية                                                              |
| ------------------------- | ---------------------------------------------------------------------- |
| `src/lib/api.ts`          | HTTP client: توكن مشفّر، refresh مرة واحدة عند 401، timeout، backoff    |
| `src/lib/secure-storage.ts` | MMKV مشفّر للتوكنات فقط                                               |
| `src/lib/storage.ts`      | MMKV عام (بروفايل، وردية، طابور المواقع)                                |
| `src/lib/logger.ts`       | لوج بمستويات + إخفاء أي توكن/OTP قبل الطباعة                            |
| `src/lib/errors.ts`       | تحويل أي خطأ لرسالة مصرية واضحة + `retryable`                            |
| `src/lib/types.ts`        | أنواع الطلب/المندوب/الأرباح                                             |
| `src/lib/repository.ts`   | كل نداءات `/rider/*` في مكان واحد                                       |
| `src/lib/realtime.ts`     | WebSocket → SSE fallback لأحداث `order.offered/updated/cancelled`        |
| `src/lib/location.ts`     | بث موقع المندوب (throttle + طابور offline + batch flush)                 |
| `src/lib/notifications.ts`| تسجيل Expo push + mapper للـ deep links                                 |

## التركيب

## ملف إشعارات Android المعتمد

ملف المندوب المعتمد هو `rider/google-services.json`، والحزمة المطابقة له هي `com.aho.driver`. تطبيق العميل له ملفه الخاص في `mobile/google-services.json` (نفس مشروع Firebase `allhomeorders-eg`) ولا يُستخدم ملف المندوب فيه.

المجلد الحالي أدوات ربط فقط، وليس تطبيق مندوب كامل قابل للبناء. عند دمجه في تطبيق المندوب Expo، انسخ الملف إلى جذر تطبيق المندوب وأضف الإعدادين التاليين إلى `expo.android` في إعداداته:

```json
{
  "package": "com.aho.driver",
  "googleServicesFile": "./google-services.json"
}
```

اعتماد الملف وحده لا يثبت وصول الإشعارات؛ يلزم ضبط بيانات إرسال FCM في خدمة البناء ثم بناء نسخة Android جديدة واختبار وصول إشعار على جهاز حقيقي.

```bash
cp -r rider/src/lib <rider-app>/src/lib
npx expo install expo-constants expo-location expo-notifications expo-device react-native-mmkv
npm i @tanstack/react-query react-native-sse
```

في `app.json` → `expo.extra.apiUrl` حط `https://aho-psi.vercel.app/api`، وسجّل الـ polyfill مرة واحدة في bootstrap:

```ts
import EventSource from "react-native-sse";
globalThis.EventSource = EventSource as unknown as typeof globalThis.EventSource;
```

## دورة الطلب

```
available → accept → picked_up → on_the_way → delivered
                 ↘ reject
```

```ts
const { state } = useRiderRealtime((event) => {
  if (event.type === "order.offered") qc.invalidateQueries({ queryKey: ["available"] });
  if (event.type === "order.updated") qc.setQueryData(["order", event.orderId], event.order);
});

await ordersRepo.accept(id);
const tracker = await startTracking(id);      // يبدأ البث للعميل
await ordersRepo.updateStatus(id, "picked_up");
await ordersRepo.updateStatus(id, "on_the_way");
await ordersRepo.updateStatus(id, "delivered");
tracker?.stop();
```

## المطلوب من الباك اند

كل الـ endpoints والأحداث موصوفة في `AHO-Rider-Integration-2026-08-28.md`
(`/rider/orders/*`, `/rider/location`, `/rider/status`, `/rider/earnings`, `/rider/devices`،
وحدث `order.location` اللي بيوصل للعميل).

## ملاحظات تشغيل

- الموقع بيتبعت كل ~6 ثواني أو 25 متر — أقل من كده بيستهلك بطارية بدون فايدة.
- أي ping بيفشل بيتخزّن في MMKV وبيتبعت `batch` أول ما النت يرجع.
- `accept` و`status` بيبعتوا `Idempotency-Key` فالتكرار مش هيعمل طلب مزدوج.
- الخلفية محتاجة `UIBackgroundModes: ["location"]` على iOS و`ACCESS_BACKGROUND_LOCATION` على أندرويد.
