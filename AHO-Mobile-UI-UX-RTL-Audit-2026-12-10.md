# AHO customer app: UI, UX and RTL audit (2026-12-10)

Scope: the customer app in `mobile/`. Branch `fix/launch-test-fixes` at `5f53e5d`.

Method: a code review against the Expo `building-native-ui` guidelines (expo/skills on GitHub), Apple HIG, Material 3 and WCAG 2.2 AA, plus a scan of every screen for direction, colour, accessibility and consistency patterns. Tabs, Home, Store, Basket, Checkout, Settings and Login were read in full. The other screens were checked with the pattern scans only. **Nothing here was tested on a device.** Items marked *(verify on device)* still need a check on a real phone.

Priority: **P0** is broken for real users. **P1** is a visible bug or a clear UX problem. **P2** is polish or a consistency or code-health issue.

---

## 1. RTL and language: the root problems

### P0-1: Fresh installs show the first session left-to-right (iOS only) — FIXED
- `applyDirection()` calls `I18nManager.forceRTL(true)` (`mobile/src/lib/prefs.ts:35-45`). That setting only applies after the app restarts. The `changed` value it returns is ignored in `mobile/app/_layout.tsx:101`, and nothing reloads the app.
- `app.json` / `app.config.ts` have no `expo.extra.supportsRTL` / `forcesRTL` setting, so the native side is never set to RTL before the JS runs.
- Result: on a phone set to English or French, the first launch (onboarding, login, the first order) renders mirrored. Every hard-coded `left`/`right` style then points the wrong way. It fixes itself after the app is killed and reopened.
- Correction: Android was already covered. `plugins/withFixedDirection.js` forces RTL in `MainApplication.onCreate`. Only iOS was affected.
- **Fixed:** the same plugin now also patches the iOS `AppDelegate` (`RCTI18nUtil allowRTL/forceRTL` before React Native starts), with a test in `test/fixed-direction.test.ts`. This is a native change, so it ships with the next store build, not an OTA update.

### P0-2: English mode is still laid out right-to-left — FIXED (real LTR, see §8)
- `usePrefs()` always returns `isRTL: true` (`prefs.ts:56`), and `setLanguage` never changes direction. Selecting English translates the text but leaves the layout mirrored. Back arrows, chevrons, tab order, number and price placement and text alignment all stay Arabic-style.
- Only 6 files use the helper `textStartAlign(language)`. **17 files** hard-code `textAlign: "left"`, which is correct for Arabic only and right-aligns English text.
- `BackButton.tsx:13` switches its arrow by language, but **15 screens** draw their own `Appbar.Action icon="arrow-right"` (settings, support, referral, coupons, contact, partner, about, categories, favorites, restaurants, web, group-order, group/[id], address-form, notification-settings). The back arrow therefore points different ways on different screens in English.
- Decision needed: either (a) make English truly LTR (persist the direction per language and reload on change), or (b) keep RTL and say so in the UI. Leaving it half-done is the worst option.

### P1-3: `textAlign: "right"` shows on the **left** under RTL
React Native swaps left and right in RTL (`doLeftAndRightSwapInRTL` defaults to `true`). So `"right"` means *end*, which is visual left in Arabic. These places are misaligned today:
| File | What breaks |
|---|---|
| `app/aho-plus.tsx` (6 places: 105, 119, 120, 131, 170, 173) | Whole AHO Plus page: titles, benefits and price align left |
| `app/checkout.tsx:685-686` | Notes textarea and inputs type from the left |
| `app/store/[id].tsx` (search `TextInput`) | Store search types from the left |
| `app/(auth)/login.tsx` (5), `app/(auth)/register.tsx:79-80` | Register title and subtitle align left |
| `app/(tabs)/profile.tsx` (2), `app/(tabs)/wallet.tsx`, `app/(tabs)/basket.tsx` | Mixed alignment within the same screen |
| `src/components/AppDialog.tsx` (2), `AuthUI.tsx`, `LoginFx.tsx` | Dialog body and auth fields |

Fix: one rule. Use `textStartAlign(language)` everywhere (or `writingDirection`). Add a lint rule that bans the literal `"left"`/`"right"` values for `textAlign`.

