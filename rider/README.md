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

في `app.json` → `expo.extra.apiUrl` حط `https://www.aho-eg.com/api`. راجع أي إعداد صريح داخل التطبيق الخارجي؛ تغيير القيمة الافتراضية هنا لا يغيّر إعدادًا صريحًا قديمًا أو نسخة مثبتة.

## مراجعة اعتماد المندوب

هذه الأدوات لا تحتوي شاشة «قيد المراجعة» أو جذر تطبيق المندوب. في التطبيق الخارجي، اربط `authRepo.me()` بتحديث الواجهة عند الاستئناف والسحب للتحديث، واحمِ النتائج المتأخرة عند تغيير الحساب. سجّل `documentsVerified` و`isVerified` من رد الخادم الفعلي وحدد معنى كل حقل مع فريق الخادم؛ لا تحول شارة الاستثناء أو عدد المستندات إلى موافقة محلية. اختبر الانتظار والاعتماد وسحب الاعتماد. السماح بالأونلاين يحتاج تحقق الخادم من جميع شروط الإسناد.

الإعداد التالي مثال تركيب تاريخي، وليس دليلًا على أن النقل موجود في التطبيق الخارجي؛ راجع محول الإشعارات والنقل الحالي قبل الدمج:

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
await ordersRepo.pickup(id);                 // بعد حفظ إثبات الاستلام وقبول الخادم
const tracker = await startTracking(id);     // لا يُعرض موقع المندوب للعميل قبل الاستلام
await ordersRepo.updateStatus(id, "on_the_way");
await ordersRepo.updateStatus(id, "delivered");
tracker?.stop();
```

## المطلوب من الباك اند

كل الـ endpoints والأحداث موصوفة في `AHO-Rider-Integration-2026-08-28.md`
(`/rider/orders/*`, `/rider/location`, `/rider/status`, `/rider/earnings`, `/rider/devices`،
وحدث `order.location` اللي بيوصل للعميل).

## ملاحظات تشغيل

- الموقع بيتبعت بعد 5 ثوانٍ مع حركة 15 مترًا، أو بعد 10 ثوانٍ حتى مع عدم الحركة؛ لا تستخدم مواقع وهمية.
- أي ping بيفشل بيتخزّن في MMKV وبيتبعت `batch` أول ما النت يرجع.
- `accept` و`status` بيبعتوا `Idempotency-Key` فالتكرار مش هيعمل طلب مزدوج.
- الخلفية محتاجة `UIBackgroundModes: ["location"]` على iOS و`ACCESS_BACKGROUND_LOCATION` على أندرويد.
