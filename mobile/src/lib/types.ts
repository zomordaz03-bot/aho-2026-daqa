export type Role = "customer" | "store" | "rider" | "admin";

export interface Zone {
  _id: string;
  nameAr: string;
  nameEn?: string;
  lat?: number;
  lng?: number;
  governorateId?: string;
  governorateAr?: string;
  deliverable?: boolean;
  active?: boolean;
  /** Exact area geometry supplied by the main dashboard, never invented locally. */
  boundary?: { type: "Polygon"; coordinates: number[][][] };
  radiusKm?: number;
}

export interface Address {
  _id: string;
  label?: string;
  line1: string;
  line2?: string;
  zoneId: string | Zone;
  isDefault?: boolean;
  lat?: number;
  lng?: number;
}

export interface User {
  id: string;
  _id?: string;
  phone: string;
  name: string | null;
  email?: string;
  createdAt?: string;
  role: Role;
  addresses?: Address[];
}

export type StoreType = "restaurant" | "grocery" | "pharmacy" | "bakery" | "coffee" | "other";

export interface Store {
  _id: string;
  name: string;
  description?: string;
  type: StoreType;
  logo?: string;
  cover?: string;
  isOpen: boolean;
  deliveryFee: number;
  zoneId?: string | Zone;
  rating?: number;
  minOrder?: number;
  etaMinutes?: number;
  address?: string;
  phone?: string;
  lat?: number;
  lng?: number;
  /** Store accepts "استلم بنفسك" orders (switched per store on the server). */
  pickupEnabled?: boolean;
}

export interface ProductOptionChoice {
  label: string;
  extraPrice: number;
}
export interface ProductOption {
  title: string;
  required?: boolean;
  maxChoices?: number;
  choices: ProductOptionChoice[];
}

export interface Product {
  _id: string;
  name: string;
  description?: string;
  price: number;
  image?: string;
  category: string;
  isAvailable: boolean;
  options?: ProductOption[];
  /** Present on global search results so the product screen can load its store. */
  storeId?: string;
  storeName?: string;
}

export type OrderStatus =
  | "pending"
  | "accepted"
  | "preparing"
  | "ready"
  | "assigned"
  | "picked_up"
  | "on_the_way"
  | "arrived"
  | "delivered"
  | "cancelled";

export interface OrderItem {
  productId: string | Product;
  name: string;
  price: number;
  quantity: number;
  selectedOptions?: string[];
  /** Server line id used to resolve an unavailable item. */
  _id?: string;
  /** Server-owned: set when the courier reports the item missing and the customer decides. */
  availability?: "available" | "pending_customer" | "removed" | "replaced";
  replacementName?: string;
  /** Wallet refund for a paid order; "credited" only after the server books it. */
  refund?: { amount: number; status: "pending" | "credited" };
}

export interface Order {
  _id: string;
  storeId: Store | string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  discount?: number;
  tip?: number;
  total: number;
  status: OrderStatus;
  notes?: string;
  createdAt: string;
  address?: Address;
  paymentMethod?: "cash" | "wallet" | "card";
  fulfillment?: "delivery" | "pickup";
  /** Code the customer gives the cashier (server-issued when available). */
  pickupCode?: string;
  cancelReason?: string;
  cancelledAt?: string;
  deliveredAt?: string;
  /** Arrival time promised to the customer when the order was placed (ISO). Drives "في الموعد" and "وصل قبل الموعد". */
  promisedAt?: string;
  rider?: { name?: string; phone?: string; lat?: number; lng?: number };
  /** Live ETA in minutes, pushed by the backend when available. */
  etaMinutes?: number;
  /** Optional courier route polyline (ordered points from rider to customer). */
  route?: { lat: number; lng: number }[];
}

export interface WalletSummary {
  balance: number;
  currency?: string;
}

export interface WalletTransaction {
  _id: string;
  type: "topup" | "payment" | "refund";
  amount: number;
  status: "pending" | "success" | "failed";
  reference?: string;
  createdAt: string;
}

export interface Review {
  _id: string;
  orderId?: string;
  storeId?: string;
  userName?: string;
  rating: number; // 1..5
  comment?: string;
  riderRating?: number;
  createdAt: string;
}

export interface RatingSummary {
  average: number;
  count: number;
  /** Bucket counts keyed by star value ("1".."5"). */
  breakdown?: Record<string, number>;
}

export interface Category {
  id: string;
  name: string;
  nameEn?: string;
  emoji?: string;
  image?: string;
  type?: string;
  storeCount?: number;
}

export interface ReferralSummary {
  code: string;
  invited: number;
  rewarded: number;
  /** Piasters earned so far from referrals. */
  earned: number;
  rewardPerInvite?: number;
  shareUrl?: string;
}