### P1-4: `row-reverse` cancels RTL on the auth screens
Under native RTL, `row-reverse` produces left-to-right order.
- `login.tsx:147` (`field`): the email and lock icons appear on the **left** and the eye toggle on the right. This is reversed for Arabic.
- `register.tsx:78` (header) and `:81`: "عندك حساب؟ سجّل دخول" reads backwards, with the link before the question.
- `AuthUI.tsx:99`, `LoginFx.tsx:252`, and the login submit button `contentStyle.flexDirection: "row-reverse"`.
- Fix: use `"row"` and let Yoga mirror the layout.

### P1-5: The login back button is on the opposite side to every other screen
`login.tsx:136`: `right: 16` becomes visual **left** in RTL, while every other screen puts back at the start (right). Use `start: 16`.

### P2-6: Mixed numerals
Prices use Arabic-Indic digits (`formatEGP`, `arabicDigits`). Product counts (`store/[id].tsx`: `{visible.length} منتج`), the store rating pill (`ratingValue.toFixed(1)`), quantity steppers and the basket count use Latin digits, so the same screen shows `١٢٫٥٠ ج.م` next to `12 منتج`. Pick one style and apply it everywhere. Latin digits in Arabic UI are common in Egypt and simpler, but be consistent.

### P2-7: Tab order
`visibleTabs = ["profile","wallet","home","basket","orders"]` puts **Account** on the start edge, which is the first thing an Arabic reader sees. Most Arabic delivery apps put Home first (right), then Orders, then Basket, and Account last. With Home centred, the order is a product decision, but Account first is unusual.

---

## 2. Functional bugs found in UI code

| # | Pri | Where | Bug | Effect on the user |
|---|---|---|---|---|
| B1 | P0 ✅ fixed | `app/store/[id].tsx` `quickAdd` | No `store.isOpen` check. The product sheet blocks closed stores, but the quick "+" on a product card does not. | User adds items from a closed store and is sent to the cart. They only find out at checkout. |
| B2 | P1 | `app/store/[id].tsx` `quickAdd` / sheet `onAdd` | Restaurants and pharmacies `router.push("/cart")` after **every** add. | User can't add several items. Every tap opens the cart, then they go back, then tap again. |
| B3 | P1 | `app/store/[id].tsx` `forThisStore = cartState.storeId === store._id` | Uses the *active* basket only (`useCart()`). | Revisit store A after adding in store B: A's basket bar is hidden even though A has items. |
| B4 | P1 | `app/(tabs)/home.tsx:276` `outOfArea = !activeFilter` | Any empty list with no filters shows "لسه مش بنوصّل لمنطقتك". | An API hiccup, an empty zone or a guest user is told "we don't deliver to you", with a "pick up from branch" hint and no branches listed. Base this on real zone coverage. |
| B5 | P1 | `app/(tabs)/basket.tsx:45` | The coupon resets only when the store changes. Changing quantities keeps the old discount. | The basket summary shows a stale discount. Checkout re-quotes, so the price "jumps". Re-validate on subtotal change. |
| B6 | P1 | `app/checkout.tsx:96-100` | Fallback total uses local `delivery`, not `quoteDelivery`. `quoteTax` is computed but never added in the fallback path. | When the quote is still loading or fails, the shown total is wrong. |
| B7 | P1 | Store, Basket, Checkout | `minOrder` is shown but never checked on the client. There's no "add X more" hint and no early block. | The user learns about the minimum only from a server error at checkout. |
| B8 | P2 | `app/store/[id].tsx` quick-order bar | Shows `subtotal + store.deliveryFee` with "يُرسل فورًا · كاش". It doesn't go through the quote. | The quick-order price can differ from the price actually charged. |
| B9 | P2 | `app/checkout.tsx:104`, store `etaMinutes \|\| 30` | ETA is invented (`25 + 3×items`, or 30). | Shows a promise the backend never made. Hide it or label it as an estimate. |
| B10 | P2 | Product sheet qty stepper | No upper limit and no stock cap. | Lets the user order 999 items, which the server then rejects. |
| B11 | P2 | `mobile/src/lib/en-dict.ts:44` and `:469` | Duplicate key `"المتجر"` (TS1117). | Harmless now, but it breaks `tsc` and hides the next real duplicate. |
| B12 | P2 | `src/components/AddressSearch.tsx:12`, `TileMap.tsx:216` | Type errors. | `tsc` fails. Also, `tsconfig` includes `test/` (no `bun:test` types) and `../rider` files, so a clean type check is impossible. There is no `typecheck` script. |

---

## 3. UX and UI issues by screen

