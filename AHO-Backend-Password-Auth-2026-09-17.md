# AHO — Password auth (OTP paused)

Date: 2026-09-17
Scope: customer web + customer mobile (rider app unchanged for now)

OTP sign-in is disabled in both clients until the SMS provider (SMS Misr) is
approved. Clients now sign in with **phone + password**. `/auth/request-otp`
and `/auth/verify-otp` are no longer called by the customer apps.

Both endpoints below currently return `404 NOT_FOUND` on
`https://aho-psi.vercel.app/api`.

---

## 1. POST /auth/register

Request:

```json
{
  "name": "Ahmed Ali",
  "phone": "01012345678",
  "email": "optional@example.com",
  "password": "plain-text-min-6",
  "client": "web" | "mobile"
}
```

Rules:
- normalize `phone` to E.164 (`+2001...`) server-side; accept `01XXXXXXXXX` and `+201XXXXXXXXX`.
- `password`: min 6 chars, hash with bcrypt/argon2 (cost >= 10). Never store or log plain text.
- phone already registered → `409` with Arabic message (`الرقم مسجل بالفعل، سجّل دخول`).
- no SMS is sent; account is active immediately (`phoneVerified: false` is fine).

Response `201`:

```json
{
  "ok": true,
  "data": {
    "user": { "_id": "...", "name": "...", "phone": "+201012345678", "email": null },
    "accessToken": "jwt",
    "refreshToken": "jwt"
  }
}
```

`client: "mobile"` must return tokens in the body (no cookie-only response).
`client: "web"` may also set the httpOnly cookies as today.

## 2. POST /auth/login

Request:

```json
{ "phone": "01012345678", "password": "plain-text", "client": "web" | "mobile" }
```

Rules:
- wrong phone or wrong password → `401` with one generic Arabic message
  (`رقم الموبايل أو كلمة المرور غير صحيحة`) — do not reveal which one is wrong.
- rate limit: 10 attempts / 15 min per phone + per IP, `429` with Arabic message.
- account with no password yet (created via OTP before this change) → `409`,
  code `PASSWORD_NOT_SET`, message `محتاج تعيّن كلمة مرور، كلّم الدعم`.

Response `200`: same shape as register.

## 3. Migration for existing OTP accounts

Existing users have no `password`. Needed:
- `users.password` (hashed, nullable) + `users.passwordSetAt`.
- admin/support action to set a temporary password for an existing account
  (used by support until self-service reset is back).

## 4. Optional (when SMS is live)

- `POST /auth/forgot-password` → send reset code
- `POST /auth/reset-password` → `{ phone, code, newPassword }`
- `POST /auth/change-password` → `{ currentPassword, newPassword }` (authenticated)

Until then the clients point users to support for password recovery.

## 5. Unchanged

- `/auth/me`, `/auth/refresh`, `/auth/logout` stay exactly as they are.
- All `/customer/*` endpoints unchanged; the same bearer token is used.
- `/auth/request-otp` and `/auth/verify-otp` can stay live for the rider app;
  the customer apps just stopped calling them.
