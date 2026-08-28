/** Domain types for the rider app — mirrors the customer contract. */

export type RiderOrderStatus =
  | "pending"
  | "accepted"
  | "preparing"
  | "ready"
  | "assigned"
  | "picked_up"
  | "on_the_way"
  | "delivered"
  | "cancelled";

export interface LatLng {
  lat: number;
  lng: number;
}

export interface RiderProfile {
  id: string;
  name: string;
  phone: string;
  role: "rider";
  isOnline?: boolean;
  rating?: number;
  vehicle?: string;
  zoneId?: string;
}

export interface RiderOrderItem {
  name: string;
  quantity: number;
  price: number;
  selectedOptions?: string[];
}

export interface RiderOrder {
  _id: string;
  code?: string;
  status: RiderOrderStatus;
  createdAt: string;
  etaMinutes?: number;
  total: number;
  deliveryFee: number;
  paymentMethod?: "cash" | "wallet" | "card";
  earnings?: number;
  distanceKm?: number;
  notes?: string;
  items: RiderOrderItem[];
  store: { _id: string; name: string; phone?: string; address?: string } & Partial<LatLng>;
  customer: { name?: string; phone?: string; address?: string } & Partial<LatLng>;
  route?: LatLng[];
}

export interface EarningsSummary {
  today: number;
  week: number;
  month: number;
  deliveries: number;
  pendingPayout: number;
  currency?: string;
}
