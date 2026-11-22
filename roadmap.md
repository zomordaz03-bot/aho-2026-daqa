# AHO mobile — match website
- [ ] Match customer screen colours to the supplied logo through shared mobile/web tokens; audit remaining brand accents, verify tests and preview, preserve launcher artwork.
- [x] Nov 21 fresh EAS customer test APK 2.1.9 versionCode 23 (build 9cd83587-b913-4b28-b345-d9ff30e9ac52) built from a clean staging copy: 75 mobile tests passed, APK CRC valid, package com.mohamedessa.aho, versionCode 23 / versionName 2.1.9, minSDK24 / target36, v2 signature verified with the same remote certificate as vc21 (dd03e4b9...), official API https://www.aho-eg.com/api plus map proxy and bundled launch video confirmed. Delivered as a direct APK and as a ZIP containing only that APK. app.json is now versionCode 23, so the next Play AAB must be built at 24 or higher. Physical-device launch/OTP/payment and production-zone activation remain unverified.
- [x] Nov 17 fresh compressed AAB 2.1.9 vc22, EAS build 424d9c94-1827-47ed-93a3-9654e76e4f63: current source built in SDK53/RN0.79.6 staging with MMKV 16KB link flag; 75 tests passed both original/staging, bundletool validation and jarsigner verification passed, upload certificate matches vc20, all 36 64-bit libraries aligned to 16KB, target36/official API/video verified. Inspected ZIP contains one AAB and no APK. Actual device launch/OTP/payment and backend-zone activation remain unverified; use internal testing before production release.
- [x] Nov 17 fresh EAS customer test APK 2.1.9 vc21 (750a1f5a-33f7-4cbf-ada3-078fe8334c0c), current branding and launch/session fixes; 75 tests passed, APK v2 signature/CRC/package/target36/official API/bundled video verified; inspected ZIP contains APK only. Remote certificate differs from previous debug test APK so uninstall may be needed. SDK52 test build, not Play release or 16KB certified; actual phone launch/OTP/payment and production-zone activation remain unverified/external blockers.
- [x] Uploaded original house/parcel artwork now serves shared web branding and local customer icon/home/about/login/receipt branding; blue/yellow theme plus basket header, quantity controls, summary and yellow checkout CTA. Real authorized review-account store → required product size → add → basket → reload verified; logo loads, no runtime errors/390px overflow, desktop/mobile screenshots inspected. 75 mobile + 20 focused web tests pass; preview build OK. Existing launch video/poster unchanged. Native device display and fresh APK/AAB not performed; new icon requires a new binary.
- [x] Nov 15 supplied Google Play review account: actual preview password login HTTP 200 without OTP, official authenticated profile (2 addresses), orders (8), wallet, notifications (5), favorites and stores (5) HTTP 200; onboarding skip and profile/orders/addresses/wallet/Plus pages render with no runtime errors, reload retains session; real refresh HTTP 200 followed by auth/me 200. Repaired all customer web bridges via shared official upstream; Plus/cart/pending-payment/stores now HTTP 200, prescription invalid input reaches 400 after valid authentication. 20 focused web + 75 mobile tests pass; preview build OK. No charges/orders/account edits, no fresh mobile binary or physical-device check; fixes require publishing website.
- [x] Nov 15 post-migration production audit: official apex/www resolve to 159.89.232.120, valid TLS through Feb 12 2027; public legal pages, 5 stores and all their product lists, 8 categories, logo and map tile return 200; 75 mobile and 19 focused web tests pass. Auth invalid-input and signed-out rejection probes respond 400/401 as expected, not proof of authenticated flows. Zones return zero items on apex/www and three repeated reads; app-content items/banners empty. No account, OTP email, password, order or payment changed.
- [x] Nov 15 Resend sender-domain recheck: currently linked Ali's Resend (1) returns aho-eg.com verified, sending enabled, DKIM/SPF records verified. Earlier wrong-account blocker superseded; no email sent and official external backend mail credentials remain unverified.
- [ ] Post-migration official service zones: production /customer/zones returns items=[] repeatedly; external backend owner must confirm open regions and restore/publish exact geometry before live address/quote/order testing.
- [x] Post-migration customer local integration URLs corrected for payment, prescription, Plus, coupon, tracking, cart, stores and main proxy; read-only authenticated checks pass in preview. Actual payment/attachment submission not performed; publishing remains required. Rider kit default is outside this customer-account task.
- [x] Nov 15 upload the inspected standalone customer source ZIP to the private GitHub repository zomordaz03-bot/AHO-cst without platform metadata or credentials; repository made private, 186 files verified on main.
- [x] Nov 15 (second request) connect Resend fresh in the new workspace; link confirmed, no email sent.
- [x] Nov 15 export standalone customer app source ZIP without platform metadata, dependencies, generated output or private credential files; revised iOS handover included, 75 tests pass and ZIP CRC/entries inspected. Source remains SDK52; native iOS build and device checks not performed.
- [x] Nov 15 link Resend fresh in the new workspace; connection tool confirmed success. Previous workspace connections are not valid here; external backend email settings were not changed.
- [x] Nov 8 recovery UI: visible Forgot password link, email-code/new-password/confirmation/resend/success states; official proxy destination corrected. Ten recovery/login tests pass. Browser live recovery request returns HTTP 200 with sent=true, expires=600s/resend=45s; mismatch, Arabic digits, simulated reset success and return-to-login verified. Professional HTML email and integration guide delivered in Files.
- [ ] Nov 8 live recovery completion: recipient must confirm email arrival and enter its code privately in the UI, change password, then test new/old password login; no live password changed by agent. Professional email template must be installed by official backend owner; its source/deployment are unavailable here.
- [x] Link requested Resend connection to this project; generated-app credential check returns HTTP 200 and aho-eg.com verified. Existing local email helper now uses connector gateway and verified-domain sender instead of onboarding sender. No email sent or OTP verification performed.
- [ ] Customer mobile OTP delivery through official external backend: recovery request now returns sent=true on Nov 8; mailbox arrival, registration delivery and native reset remain unverified. This project's connection does not configure www.aho-eg.com hosting.
- [x] Connect customer app to official production API and anonymous app-content contract (imageUrl/pricePiasters/oldPricePiasters/sortOrder); preserve fallback, full posters and store taps; gate launch ads after video once per opening at root; share CMS deals with full list and never add CMS IDs to cart. Refresh content every minute/on pull/reconnect; no invented CMS expiry countdown. 75 isolated mobile tests pass, modified screens syntax-bundle with asset loaders, actual official feed reads successfully with zero items, preview build OK. New APK/AAB and native display/tap/device checks not performed. Driver/backend administration remains out of scope.
- [x] Nov 7 legal update: official account-deletion destination added to mobile legal module and deletion confirmation, with link-opening error feedback; receipt brand corrected to All Home Orders. Nine focused mobile tests pass; edited screens pass esbuild syntax bundling, official deletion URL returns HTTP 200. No new APK/AAB generated and native tap/deletion flow not device-verified; earlier binaries do not contain these edits.
- [x] Nov 8 AAB 2.1.9 versionCode 20 (local build, SDK53 staging upgrade + mmkv 16KB link flag) in ZIP with only the AAB. Fixed home banner auto-rotate bug and type errors; 75 tests pass; bundletool, upload signature, all 64-bit libs 16KB aligned. Not device-verified.
- [x] Nov 7 version request: fresh AAB 2.1.9 versionCode 19, build 712f93ab-d1ba-4aa0-81c5-029328efcee2; native manifest and About screen updated. 68 tests pass, bundletool/signature/ZIP validation pass, all 46 64-bit libraries 16KB aligned. Original upload key retained. Internal testing only pending external backend geometry/session requirements and real-device verification.
- [x] Nov 7 deliver fresh customer AAB v2.1.8 versionCode 18 (SDK53 build e680ed2b-f0ad-4553-a989-a5f8bc68dcc8) in ZIP containing only AAB. 68 tests pass; bundletool validates, original upload signature verifies, all 46 64-bit libraries meet 16KB alignment, manifest/package and ZIP CRC checked. Not device-verified; release to internal testing only until external backend zone geometry and session lifetime requirements are resolved.
- [x] Nov 6 client changes: renew saved credentials before protected requests after days closed; preserve partial registration before OTP and retry without duplicate creation; remove broad coverage from web About; render dashboard polygons/explicit zone circles green and outside red, reject unsupported pins and refresh availability before save. 68 mobile tests pass; edited mobile screens bundle with esbuild. Physical-device/end-to-end checks unavailable; no new binary built.
- [ ] Nov 6 main backend: close all regions except requested Gamalia/Manzala, supply exact zone geometry (current live response has only centres/hub radii), enforce serviceability on address/quote/order including old addresses, extend safe refresh-token lifetime/rotation. Blocked by external backend ownership. Requirements recorded in AHO-Session-Service-Zones-Handover.md; new build must wait for geometry because new address saves fail closed without it.
- [x] Deliver current customer AAB v2.1.8 versionCode 17 in a ZIP containing only the AAB; fresh SDK53 native build abab2cf0-a10e-41ab-8dba-29dbcdb8a5be, 60 tests passed. Bundletool validation, genuine AAB structure, manifest and all 44 64-bit libraries' 16KB alignment passed. Re-signed with original upload key after remote key mismatch; certificate matches vc16 and jarsigner verifies. Physical-device verification unavailable; external dashboard content integration remains pending.
- [x] Keep customer login persistent with automatic foreground/resume/reconnect renewal and foreground-only maintenance; retain tokens on temporary failures and respect explicit logout/revocation; 11 session tests and all isolated mobile test files passed. Real-device check unavailable; previously delivered AAB does not include this change.
- [ ] Extend main backend refresh-token lifetime/rotation for long-lived customer sessions — blocked: auth owner is external AHO backend, its configuration and source are not available here; client cannot extend revoked/expired server credentials.
- [x] Fresh native customer AAB built locally (2.1.8, versionCode 13, com.mohamedessa.aho) with FCM/video modules; 44 tests passed, bundletool validation and upload certificate match v2.1.6 passed. No older native binary repackaging. Delivered as a local build, not Play-ready: 18 arm64 native libraries fail 16KB ELF alignment; requires a compatible native dependency/toolchain upgrade before Play submission. Real-device startup/push remain unverified.
- [x] Restrict web/mobile address governorates and areas to server-listed service zones; no national fallback or unavailable area choices; newly opened regions introduce their governorate automatically. 12 focused tests passed, web build OK. Native visual verification requires a fresh APK/device.

