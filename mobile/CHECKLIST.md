# AHO Mobile — Foundation Hardening Checklist

آخر تحديث: 11 أغسطس 2026 · المجلد: `mobile/` (Expo Router + React Native Paper + React Query)

## تم التنفيذ في هذه الجولة

- [x] **Repository pattern** — `src/lib/repository.ts`: كل نداءات المتاجر/الطلبات/المحفظة/المستخدم/المناطق بقت في طبقة واحدة، وبناء الـ query-string وتوحيد شكل الرد (`array` أو `{items,total,hasMore}`) في مكان واحد.
- [x] **إزالة تكرار** — `src/lib/queries.ts` كان بيكرّر منطق `Array.isArray(data) ? ... : data.items` في ٥ مواضع؛ اتشال كله ودلوقتي بينادي الـ repositories.
- [x] **Pagination** — `storesInfiniteQuery` (page/limit) مع `getNextPageParam`، وفallback تلقائي لو السيرفر بيرجّع القائمة كاملة.
- [x] **Widget موحّد للقوائم** — `src/components/DataList.tsx`: pull-to-refresh + infinite scroll + skeleton + empty + error في مكوّن واحد.
- [x] **Pull-to-refresh** — كان في الرئيسية والطلبات فقط؛ اتضاف لشاشة البحث.
- [x] **إصلاح bug حقيقي** — debounce البحث كان متكتوب داخل `useMemo` (الـ cleanup مش بيتنادي أصلاً) فكان بيتعمل timer لكل render بدون إلغاء؛ اتحوّل لـ `useEffect`.
- [x] **Secure local storage** — `src/lib/secure-storage.ts`: instance MMKV مشفّرة للتوكنز منفصلة عن داتا التطبيق، مع migration مرة واحدة من التخزين القديم. `src/lib/api.ts` بقى يقرأ/يكتب منها.
- [x] **Error handling عام** — `src/components/ErrorBoundary.tsx` متركّب فوق الـ Stack في `app/_layout.tsx` بدل الشاشة البيضا عند أي crash في الـ render.
- [x] **RTL** — `applyDirection()` بقت بتتنفّذ عند الإقلاع حسب اللغة المحفوظة، مش وقت تغيير اللغة بس.

## كان متنفّذ قبل كده (اتأكدنا منه، من غير تعديل)

- [x] Routing / Navigation: Expo Router + Stack مُعرّف بالكامل في `app/_layout.tsx` + Tabs.
- [x] Authentication flow: OTP (`login` → `verify`) + `client:"mobile"` + refresh token تلقائي في `api()`.
- [x] State management: React Query (server state) + MMKV stores تفاعلية (cart / favorites / prefs).
- [x] Localization AR/EN + Dark/Light/System theme.
- [x] Loading / Empty / Error / Skeleton: `src/components/States.tsx`.
- [x] Offline cache + action queue + realtime (SSE/WS) مع fallback لـ polling.
- [x] Deep links للإشعارات، إدارة العناوين، تتبّع الطلب بالخرائط، إيصال PDF.

## متبقّي

- [ ] تعميم `DataList` على الرئيسية والطلبات والإشعارات (شغّالة حالياً بنسخها الخاصة).
- [ ] Pagination للطلبات والمعاملات — الـ repository جاهز (`ordersRepo.page`) ومستني تأكيد الباك اند إنه بيدعم `page/limit`.
- [ ] مفتاح تشفير MMKV مشتق من الجهاز عبر `expo-secure-store` بدل الثابت الحالي (يحتاج إضافة الحزمة).
- [ ] i18n كامل بملفات ترجمة بدل `t(ar, en)` اليدوية.
- [ ] تشغيل `tsc --noEmit` و ESLint داخل `mobile/` (محتاج `npm install` للحزم الأصلية) وإضافتهم لـ CI.
- [ ] ربط بوابة الدفع الفعلية (Paymob) بدل الشاشة التجريبية.