### Home (`app/(tabs)/home.tsx`)
- **P1** The filter row mixes 92×92 image tiles (`MAIN_SECTIONS`) with small pill chips ("الكل", "المفتوح فقط") in one horizontal scroll. Two visual languages sit in one row, and "الكل" duplicates tapping a selected tile again.
- **P1** The "المفتوح فقط" chip is active with **white text on `#FF9500`**: contrast ≈ 2.2:1, which fails WCAG AA (needs 4.5:1). Use `ACCENT_ON` (`#172033`). Its icon `tune-variant` means "settings/filters", not "open now". Use `clock-check-outline` or `store-clock`.
- **P2** The collapsing header's `paddingTop` comes from `onLayout` (`topH` starts at 0). The list renders under the header for one frame and then jumps.
- **P2** Dead code: `SquareButton`, `HeroCarousel`, `Chip.emoji`, and the styles `hero*`, `cat*`, `square`, `badge`. Delete it to stop confusion.
- **P2** The greeting uses the 👋 emoji. Your own comment says emoji flicker on some Android phones. The same applies to 🏠 on the order screen and the ✅ toasts in Settings.
- **P2** The results counter shows "(...)" while loading. A skeleton would look better.

### Store (`app/store/[id].tsx`)
- **P1** Sort is a single button that **cycles** through 4 orders on each tap, with no menu. Users can't see the options or jump to one. Use a bottom sheet or menu.
- **P1** The loading skeleton is static grey boxes with no shimmer. It looks frozen on slow networks.
- **P2** Dark mode is broken here: the open/closed pills (`#D1FAE5`/`#FEE2E2`), the heart (`#0F172A`), the rating pill and the overlay text are hard-coded. `semanticColors(dark)` already exists in `design-tokens.ts`; use it.
- **P2** The product sheet is a custom `Modal`. The Expo guideline is a native `formSheet` route (`presentation: "formSheet"`, detents, grabber). That gives swipe-to-dismiss, keyboard handling and back-gesture behaviour for free.

### Basket (`app/(tabs)/basket.tsx`)
- **P1** The delete icon is 18 px with `hitSlop` 8, a ~34 px target. It's below 44 and sits right next to the item name. Easy to hit by mistake, with no undo.
- **P2** "عنوان جديد" and "edit" on an address go to the `/addresses` list. Checkout goes straight to `/address-form`. Two different paths for the same action.
- **P2** The multi-store explainer is a long paragraph. Turn it into a one-line banner with a "كيف يعمل؟" link.

### Checkout (`app/checkout.tsx`)
- **P1** The `blockReason` text sits above the button, centred and small (12 px, `onSurfaceVariant`). It reads like a footnote, not as the reason the button is disabled. Put it next to the section that needs fixing (address, payment), in an error colour.
- **P2** The screen is 700 lines with many inline styles and `textAlign: "left"` (see §1). Split it into sections/components.

### Settings (`app/settings.tsx`)
- **P1** The language switch gives no hint that the layout stays RTL in English (see P0-2).
- **P2** The default theme is `"light"` (`prefs.ts:21`), not "system". The dark theme exists but many screens hard-code colours (147 hex literals, 84 `#fff`/`"white"`). Either finish dark mode or hide the option until it's done.

### Auth (`app/(auth)/*`)
- **P1** RTL problems listed in P1-3, P1-4 and P1-5.
- **P2** The logo uses `height: "180%"` inside its box (`login.tsx`). It's a sizing hack that clips differently by screen size *(verify on device)*.

---

## 4. Consistency and design system

- **P1** The project rule "Inner mobile screens share BrandAppbar" isn't followed. **13 screens** have no `BrandAppbar`: `checkout`, `store/[id]`, `order/[id]`, `receipt/[id]`, `payment`, `quick-order`, `aho-plus`, `flash-sale`, `cart`, `privacy`, `terms`, `order-success`, `onboarding`. Some of these (store cover, onboarding) are deliberate. Checkout, payment, quick-order, privacy and terms should match.
- **P1** The project rule "Mobile back controls use the shared BackButton" isn't followed on 15 screens (list in P0-2). They also skip `goBackSafely`, so deep links can leave users stranded.
- **P2** Native `Alert.alert` in `PrescriptionScan.tsx:19,35` instead of the shared `AppDialog`. It looks different from every other confirmation.
- **P2** Two shadow systems: `shadow.card` (theme.ts) and `elevation.card` (design-tokens.ts), with 21 raw `elevation:` values. Use one token set. The Expo guideline is CSS `boxShadow`.
- **P2** Radii drift: tokens say 12/16/24, but screens use 8, 18, 20 and 28 inline (`basket` checkout button 8, store bars 18, sheet 28).

