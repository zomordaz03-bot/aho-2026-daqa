# AHO mobile — match website

- [x] Home: flash offers strip (like web FlashSale)
- [x] Profile (حسابي): account info, phone, join date, AHO Pay link — match web
- [x] Wallet (AHO Pay): match web, top-up via EasyKash
- [x] Orders (طلباتي): status, expected delivery time, rate button — match web
- [x] Checkout: pickup ("استلم بنفسك") + group order like web
- [x] Build new APK + AAB
- [ ] Real-phone test — blocked: no physical device available to the agent; user must install APK

# Play test feedback (2026-10-14)

- [x] Session lost after email code → everything 401 ("الجلسة انتهت") — persist pending login, redirect to login on expiry
- [x] Adding an address fails — server now groups areas by governorate; flatten them
- [x] Address form as its own screen (no dialog) — fixes crash when entering address from checkout
- [x] Auto-detect customer location on entry and show their area at the top of home
- [x] Cart: buy from more than one store (each store = separate order with its own delivery fee)
- [x] Pickup: respect store's pickup switch, show pickup code in My Orders / order details
- [ ] Pickup enabled per store — blocked: all stores have pickup switched off on the main server (backend team must enable)
- [x] New AAB v2.1.0 (versionCode 5) — rebuilt locally, verified with bundletool
- [x] Android back button/swipe works on every screen (v2.1.1)
- [x] New AAB v2.1.3 (versionCode 8) — local build, bundletool validated, signed with upload key; welcome screen every launch, OTP first login only, account screens refresh, tablet layouts
- [x] Forgot password screen: code to email/phone + new password
- [ ] Forgot password live — blocked: main server has no /auth/forgot-password and /auth/reset-password yet (backend team)

- [x] ملف تسليم MD مجمّع للباك إند بتاريخ 2026-10-20، مع توثيق ربط الروشتات بالصيدلي وفصل المنفّذ عن المطلوب والتحقق.
- [ ] استبدال قراءة AI بصورة روشتة من الجهاز أو الكاميرا مرفقة بطلب الصيدلية في الموقع والموبايل.
- [ ] التحقق من وصول الصورة مع الطلب للصيدلية على السيرفر الرئيسي، وتوثيق أي ربط خارجي ناقص.
