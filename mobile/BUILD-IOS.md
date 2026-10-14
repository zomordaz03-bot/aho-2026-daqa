# تشغيل AHO على الماك والآيفون

الحزمة دي مشروع Expo (React Native) كامل لتطبيق **AHO — All Home Orders**.
كل الأوامر بتتنفذ جوّه مجلد `mobile/`.

## 0) المتطلبات

| الأداة | الإصدار | ملاحظات |
| --- | --- | --- |
| Node.js | 20 LTS أو أحدث | `node -v` |
| npm | 10+ | جاي مع Node |
| Xcode | 15+ | من App Store (للمحاكي / build محلي) |
| Xcode Command Line Tools | — | `xcode-select --install` |
| CocoaPods | 1.14+ | `sudo gem install cocoapods` |
| Watchman (اختياري) | — | `brew install watchman` |

للتجربة السريعة على آيفون حقيقي: نزّل تطبيق **Expo Go** من App Store.

## 1) التشغيل السريع (أسرع طريقة — بدون Xcode)

```bash
cd mobile
cp .env.example .env.local
npm install
npx expo start
```

- هيظهر QR code في التيرمنال.
- من الآيفون: افتح الكاميرا وامسح الكود → هيفتح في **Expo Go**.
- شرط: الماك والآيفون على نفس شبكة الـ Wi-Fi.
- لو الشبكة بتمنع الاتصال المباشر: `npx expo start --tunnel`.

## 2) التشغيل على iOS Simulator (Xcode)

```bash
cd mobile
cp .env.example .env.local
npm install
npx expo start --ios
```

أو build محلي كامل (native project):

```bash
npx expo prebuild --platform ios   # يولّد مجلد ios/
npx expo run:ios                   # build + تشغيل على المحاكي
```

لتحديد جهاز معيّن:

```bash
npx expo run:ios --device          # يعرض قائمة الأجهزة/المحاكيات
```

## 3) تثبيت على آيفون حقيقي من الماك (بدون TestFlight)

1. وصّل الآيفون بالكابل ووافق على **Trust This Computer**.
2. ```bash
   npx expo prebuild --platform ios
   open ios/AHO.xcworkspace
   ```
3. في Xcode: **Signing & Capabilities** → اختر الـ Team (حتى حساب Apple مجاني بيمشي 7 أيام).
4. اختر الآيفون من قائمة الأجهزة فوق واضغط **Run (⌘R)**.
5. أول مرة على الآيفون: **Settings → General → VPN & Device Management → Trust**.

## 4) البناء السحابي / TestFlight (بدون Xcode)

```bash
npm i -g eas-cli
eas login
eas init                # يكتب projectId في app.json
npm run release:tf      # build + رفع تلقائي لـ TestFlight
```

التفاصيل الكاملة وبيانات الرفع المطلوبة في `TESTFLIGHT.md`.

## 5) إعدادات مهمة قبل أي build

| الإعداد | المكان | ملاحظة |
| --- | --- | --- |
| origin الواجهة | `.env.local` → `AHO_WEB_URL` | يتحقن وقت البناء عبر `app.config.ts` |
| Bundle ID (iOS) | `app.json` → `expo.ios.bundleIdentifier` | `app.aho.delivery` |
| Package (Android) | `app.json` → `expo.android.package` | `app.aho.delivery` |
| رقم النسخة | `app.json` → `expo.version` | `1.0.0` (build number آلي عبر EAS) |
| بيانات الرفع | `.env.local` | `APPLE_ID` / `ASC_APP_ID` / `APPLE_TEAM_ID` |

> الحاوية بتعرض واجهة AHO المنشورة بسلوك native (رجوع/تقدّم، pull-to-refresh،
> safe area، خطوط مطابقة). لازم النسخة المشاورة عليها في `AHO_WEB_URL` تكون
> شغّالة، وإلا الشاشة هتظهر فاضية.


## 6) حل المشاكل الشائعة

| المشكلة | الحل |
| --- | --- |
| `Unable to boot simulator` | `xcrun simctl shutdown all && xcrun simctl erase all` |
| فشل CocoaPods | `cd ios && pod install --repo-update` |
| Metro cache غريب | `npx expo start -c` |
| Expo Go مش شايف السيرفر | `npx expo start --tunnel` |
| شاشة بيضاء داخل التطبيق | تأكد إن `extra.webUrl` شغّال في المتصفح |
| تعارض إصدارات الحزم | `npx expo install --fix` |

## 7) بنية المشروع

| ملف | الغرض |
| --- | --- |
| `App.tsx` | الحاوية الرئيسية: WebView + safe area + حالات التحميل/الخطأ |
| `app.json` | إعدادات Expo (الاسم، الأيقونة، bundle id، الرابط) |
| `eas.json` | بروفايلات البناء (development / preview / testflight / production) |
| `assets/` | الأيقونة وشاشة البداية واللوجو |
| `TESTFLIGHT.md` | خطوات الرفع على TestFlight |