## 5. Accessibility
- **P1** Files with `Pressable`s that have no `accessibilityLabel`: `order-success`, `payment`, `aho-plus`, `addresses`, `(tabs)/orders`, `AppDialog`, `AuthUI`, `LastLook`, `home/HomeStrips`, `PressableScale`.
- **P1** The contrast failure on the orange `ACCENT` with white text (home chip). Check everywhere `ACCENT` is used as a background with `#fff`.
- **P2** 7 texts are 9–10 px (tab badge, map attribution, home badge). The minimum readable size for Cairo is about 11–12.
- **P2** The `Pill` and `outlineBtn` in Store are about 36 px tall. Raise them to the 44 `TAP_TARGET`.

## 6. Code health that affects UI
- **P1** All translation **and** all fonts go through a monkeypatch on `Text.render` / `TextInput.render` (`src/lib/translate.ts`). It works on RN 0.76 (`forwardRef`). On React 19 / newer RN, `Text` has no `.render`, so the patch silently does nothing: Cairo and English both disappear with no error. Add a startup assertion and a test that fails if the patch didn't install.
- **P2** Expo SDK 52 / RN 0.76 is several SDKs behind. Plan the upgrade together with the `Text` patch risk above.
- **P2** `bun test`: 268 pass. One unhandled error, `Cannot find package 'expo-constants'` from `rider/src/lib/api.ts`. A customer test imports rider code, and the rider app's packages aren't installed here.

---

## 7. Checked on the simulator (2026-12-10)

Run on an iPhone 17 Pro simulator (iOS 26.2), driven with AXe 2.2: taps, swipes, accessibility-tree dumps and screenshots. The debug build used the live backend and a logged-in account. **No order was placed.** Screenshots are in `AHO-Mobile-Audit-Screenshots-2026-12-10/`. They show the test account's name and saved address, so don't share them outside the team.

### New issues found only on the device
| # | Pri | Screen | What happened | Screenshot |
|---|---|---|---|---|
| D1 | P0 ✅ fixed | Home | At launch the address bar is hidden above the screen (accessibility frame y = −106). The search box sits under the status bar and Dynamic Island, and there's an empty band about 120 pt tall above the categories. Scrolling and pulling down didn't restore it. Later visits to Home showed it correctly, so it depends on state. The likely cause is `Animated.diffClamp` on iOS bounce/inset offsets (`home.tsx` collapsing header). | 01, 02 |
| D2 | P0 ✅ fixed | Basket → Checkout | **Different price on each screen.** Basket and the store's quick-order bar show delivery ٤٫٠٠ and a total of **٢٦٫٠٠**. The checkout server quote shows delivery ٠٫٠٠, an offer discount of -١٫١٠ and a total of **٢٠٫٩٠**. The basket never shows the server price. (Confirms B6/B8 and makes them worse.) | 05, 06, 08 |
| D3 | P1 | Checkout | No top safe area once you scroll: section titles and cards pass under the clock and Dynamic Island. | 07, 08 |
| D4 | P1 | Store (grocery) | "أضف للسلة" gives no feedback on the card. It stays the same, with no quantity stepper or count. Only the bottom bars change. | 04 |
| D5 | P1 | Basket, dark mode | Brand-blue text `#003CDD` on the near-black background: the item price, "عنوان جديد" and the delivery fee are close to unreadable. | 12 |
| D6 | P1 | All (VoiceOver) | Icon-font glyphs leak into accessibility labels: the store search button's label is only `\U000f0349`, and "تصفية" is read with a glyph first. The Settings language and theme options are plain elements with no radio role or selected state. | n/a (accessibility tree) |
| D7 | P1 | English mode | The layout stays RTL as predicted in P0-2: English titles are right-aligned, the back arrow sits on the right pointing right, categories run right to left, and the "Continue order" chevron points left. | 10, 11 |
| D8 | P2 | Basket | The fixed bottom area (store total, checkout button and tab bar) takes about 35% of the screen height, and the blue panel shows behind and around the floating tab bar. | 05 |
| D9 | P2 | Basket / Checkout | Mapbox addresses come back in Latin script ("2L, Hassn Tobar Street, Al Manzalah…") inside Arabic UI. In the basket they're truncated from the wrong end ("…الـ"). | 05, 06 |
| D10 | P2 | Store, Home | Image placeholders take up most of each card: store cards are mostly a flat green block with a cart icon, product cards are about 60% empty image box, and the basket thumbnail is a blank grey square. Every grocery category uses the same basket icon. The sticky header cuts the category icons in half while scrolling. | 01, 03, 04, 05 |
| D11 | P2 | Several | The mixed numerals predicted in P2-6 are visible: "4 منتج", "1 قطعة", "20 دقيقة" and "1 كيلو" in Latin digits next to Arabic-Indic prices. | 03, 05, 08 |
| D13 | P1 | Home | When the header collapses mid-scroll, the search box slides under the status bar and Dynamic Island. It should stop below the top safe area. | 15 |
| D12 | P2 | Checkout | The tip chips wrap, so "مبلغ آخر" sits alone on a second row. | 08 |