- [x] Restore the illustrated introduction with Next/Skip after the video cover; keep the removed legacy blue splash absent. Native display remains unverified until a fresh APK is available.

- [x] Replace customer launch animation with the uploaded four-second AHO video; locally bundled H.264 clip reduced to 226KB with matching native poster, root overlay, muted playback, completion fade, reduced-motion static alternative and timeout/error escape. Preserved onboarding/deep links and deferred location/permission prompts until completion. 39 tests pass; decoder and import checks pass. Native playback remains unverified (no native device); requires a fresh binary containing expo-video, not a repackaged APK. Browser codec playback was unavailable in the sandbox Chromium.

- [x] Order invoice fields: app already renders captain name, delivery date/time, tax, app commission and new-customer discount when the backend sends them; added `mobile/test/receipt-details.test.ts` locking the exact field names (rider.name, deliveredAt, tax/taxPercent, serviceFee|appFee|platformFee, newCustomerDiscount|firstOrderDiscount) — 39 mobile tests pass. Backend handover MD saved to Files (`AHO-Backend-Order-Invoice-Fields-2026-10-31.md`); the fields won't appear until the backend sends them.


- [x] Quick order (طلب سريع): new `mobile/app/quick-order.tsx` screen — review basket, edit quantities, confirm address, send immediately (delivery + cash, no payment/tip/notes steps) via the same server quote and `/customer/orders` endpoint; store cart bar split into a "طلب سريع ⚡" button (shows subtotal + delivery) and a "السلة" button. Prescription baskets are blocked from quick order and routed to normal checkout. 35 mobile tests pass (6 new), esbuild clean, web build OK. Native device check remains blocked: no emulator/device.


