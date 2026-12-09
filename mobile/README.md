# AHO — Mobile Client Shell

تطبيق موبايل native لـ **AHO — All Home Orders**، مبني بـ Expo (React Native) و Expo Router.

- **Android package**: `com.mohamedessa.aho`
- **iOS bundle**: `com.aho.mohamedessa`
- **الإصدار**: 2.2.12 (versionCode 36)

## المعمارية

```text
┌──────────────────────────────────────────┐
│  AHO native app (Expo / React Native)    │
│  • Expo Router screens (app/)            │
│  • React Query + MMKV storage            │
│  • Maps, notifications, realtime         │
└──────────────────┬───────────────────────┘
                   │ HTTPS
        ┌──────────▼───────────┐
        │  AHO backend (REST)  │
        └──────────────────────┘
```

## الإعداد

```bash
cp .env.example .env.local     # اضبط القيم حسب البيئة
bun install --frozen-lockfile
bun start
```

الإعدادات كلها تُقرأ من البيئة عبر `app.config.ts`، فمافيش قيم بيئة مكتوبة
داخل الكود. القيم المدعومة موصوفة في `.env.example`.

## التشغيل

| الأمر | الغرض |
| --- | --- |
| `npm start` | Metro bundler + QR للتجربة على جهاز حقيقي |
| `npm run ios` | تشغيل على iOS Simulator |
| `npm run android` | تشغيل على محاكي Android |
| `npm run build:tf` | بناء iOS لبروفايل TestFlight |
| `npm run release:tf` | بناء + رفع تلقائي لـ TestFlight |
| `npm run build:ios` / `build:android` | بناء إنتاج |

## بنية المستودع

| ملف | الغرض |
| --- | --- |
| `app/` | شاشات التطبيق (Expo Router) |
| `src/` | المكونات والمنطق المشترك |
| `app.json` | الإعدادات الثابتة (اسم، أيقونة، معرّفات) |
| `app.config.ts` | حقن إعدادات البيئة وقت البناء |
| `eas.json` | بروفايلات البناء والرفع |
| `assets/` | الأيقونة، شاشة البداية، اللوجو |
| `BUILD-IOS.md` | تشغيل وبناء على macOS / iPhone |
| `TESTFLIGHT.md` | إجراءات الرفع على TestFlight |
| `CHANGELOG.md` | سجل التغييرات |

## اتفاقيات العمل

- مدير الحزم المعتمد هو Bun وملف `bun.lock` فقط؛ لا تنشئ `package-lock.json` عند البناء.
- بيانات الدخول في خزنة الهاتف عبر `expo-secure-store`؛ النسخة الأمنية تحتاج بناء native جديد، وتسجيل دخول مرة واحدة بدل استيراد مفاتيح MMKV القديمة.
- لا تعتمد إصدارًا عامًا قبل إغلاق تنبيهات أدوات البناء المتبقية وتجربة Android/iPhone؛ التفاصيل في تقرير مراجعة 23 نوفمبر بالمستودع.
- TypeScript strict، بدون `any` صريح في كود التطبيق.
- أي قيمة تختلف بين البيئات تدخل من `.env`، مش من الكود.
- زيادة `expo.version` مع كل إصدار للمستخدم؛ رقم الـ build يزيد آليًا عبر EAS.
- الأسرار (شهادات، مفاتيح، بيانات Apple) لا تُرفع للمستودع — راجع `.gitignore`.

---
© AHO — All Home Orders. جميع الحقوق محفوظة. كود خاص وغير مرخّص للاستخدام الخارجي.
