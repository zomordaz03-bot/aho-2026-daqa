# AHO Mobile (Expo)

تطبيق موبايل native لـ **AHO — All Home Order** مبني على Expo + React Native،
يعرض واجهة التطبيق (نفس الـ Web app) داخل WebView مع سلوك native كامل:
شاشة بداية، زر الرجوع في أندرويد، Pull-to-refresh، شاشة خطأ عند انقطاع الشبكة،
وكوكيز/تخزين محلي محفوظين بين الجلسات (تسجيل الدخول يفضل شغال).

> ده أسرع مسار للنشر على App Store / Google Play. لاحقًا ممكن نحوّل الشاشات
> تدريجيًا إلى شاشات native حقيقية من غير ما نغيّر الباك اند.

## التشغيل محليًا

```bash
cd mobile
npm install
npx expo start        # امسح الـ QR من تطبيق Expo Go على الآيفون
npx expo start --ios  # أو شغّله على Xcode Simulator (يتطلب Mac)
```

## تغيير رابط التطبيق

الرابط متعرّف في `app.json` تحت `expo.extra.webUrl`.
غيّره لرابط الإنتاج أو النطاق الخاص قبل أي build.

## البناء والنشر (EAS)

```bash
npm i -g eas-cli
eas login
eas init                                # يملأ extra.eas.projectId
eas build --platform ios --profile production
eas submit --platform ios               # رفع على App Store Connect
eas build --platform android --profile production
```

متطلبات النشر:
- **iOS**: حساب Apple Developer ($99/سنة) + App Store Connect app record.
- **Android**: حساب Google Play Console (رسوم مرة واحدة $25).
- الأيقونة `assets/icon.png` (1024×1024) وشاشة البداية `assets/splash.png`.

## الهيكل

| ملف | الغرض |
| --- | --- |
| `App.tsx` | الحاوية الرئيسية + WebView + حالات التحميل/الخطأ |
| `app.json` | إعدادات Expo (الاسم، الأيقونة، bundle id، الرابط) |
| `eas.json` | بروفايلات البناء (development / preview / production) |