- [x] Deliver dated customer test APK v2.1.8 (2026-10-31) with the redesigned cancel dialog, live tracking map, richer receipt and flash-sale add-to-cart; current Hermes bundle + 25 assets repackaged on v2.1.7 native binaries (EAS monthly quota still blocks a fresh native build), zipalign and v2/v3 signature verified, manifest versionName patched to 2.1.8, 7 content checks passed. Real-phone launch and the cancel flow remain unverified; the previous build must be uninstalled first because this APK is signed with a different debug key.

- [x] Redesign the cancel-order dialog: reason chips became labelled selectable rows (icon + radio, AHO blue on selection), headed sheet with warning badge, full-width destructive confirm; elevated surfaces now tint with AHO blue instead of Paper's purple default. Reasons moved to `mobile/src/lib/cancel-reasons.ts` with a test that fails if any reason loses its English translation; duplicate `callBtn` style that shrank the full-screen "call the captain" button removed; mobile suite now runs with a bare `bun test` (29 pass). Real-phone visual check blocked: no native runtime/device.


- [x] Deliver dated customer test APK (2026-10-30) with current checkout, tracking, receipt, flash-sale addition and domain configuration; current Hermes bundle/assets repackaged on v2.1.6 native binaries because Expo monthly quota blocked a fresh native build. Upload-key signature and alignment verified, 28 isolated mobile tests passed. Real-phone launch, order flow and push notification delivery remain unverified; no captain UI added.

- [x] Deliver signed AAB v2.1.6 (versionCode 11) with latest back navigation, market, basket, password login and swipeable offers changes. Repackaged current Hermes code/assets onto v2.1.5 native binaries after EAS monthly quota blocked a fresh build; same upload certificate verified, bundletool validation/APK conversion passed, and 28 mobile tests passed individually. No native device verification available.

