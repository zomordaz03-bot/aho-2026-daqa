# AHO — Backend master requirements (consolidated)

Date: 2026-09-17
Base URL: `https://aho-psi.vercel.app/api`
Clients: customer web (TanStack), customer mobile (Expo), rider app (Expo)

هذا الملف يجمع كل المطلوب من الباك اند لحد دلوقتي، مرتّب بالأولوية.
كل حاجة متعلمة `BLOCKER` بتوقف مسار كامل في التطبيق.

---

## P0 — Blockers

### 1. Password auth (بديل الـ OTP مؤقتًا) — BLOCKER
`/auth/register` و `/auth/login` بيرجّعوا `404` دلوقتي، والتطبيقين اتحوّلوا
لتسجيل دخول برقم + كلمة مرور لحد ما مزود الـ SMS (SMS Misr) يتعتمد.

`POST /auth/register`
```json
{ "name": "Ahmed Ali", "phone": "01012345678", "email": "optional", "password": "min6", "client": "web|mobile" }
```
- normalize phone → E.164 (`+201XXXXXXXXX`)، اقبل الصيغتين.
- hash bcrypt/argon2 cost ≥ 10. ممنوع تخزين/لوج plain text.
- رقم مسجل → `409` + `الرقم مسجل بالفعل، سجّل دخول`.
- `201 { ok, data: { user, accessToken, refreshToken } }`.

`POST /auth/login`
```json
{ "phone": "01012345678", "password": "...", "client": "web|mobile" }
```
- خطأ في الرقم أو الباسورد → `401` برسالة عربية واحدة عامة (من غير تمييز).
- حساب من غير باسورد (اتعمل بـ OTP قديم) → `409 PASSWORD_NOT_SET`.
- rate limit: 10 محاولات / 15 دقيقة لكل phone+IP.
- `client: "mobile"` لازم يرجّع التوكنات في الـ body (مش cookie بس).
- `/auth/me`, `/auth/refresh`, `/auth/logout` تفضل زي ما هي.

### 2. OTP leak
`/auth/request-otp` لسه بيرجّع الكود في الـ response body. لازم يتشال من
الـ response ومن اللوجات نهائيًا (حتى لو الـ endpoint متسكر مؤقتًا للعميل —
تطبيق المندوب لسه بيستخدمه).

### 3. Rider device registration — 404
`POST /rider/devices` بيرجّع `404`. مطلوب زي `POST /customer/devices`:
```json
{ "token": "expo-push-token", "platform": "ios|android", "locale": "ar-EG" }
```

### 4. Notification endpoints غير متسقة
`/customer/notifications/email` بيرجّع `404`. مطلوب توحيد:
- `GET /customer/notifications` (list + `unreadCount`)
- `POST /customer/notifications/read` `{ ids?: string[] }`
- `PATCH /customer/notifications/preferences` `{ push, sms, email }`

### 5. Money units
في endpoints بترجّع جنيه وأخرى بترجّع قروش. مطلوب:
كل المبالغ integer **قروش** (EGP minor units) + `currency: "EGP"` في كل
response فيه فلوس (`quote`, `orders`, `wallet`, `plans`).

---

## P1 — Live tracking & notifications

### 6. Order stream (SSE)
`GET /customer/orders/:id/stream` — text/event-stream، heartbeat كل 20s.
```json
{ "status": "on_the_way", "lat": 31.04, "lng": 31.38, "heading": 120, "etaMinutes": 14, "updatedAt": "..." }
```
الويب والموبايل بيستهلكوه، وفيه polling fallback على `GET /customer/orders/:id`.

### 7. Rider location
- `POST /rider/location` `{ lat, lng, heading, speed, orderId }` كل 5–10 ثواني.
- الباك اند يبثّها على stream العميل ويحسب `etaMinutes` من OSRM/Mapbox.

### 8. Order lifecycle
`POST /rider/orders/:id/status` بالقيم:
`assigned → picked_up → on_the_way → arrived → delivered` (+ `cancelled`).
كل تغيير حالة يبعت push للعميل (عنوان + نص عربي) مع
`data: { type: "order", orderId, status }` علشان الـ deep link.

### 9. Coordinates
كل order لازم يرجّع `pickup: {lat,lng}` و `dropoff: {lat,lng}` صريحة
(العنوان المحفوظ يتخزّن معاه lat/lng وقت الإنشاء).

---

## P2 — Business features

### 10. Group Order
`POST /customer/group-orders` → كود 6 أرقام + share link
`POST /customer/group-orders/:code/join`
`GET /customer/group-orders/:code` (سلة مشتركة لكل مشارك)
`POST /customer/group-orders/:code/items`
`DELETE /customer/group-orders/:code/items/:itemId`
`POST /customer/group-orders/:code/lock` (المضيف بس)
`POST /customer/group-orders/:code/checkout` (المضيف بس، يحترم `Idempotency-Key`)

### 11. AHO Plus (اشتراكات)
- `GET /customer/plans` — Individual / Family + السعر بالقروش.
- `POST /customer/subscriptions` + webhook للدفع.
- `GET /customer/subscriptions/status`.
- في `quote`: لو الاشتراك active → `deliveryFee = 0` وبند خصم واضح.

### 12. Hubs & zones (الدقهلية)
7 hubs تخدم 19 منطقة، نطاق 15 كم لكل hub. مطلوب:
- `GET /zones` بالإحداثيات و`hubId` لكل منطقة.
- التسعير في `POST /customer/orders/quote` بخمس شرائح حسب المسافة
(الشرائح والمصفوفات في `AHO-Backend-Hubs-Zones-2026-08-31.md`).

### 13. Quote authoritative
`POST /customer/orders/quote` هو مصدر الحقيقة الوحيد للإجمالي:
`subtotal, deliveryFee, serviceFee, discount, total, etaMinutes, currency`.
العميل مش بيحسب أي حاجة محليًا.

### 14. باقي الواجهات المطلوبة
- Coupons: `POST /customer/coupons/validate`, `GET /customer/coupons`.
- Wallet: `GET /customer/wallet`, `GET /customer/wallet/transactions`.
- Products/Categories/Reviews/Referrals زي ما في `AHO-Backend-Requests-v9.md`.

---

## P3 — SMS / OTP (لما المزود يتعتمد)
- env على السيرفر: `SMS_API_USERNAME`, `SMS_API_PASSWORD`, `SMS_SENDER_ID`,
  `SMS_SENDER_TOKEN`, `SMS_DL_LETTER`, `SMS_ENV`.
- Sender ID لازم يبقى `AHO` مش `Test Sender`.
- OTP: hash + TTL 5 دقايق + 5 محاولات، ومش بيرجع في الـ response نهائيًا.

---

## Conventions
- كل الردود: `{ ok: boolean, data?: ..., error?: { code, message } }`.
- `message` عربي وجاهز للعرض للمستخدم مباشرة.
- كل POST بيغيّر فلوس/طلبات يقبل `Idempotency-Key` header.
- CORS: preview + published domains + Expo dev client.
