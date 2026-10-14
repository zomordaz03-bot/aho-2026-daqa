# AHO Frontend – Backend Integration Handover
## وثيقة تسليم التكامل بين الواجهة والباك إند

**Project:** AHO (All Home Orders)  
**Frontend URL:** https://aho-2026-daqa.lovable.app  
**Backend Proxy Target:** https://aho-psi.vercel.app/api  
**Date:** July 2026  
**Version:** 1.0

---

## 1. Overview

The frontend is a React 19 + TanStack Start mobile-first PWA. All backend calls are routed through the same-origin proxy at `/api/proxy/*` which forwards to the upstream backend. The frontend expects a JSON API with the endpoints listed below.

Current status: the app is functional, but several features rely on client-side fallbacks. The backend items in section 5 are required to move those fallbacks to the server.

---

## 2. Authentication & Session

The frontend uses **JWT access tokens** stored in `localStorage` plus `refreshToken` rotation. The token is sent as `Authorization: Bearer <accessToken>` on every request.

### 2.1 Endpoints

| Method | Path | Status | Body | Response | Notes |
|--------|------|--------|------|----------|-------|
| POST | `/auth/request-otp` | Required | `{ phone: string }` | `{ message?: string, otp?: string }` | Returns OTP for testing. In production it should be sent via SMS only. |
| POST | `/auth/verify-otp` | Required | `{ phone: string, code: string, client: "mobile" }` | `{ user: User, accessToken: string, refreshToken: string }` | Creates/returns user and tokens. |
| POST | `/auth/refresh` | Required | `{ refreshToken: string }` | `{ accessToken: string, refreshToken?: string }` | Rotates access token. |
| POST | `/auth/logout` | Required | — | `{ ok: true }` | Invalidates tokens server-side. |
| GET | `/auth/me` | Required | — | `User` | Returns current user profile. |

### 2.2 User Model

```json
{
  "id": "string",
  "phone": "string",
  "name": "string | null",
  "role": "customer | store | rider | admin",
  "addresses": [Address],
  "storeId": "string | null"
}
```

---

## 3. Customer Endpoints

### 3.1 Profile & Addresses

| Method | Path | Status | Body | Response | Notes |
|--------|------|--------|------|----------|-------|
| PATCH | `/customer/profile` | Required | `{ name: string }` | `User` | Update profile name. |
| GET | `/customer/zones` | Required | — | `Zone[]` | List all delivery zones. |
| GET | `/customer/addresses` | Required | — | `Address[]` | Returned inside `GET /auth/me` as well. |
| POST | `/customer/addresses` | Required | `{ label, line1, line2, zoneId }` | `Address` | Create new address. |
| DELETE | `/customer/addresses/:id` | Required | — | `{ ok: true }` | Delete address. |
| POST | `/customer/addresses/:id/default` | Required | — | `Address` | Set default address. |

### 3.2 Address Model

```json
{
  "_id": "string",
  "label": "string",
  "line1": "string",
  "line2": "string",
  "zoneId": "string | Zone",
  "isDefault": true
}
```

**Important:** populate `zoneId` with `{ _id, nameAr, nameEn }` wherever possible. The frontend relies on `zoneId.nameAr` for display.

### 3.3 Zone Model

```json
{
  "_id": "string",
  "nameAr": "string",
  "nameEn": "string"
}
```

Current zones must cover Dakahlia Governorate: المنصورة، طلخا، ميت غمر، دكرنس، أجا، السنبلاوين، بلقاس، شربين، المنزلة، منية النصر، تمي الأمديد، الجمالية، بني عبيد، محلة دمنة، ميت سلسيل، جمصة، نبروه، المطرية، الكردي.

---

## 4. Stores & Menu

### 4.1 Endpoints

| Method | Path | Status | Query / Body | Response | Notes |
|--------|------|--------|--------------|----------|-------|
| GET | `/customer/stores` | Required | `zoneId`, `type`, `q`, `category` | `Store[]` | List stores with optional filters. |
| GET | `/customer/stores/:id` | Required | — | `{ store: Store, menu: Record<string, Product[]> }` | Store detail + grouped menu. |

### 4.2 Store Model

```json
{
  "_id": "string",
  "name": "string",
  "description": "string",
  "type": "restaurant | grocery | pharmacy | bakery | coffee | other",
  "logo": "string",
  "cover": "string",
  "isOpen": true,
  "deliveryFee": 2500,
  "minOrder": 5000,
  "etaMinutes": 35,
  "rating": 4.5,
  "zoneId": "string | Zone"
}
```

All monetary values are in **piasters** (integer). `deliveryFee`, `minOrder`, `etaMinutes`, and `rating` are required for the store card and store header.