- [x] Audit mobile content screens and add missing visible back controls, including guest/loading/error states; shared safe navigation tests pass. Native device verification remains blocked by no device/runtime; changes require a new mobile build.

- [x] Apply shared reference grocery catalogue to all current/future markets on mobile and web; live web grocery tested at 320/390/768/1280 widths, search/sort/favorites/addition/reload retention passed; 13 regression tests passed. Native visual check remains blocked by no native runtime/device; mobile release requires a new build.

- [x] Improve mobile basket header/empty/full designs with back and notifications; fixed checkout footer and larger quantity controls. Native visual/device check remains blocked by no physical device or native runtime.
- [x] Immediate additions and unfinished basket persistence per store verified with 11 passing tests; cross-store addition no longer offers to discard previous baskets. Prescription photos remain memory-only.

- [x] Customer password logins (including first login) no longer request OTP on web/mobile; registration verification preserved; 6 focused tests pass and browser flow verified with mocked API. Live recovery remains blocked as noted below.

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
- [x] New AAB v2.1.4 (versionCode 9) — full native local build (adds camera/gallery for prescriptions), new icon, map pinch/zoom, bottom-bar fix
- [x] Forgot password screen: code to email/phone + new password
- [ ] Forgot password live — Nov 8 both official endpoints exist (validation HTTP 400), valid recovery returns HTTP 200 sent=true. Actual code receipt, password reset and new-password login await recipient verification; older missing-endpoint diagnosis is superseded.

- [x] ملف تسليم MD مجمّع للباك إند بتاريخ 2026-10-20، مع توثيق ربط الروشتات بالصيدلي وفصل المنفّذ عن المطلوب والتحقق.
- [x] استبدال قراءة AI باختيار/تصوير صورة مرفقة بسلة الصيدلية في الموقع والموبايل، وإيقاف إنشاء الطلب عند فشل رفعها.
- [ ] وصول الصورة مع الطلب للصيدلية — blocked: `/customer/prescriptions` returned 404; backend team must implement upload/order linkage, photo-only review/pricing and pharmacy view before end-to-end verification.
- [x] تحديث ملف التسليم إلى مراجعة يدوية للروشتات بدون AI، وتوضيح العقود والربط الناقص.

# Checkout fees & captain flow (2026-10-30)
- [x] Fees sheet (ⓘ) shows the real server quote for the current order: item count, products, delivery, tax, discount, total.
- [x] Captain notification + automatic order stages: already wired (server notifies captains; customer tracking listens live with 60s fallback).
- [ ] Full captain app with map — blocked: decide with user (rider/ is only a connection kit, needs its own app + Play listing).
- [ ] Sample captain account + live end-to-end order — blocked: captain accounts are created by the main server admin; a real order would charge a real store.

- [x] Nov 5 tester feedback: no false "session ended" on notifications/addresses, clearer AHO Plus, sample coupons removed, legal pages in-app, sections renamed (مطاعم/ماركت/صيدليات/كافيهات/أخرى) with HD square art, basket inside tabs with brand colours, Market/Pharmacy shortcuts filtered, full-square logo, profile name smaller, language picker simplified, full English dictionary rebuilt, dashboard (/admin) for home posters, launch ads, featured stores and flash deals. Needs new APK/AAB; native visuals unverified.
- [ ] First dashboard admin account — blocked: needs the staff email to grant the admin role.

## مهام جديدة (21 نوفمبر 2026)
- [x] ربط Resend من جديد بعد نقل المشروع لمساحة عمل جديدة (تم الربط)
- [x] تجهيز روابط المتاجر والمنتجات لمبرمج الباك إند (اتبعتت في الشات)
- [x] التأكد من ربط Resend على مساحة العمل الجديدة (تم الربط)
- [x] ربط Resend على مساحة العمل الجديدة (تم)
- [x] فصل العربي عن الإنجليزي بالكامل في تطبيق الموبايل (محتاج APK جديدة)

## Proxy request errors (22 November 2026)
- [x] Framework-level cancellations handled at both outer boundaries with JSON/no-store responses; 22 regression tests pass, browser probes return normal 401 JSON, onboarding renders and preview build OK. Signed-in retrieval remains unverified.
- [x] Protect both proxy paths against request/response interruptions and timeouts: 17 proxy/migration tests pass; browser probes return normal signed-out 401 JSON with no-store, preview build OK. Authenticated account retrieval was not tested; official backend credentials are unavailable for this request.

- [x] Reproduced cancelled proxy GETs causing framework eager-parser 500s. Raw proxy entry now bypasses parser: six isolated browser cancellations produce no new server errors; subsequent auth/cart reads return normal 401 JSON. Pharmacy page opens at user viewport without page errors; 24 regression tests and preview build pass. Signed-in cart permission remains an external backend rejection (preview logs 403).
