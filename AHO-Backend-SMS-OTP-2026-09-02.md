# AHO — ربط بوابة SMS بالـ OTP (SMS Misr / sms.com.eg)

الحالة الحالية: `POST /api/auth/request-otp` بيرجّع أحيانًا `500` بسبب فشل إرسال SMS،
والكود بيتسرّب في الـ response. المطلوب ربط بوابة SMS Misr فعليًا وإغلاق التسريب.

## 1) البيانات المطلوبة (تتخزن كـ env vars على السيرفر — مش في الكود)

| Env var | المصدر في لوحة sms.com.eg | ملاحظات |
|---|---|---|
| `SMS_API_USERNAME` | Settings → API username → `CURRENT API USERNAME` | UUID |
| `SMS_API_PASSWORD` | Settings → API password → (Rotate/Show) | سري تمامًا |
| `SMS_SENDER_ID` | Sender IDs → الـ Sender ID المعتمد | إنجليزي/أرقام/مسافات فقط، بحد أقصى 11 حرف |
| `SMS_SENDER_TOKEN` | Sender IDs → عمود `SENDER TOKEN` → Copy | بعض الـ endpoints بتطلبه |
| `SMS_DL_LETTER` | عمود `DL LETTER` | لو الحساب بيطلبه في الطلب |
| `SMS_ENV` | — | `live` أو `test` |

مطلوب برضه:
- Sender ID معتمد على الشبكات الأربعة (Vodafone / Etisalat / Orange / We).
  حاليًا الموجود `Test Sender` بحالة **Testing** فقط — لازم تسجيل Sender ID باسم `AHO`
  (11 حرف كحد أقصى، بدون رموز) مع Business Description وSample Message.
- Sample message المقترح للاعتماد:
  `AHO verification code: 123456. Do not share it with anyone.`
- تأكيد رصيد الحساب (Account number: بيظهر في Contact ownership) وحد الإرسال اليومي.
- عنوان الـ API base URL + توثيق الـ endpoint المستخدم في الحساب (REST send single SMS).

## 2) المطلوب تنفيذه في الباك اند

1. سيرفس `sms.send(phone, text)` تقرأ الـ env vars وقت التنفيذ، مع:
   - timeout 10s، وretry مرة واحدة على أخطاء الشبكة/5xx فقط.
   - تحويل الرقم لصيغة `+20` E.164 قبل الإرسال.
   - لوج بالـ providerMessageId والحالة (بدون طباعة الكود أو الباسورد).
2. `POST /auth/request-otp`:
   - يولّد كود 6 أرقام، يخزّنه hashed + TTL 5 دقائق + عدّاد محاولات.
   - يرجّع `200 { ok: true }` **دايمًا** لو الرقم صالح — من غير `code` في الـ body.
   - لو البوابة فشلت: `502` برسالة عربية `تعذّر إرسال كود التأكيد، حاول بعد قليل`.
   - في بيئة `SMS_ENV=test` فقط يسمح برقم اختبار ثابت بكود ثابت.
3. `POST /auth/verify-otp`: 5 محاولات كحد أقصى لكل كود، ثم إبطاله.
4. Rate limit: 3 طلبات OTP لكل رقم / 15 دقيقة، و10 لكل IP / ساعة.
5. Webhook/DLR (اختياري): استقبال حالة التسليم وتخزينها للتشخيص.

## 3) معايير القبول

- `POST /api/auth/request-otp` برقم مصري صحيح → `200` ورسالة SMS فعلية توصل خلال < 30 ثانية.
- الـ response ما يحتوي على `code` ولا أي أثر للكود في اللوجز العامة.
- `verify-otp` بالكود الصح → tokens؛ بكود غلط 5 مرات → `429/400` برسالة عربية واضحة.
- فشل البوابة يرجّع `502` مش `500`.