### 4.3 Product Model

```json
{
  "_id": "string",
  "name": "string",
  "description": "string",
  "price": 8500,
  "image": "string",
  "category": "string",
  "isAvailable": true,
  "calories": 450,
  "options": [
    {
      "title": "اختيار الحجم",
      "required": true,
      "maxChoices": 1,
      "choices": [
        { "label": "كبير", "extraPrice": 2000 }
      ]
    }
  ]
}
```

`calories` is currently optional but requested to be added. `options` is optional. If a product has `required` options, the frontend opens the full customization sheet instead of quick-adding.

---

## 5. Required Backend Changes

The following are needed to stop relying on client-side fallbacks and to improve performance.

### 5.1 Store Search (`q`)

`GET /customer/stores` must accept `q` query parameter and return stores matching the search term in `name` or `description`.

```
GET /customer/stores?zoneId=...&type=restaurant&q=برجر
```

**Fallback behavior:** if the backend ignores `q`, the frontend filters results locally. Server-side search is preferred for large catalogs.

### 5.2 Store Category Filter (`category`)

`GET /customer/stores` must accept `category` query parameter to filter by food category.

```
GET /customer/stores?zoneId=...&category=burger
```

Supported categories in the frontend: `burger`, `pizza`, `chicken`, `grill`, `sweets`, `coffee`, `juice`, `healthy`.

**Fallback behavior:** if the backend ignores `category`, the frontend filters by name/description matching the category label. This is inaccurate and should be server-side.

### 5.3 Product Calories

Add a `calories: number` field to the Product model. The frontend will display it in the product card and store detail modal once available.

### 5.4 Populate `zoneId` on Store

Ensure `GET /customer/stores/:id` returns `zoneId` as a populated object with `nameAr`, or the frontend will show the zone as undefined.

### 5.5 Order Placement Response

`POST /customer/orders` must accept:

```json
{
  "storeId": "string",
  "addressId": "string",
  "notes": "string",
  "couponCode": "string",
  "items": [
    {
      "productId": "string",
      "quantity": 2,
      "selectedOptions": ["label1", "label2"]
    }
  ]
}
```

And return the created order.

---

## 6. Recommended Improvements

These are not blockers but will improve the product experience.

### 6.1 Coupon Validation Endpoint

The frontend currently validates coupons locally (`AHO10`, `AHO25`, `WELCOME`, `FREEDELIVERY`). Move this to the backend:

```
POST /customer/coupons/validate
{ code: "AHO10", subtotal: 25000 }
→ { ok: true, percent: 10, amount: 0, freeDelivery: false, minSubtotal: 0 }
```

### 6.2 Cart Persistence

The cart is currently stored in `localStorage` so it survives logout/re-login. A backend cart endpoint would allow multi-device sync:

```
GET  /customer/cart
PUT  /customer/cart
DELETE /customer/cart
```

### 6.3 Order Tracking / Real-time Updates

Add WebSocket or SSE for order status updates, or ensure `GET /customer/orders` returns the latest status. The frontend currently polls every 15 seconds.

### 6.4 Image Upload & CDN

Ensure `Store.logo`, `Store.cover`, and `Product.image` return absolute URLs. The frontend falls back to Unsplash images when images are missing, but real store/product images should come from the backend.

---

## 7. Existing Frontend Behavior to Preserve

- All prices are integers in **piasters** (1 EGP = 100 piasters).
- The frontend computes VAT as 14% of the delivery fee and applies it only on the frontend.
- Delivery fee/ETA estimation is currently frontend-side based on store zone vs. address zone. The backend can optionally provide accurate values per zone.
- The app is RTL Arabic; error messages should be in Arabic where possible.

---

## 8. Testing Checklist

After implementing the backend changes, verify:

- [ ] Login OTP flow works end-to-end.
- [ ] Token refresh works after access token expiry.
- [ ] Store list loads with filters (`type`, `q`, `category`).
- [ ] Store search returns relevant results.
- [ ] Store detail page loads menu grouped by category.
- [ ] Adding address and selecting zone works.
- [ ] Order placement succeeds and returns a valid order.
- [ ] Orders page polls and displays the latest order status.

---

## 9. Contact

For questions about request/response shapes or field semantics, refer to the frontend source files:

- `src/lib/types.ts` — domain models
- `src/lib/api.ts` — client wrapper and token handling
- `src/routes/_app.home.tsx` — store listing and filters
- `src/routes/_app.store.$id.tsx` — store menu and product detail
- `src/routes/_app.checkout.tsx` — order placement
- `src/routes/_app.profile.tsx` — addresses and profile
