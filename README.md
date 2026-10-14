# AHO — All Home Orders

تطبيق طلبات وتوصيل يخدم محافظة الدقهلية (19 مركز). واجهة عربية RTL بالكامل.

## Stack

- React 19 + TypeScript
- TanStack Start / Router (file-based routing, SSR)
- TanStack Query (caching + retry)
- Tailwind CSS v4 (design tokens في `src/styles.css`)
- Vite 7

## Structure

```
src/
  routes/        صفحات التطبيق (file-based)
    _app.*       الصفحات المحمية (home, store, cart, checkout, orders, profile)
    api/proxy.$  طبقة تمرير للـ backend
  lib/           منطق العمل (api, auth, cart, promo, delivery, zones, images)
  components/    مكونات الواجهة المشتركة
```

## Environment

الـ upstream API معرّف في `src/routes/api/proxy.$.ts`:

```
https://aho-psi.vercel.app/api
```

## Scripts

```bash
bun install
bun run dev      # http://localhost:8080
bun run build
bun run lint
```

## Conventions

- كل الأسعار بالقروش (integer) وتُنسّق عبر `formatEGP` في `src/lib/format.ts`.
- لا ألوان مباشرة في المكونات — استخدم التوكنات (`var(--brand)`, `var(--brand-accent)`).
- أي طلب شبكة يمر عبر `api()` في `src/lib/api.ts` (يتولى التوكن والتجديد والأخطاء).

## Backend

متطلبات وملاحظات التكامل موجودة في وثيقة التسليم `AHO-Backend-Handover.md`.
