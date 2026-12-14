// Domain types matching the AHO backend

export type Role = "customer" | "store" | "rider" | "admin";

export interface Zone {
  _id: string;
  nameAr: string;
  nameEn?: string;
  governorateAr?: string;
  governorateId?: string;
  deliverable?: boolean;
  active?: boolean;
  boundary?: { type: "Polygon"; coordinates: number[][][] };
  radiusKm?: number;
  lat?: number;
  lng?: number;
}

export interface Address {
  _id: string;
  label?: string;
  line1: string;
  line2?: string;
  zoneId: string | Zone;
  lat?: number;
  lng?: number;
  isDefault?: boolean;
}

export interface User {
  id: string;
  _id?: string;
  phone: string;
  name: string | null;
  role: Role;
  addresses?: Address[];
  storeId?: string | null;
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
  deliveryFee: number; // piasters
  zoneId?: string | Zone;
  rating?: number;
  minOrder?: number;
  etaMinutes?: number;
  /** عنوان الفرع — يُعرض في خدمة الاستلام من المتجر. */
  address?: string;
  phone?: string;
  lat?: number;
  lng?: number;
  /** هل المتجر بيسمح بالاستلام الذاتي (افتراضيًا نعم). */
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
  price: number; // piasters
  image?: string;
  category: string;
  isAvailable: boolean;
  options?: ProductOption[];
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
}

export interface Order {
  _id: string;
  storeId: Store | string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  status: OrderStatus;
  notes?: string;
  createdAt: string;
  address?: Address;
  /** "pickup" = العميل هيستلم بنفسه من الفرع. */
  fulfillment?: "delivery" | "pickup";
  pickupCode?: string;
}
