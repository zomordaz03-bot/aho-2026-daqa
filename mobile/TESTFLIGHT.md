# رفع AHO على TestFlight

## 1) تأكيد الـ Bundle ID قبل أي build

الـ bundle identifier في المشروع هو:

```
app.aho.delivery
```

مذكور في مكانين لازم يكونا متطابقين مع App Store Connect حرفيًا (حساس لحالة الأحرف):

- `mobile/app.json` → `expo.ios.bundleIdentifier`
- `mobile/eas.json` → `submit.testflight.ios.bundleIdentifier`

خطوات التحقق:

1. افتح [App Store Connect](https://appstoreconnect.apple.com) → **My Apps**.
2. لو التطبيق مش موجود: **+ → New App**، واختر Bundle ID من القائمة (لازم يكون متسجّل قبلها في [Developer → Identifiers](https://developer.apple.com/account/resources/identifiers/list) باسم `app.aho.delivery`).
3. لو التطبيق موجود: **App Information → General Information → Bundle ID** وقارنه بالسطر اللي فوق.
4. من التيرمنال للتأكيد السريع:
   ```bash
   cd mobile
   node -e "console.log(require('./app.json').expo.ios.bundleIdentifier)"
   ```
   لازم يطبع `app.aho.delivery`.

> لو الـ Bundle ID في App Store Connect مختلف، **غيّره في المشروع** (مش في آبل) — الـ Bundle ID بعد إنشاء التطبيق ما ينفعش يتعدّل عند آبل.

قبل أول رفع كمان جهّز في App Store Connect: **ascAppId** (رقم التطبيق من الـ URL في الصفحة)، و**Apple Team ID** من صفحة Membership.

## 2) بيانات الرفع

بيانات الرفع بتتقري من البيئة (مش مكتوبة في المستودع). انسخ `.env.example`
إلى `.env.local` واملأ:

| المتغير | من فين تجيبه |
| --- | --- |
| `APPLE_ID` | إيميل حساب Apple Developer |
| `ASC_APP_ID` | رقم التطبيق في App Store Connect (من رابط صفحة التطبيق) |
| `APPLE_TEAM_ID` | من Developer Account → Membership |

`eas.json` بيشاور عليهم بصيغة `$APPLE_ID` وهكذا، فمافيش أي سر داخل الكود.


## 3) البناء والرفع

```bash
cd mobile
npm install
npm i -g eas-cli
eas login
eas init            # يكتب projectId في app.json
npm run release:tf  # build + رفع تلقائي لـ TestFlight
```

أو بخطوتين منفصلتين:

```bash
npm run build:tf
npm run submit:tf
```

## 4) بعد الرفع

- الـ build يظهر في **TestFlight** خلال 5–30 دقيقة (بعد Processing).
- املأ **Test Information** (Export Compliance متضبّط تلقائيًا عبر `ITSAppUsesNonExemptEncryption: false`).
- **Internal Testing**: أضف حتى 100 مختبر من فريقك — بدون مراجعة من آبل.
- **External Testing**: حتى 10,000 مختبر — محتاج مراجعة Beta App Review (يوم عادة).

## ملاحظات

- `appVersionSource: "remote"` مع `autoIncrement: "buildNumber"` معناها EAS بيرفع رقم الـ build تلقائيًا كل مرة، فمافيش تعارض "build number already used".
- لتغيير رقم النسخة الظاهرة للمستخدم عدّل `expo.version` في `app.json` (مثلًا `1.0.1`).
- التطبيق WebView بيفتح `https://aho-2026-daqa.lovable.app` — **لازم نسخة الويب تكون منشورة ومحدّثة** قبل الرفع، لأن المراجعين والمختبرين هيشوفوا المحتوى المنشور.
