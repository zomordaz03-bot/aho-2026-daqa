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

## التحديث الهوائي OTA

تم إعداد `expo-updates` على مشروع EAS الحالي. نسخة APK الاختبارية وقناة preview منفصلتان عن production وtestflight. التطبيق يفحص التحديث عند التشغيل، ويحمّله دون تعطيل الاستخدام، ويطبقه في التشغيل التالي، ولا يعيد التشغيل وسط طلب أو دفع.

**أول مرة:** يلزم بناء وتثبيت نسخة native جديدة (Android وiOS) بهذه الإعدادات؛ النسخ القديمة لا تكتسب OTA بمجرد نشر تحديث. زيادة أرقام بناء المتجر مطلوبة عند الرفع، ولم نغيّر الأرقام هنا.

بعد تشغيل `bun test` داخل mobile، ينشر المسؤول التحديث من نفس شجرة الاعتماديات المستخدمة لبناء النسخة:

```bash
bunx eas-cli update --channel preview --platform all --message "اختبار تحديث AHO"
# بعد التحقق على أجهزة اختبار، انشر للإنتاج:
bunx eas-cli update --channel production --platform all --message "تحديث AHO معتمد"
```

الـ runtime يعتمد fingerprint: تغييرات native أو SDK تتطلب نسخة جديدة. إذا كان APK/AAB مبنيًا من staging بـ SDK مختلف، يجب نشر OTA من staging المطابق، وليس مصدر SDK52؛ وإلا لن يطابق التحديث النسخة. لا تستخدم OTA لتجاوز سياسات مراجعة المتاجر؛ تغييرات التصميم وإصلاحات JavaScript والأصول المتوافقة فقط، مع مراعاة حدود خطة Expo. عند تراجع خاطئ استخدم `eas update:rollback` للقناة المناسبة. تم نشر تحديث Android تجريبي فقط على preview (مجموعة 4b97aa83-44a4-48f1-9035-2bf44140d6ee) والتحقق من التصدير؛ لا يوجد نشر production أو iOS، ولا يدعم APK القديم هذا التحديث قبل تثبيت أول نسخة native مهيّأة له.
