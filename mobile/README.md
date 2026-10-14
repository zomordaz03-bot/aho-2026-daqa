# AHO — Mobile Client Shell

حاوية موبايل native لتطبيق **AHO — All Home Orders**، مبنية على Expo (React Native).
الحاوية مسؤولة عن الغلاف الأصلي فقط: دورة حياة التطبيق، التنقل، الـ Safe Area،
حالات الشبكة، والتوزيع على المتاجر. طبقة العرض هي واجهة AHO نفسها، فمافيش
ازدواج في المنطق ولا فرق في السلوك بين الويب والموبايل.

- **Bundle / Package**: `app.aho.delivery`
- **الحد الأدنى**: iOS 15.1 · Android 8.0
- **الحالة**: 1.0.0 — جاهز لمرحلة TestFlight / Internal testing

## المعمارية

```text
┌──────────────────────────────────────────┐
│  Native shell (Expo / React Native)      │
│  • lifecycle + history bridge            │
│  • safe-area & status-bar management     │
│  • offline / error states                │
│  ┌────────────────────────────────────┐  │
│  │  AHO presentation layer (WebView)  │  │
│  └────────────────────────────────────┘  │
└──────────────────┬───────────────────────┘
                   │ HTTPS
        ┌──────────▼───────────┐
        │  AHO backend (REST)  │
        └──────────────────────┘
```

الجسر بين الطبقتين مُعرّف في `App.tsx`:

| المسؤولية | التنفيذ |
| --- | --- |
| مزامنة سجل التنقل | اعتراض `pushState` / `replaceState` / `popstate` وتمريرها للحاوية |
| زر الرجوع (Android) | `BackHandler` مربوط بنفس سجل الويب |
| Safe Area | تمرير القياسات الحقيقية كـ CSS custom properties |
| الخطوط | حقن Cairo + إعدادات text rendering مطابقة للويب |
| انقطاع الشبكة | شاشة إعادة محاولة + pull-to-refresh |

## الإعداد

```bash
cp .env.example .env.local     # اضبط AHO_WEB_URL
npm install
npm start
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
| `App.tsx` | الحاوية الأساسية وجسر الويب |
| `app.json` | الإعدادات الثابتة (اسم، أيقونة، معرّفات) |
| `app.config.ts` | حقن إعدادات البيئة وقت البناء |
| `eas.json` | بروفايلات البناء والرفع |
| `assets/` | الأيقونة، شاشة البداية، اللوجو |
| `BUILD-IOS.md` | تشغيل وبناء على macOS / iPhone |
| `TESTFLIGHT.md` | إجراءات الرفع على TestFlight |
| `CHANGELOG.md` | سجل التغييرات |

## اتفاقيات العمل

- TypeScript strict، بدون `any` صريح في كود الحاوية.
- أي قيمة تختلف بين البيئات تدخل من `.env`، مش من الكود.
- زيادة `expo.version` مع كل إصدار للمستخدم؛ رقم الـ build يزيد آليًا عبر EAS.
- الأسرار (شهادات، مفاتيح، بيانات Apple) لا تُرفع للمستودع — راجع `.gitignore`.

---
© AHO — All Home Orders. جميع الحقوق محفوظة. كود خاص وغير مرخّص للاستخدام الخارجي.
