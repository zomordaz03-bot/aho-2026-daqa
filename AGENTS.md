<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Mobile app (mobile/) rules
- Maps use the built-in `TileMap` (raster tiles via the web maps proxy), never `react-native-maps` — the native SDK crashes Android without a Google Maps key.
- Icons import `MaterialCommunityIcons` from `@/components/Icon`, not `@expo/vector-icons` — it falls back to the natively embedded font so icons never render blank.
- Online order payments go through the website's `/api/payments/easykash` with the user's bearer token; the order is created with the same `paymentRef` first.
- Checkout quote is requested without the tip; `checkoutTotal()` adds the tip exactly once.
- Notification taps are de-duplicated across launches and queued routes expire; unknown payloads open home, never the inbox.
- Mobile self-pickup mirrors the website: `fulfillment: "pickup"` is sent on quote and order, and `checkoutTotal({ pickup: true })` drops delivery fee and tip; pickup code/ready time live in `mobile/src/lib/fulfillment.ts` — keeps both apps charging the same.
- Mobile AHO Pay top-up uses the website's EasyKash endpoint with `purpose: "wallet_topup"` and polls status — one payment gateway for web and app.