### Code findings confirmed on the device
P0-2 / D7 (English stays RTL), P2-6 / D11 (numerals), B6/B8 / D2 (totals), and the basket thumbnail and hard-coded dark-mode colours (D5, D10).

### Not reproduced here
- **P0-1** (LTR first session on non-Arabic phones) needs a fresh install on a phone set to English. It wasn't tested, so the existing app data wasn't wiped.
- **B1/B2** (closed-store quick add; restaurants opening the cart after each add): the only store open in this zone was a grocery, which doesn't open the cart after each add.

## 8. Fix log (2026-12-10; B1, D1, D2, P0-1 committed in e9a9e94)
- **B1** `app/store/[id].tsx`: `quickAdd` refuses closed stores, and the default product card shows a disabled "المتجر مغلق" button. (Grocery and kiosk layouts already did this.)
- **D1** `app/(tabs)/home.tsx`: negative iOS scroll offsets are clamped before `Animated.diffClamp`. Checked on the simulator: header correct at launch, after pull-to-refresh, and it collapses and returns while scrolling (screenshot 13).
- **D2** new `src/lib/order-quote.ts`: one server-quote query and `useBasketQuote()` hook shared by checkout, the basket and the store bar, so all three show the same cached server price. Checkout's fallback total now uses the quoted delivery fee. Checked: basket shows ٢٠٫٩٠ / delivery ٠٫٠٠, matching checkout (screenshot 14). The per-store tabs in a multi-store basket still show a local estimate.
- **P0-1** iOS RTL on first launch: see §1. Unit-tested. Needs a native build plus a fresh install on an English-language phone to confirm.
- Tests: 269 pass. The one failure is the same pre-existing error (rider app packages not installed). No new type errors.
- **P0-2 / D7, P1-3, P1-4, P1-5** real English LTR:
  - `prefs.ts`: Arabic persists RTL and English persists LTR (`allowRTL` and `forceRTL` both false, so an Arabic phone locale cannot keep English mirrored). `setLanguage` returns whether a reload is needed, and `usePrefs().isRTL` follows the language.
  - New `src/lib/direction.ts`: settings reloads the app on a direction change (`Updates.reloadAsync`, with the dev reload as fallback). At startup, a mismatch (for example, an upgrade from the always-RTL app) reloads once, with a 60 s guard against loops. `dirIcon()` mirrors arrows and chevrons in LTR.
  - `withFixedDirection` (Android and iOS) now seeds RTL only when no direction has been saved, so English survives cold starts. It also removes the old always-RTL block from native projects patched earlier.
  - Sweep: 15 hand-made back actions plus every chevron and forward arrow use `dirIcon`. All `textAlign: "right"` uses that meant "start" now use `"left"` (which is start in both directions); the profile info value deliberately stays at the end. `row-reverse` is removed from the auth fields and from register; the login submit keeps it so its arrow trails. The login back button uses `start`. AppDialog no longer forces `writingDirection: "rtl"`. The tab bar is a plain `row`: Profile is at the start and Home stays in the middle.
  - Tests: 270 pass, with the same pre-existing rider error.

## 9. Suggested order of work
1. D2 one price everywhere (basket and quick-order bar use the server quote). D1 home header stuck collapsed. P0-1 native RTL config and reload on first launch.
2. B1 closed-store quick add. B2 stop jumping to the cart after each add. B3 basket bar per store.
3. Decide P0-2 (real LTR for English, or RTL-only), then fix §1 alignment with one helper and a lint rule.
4. B4–B7 money and coverage messaging: coupon re-validation, fallback total, min order, "out of area".
5. Shared `BrandAppbar` and `BackButton` everywhere. Contrast and touch targets.
6. Dark mode: finish it or hide it. Clean up the design tokens.
