import { zoneCoords } from "@/lib/zones";
// Server-side order tracking helpers: turns an order document into an
// ordered list of status events + a live ETA for the tracking endpoint.

export type TrackStatus =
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

export interface TrackEvent {
  status: TrackStatus;
  label: string;
  description: string;
  at: string | null;
  done: boolean;
  current: boolean;
}

const FLOW: TrackStatus[] = [
  "pending",
  "accepted",
  "preparing",
  "ready",
  "assigned",
  "picked_up",
  "on_the_way",
  "arrived",
  "delivered",
];

const LABELS: Record<TrackStatus, { label: string; description: string; offsetMin: number }> = {
  pending: {
    label: "تم استلام الطلب",
    description: "طلبك وصل للمتجر وبانتظار التأكيد",
    offsetMin: 0,
  },
  accepted: { label: "تم قبول الطلب", description: "المتجر أكد الطلب وبدأ التحضير", offsetMin: 3 },
  preparing: { label: "جاري التجهيز", description: "الطلب بيتجهز دلوقتي", offsetMin: 8 },
  ready: { label: "جاهز للاستلام", description: "الطلب جاهز وبانتظار المندوب", offsetMin: 20 },
  assigned: {
    label: "تم تعيين كابتن",
    description: "الكابتن في طريقه للمتجر لاستلام الطلب",
    offsetMin: 22,
  },
  picked_up: {
    label: "الكابتن استلم الطلب",
    description: "الكابتن استلم الطلب من المتجر",
    offsetMin: 26,
  },
  on_the_way: {
    label: "في الطريق إليك",
    description: "الكابتن في الطريق لعنوانك",
    offsetMin: 30,
  },
  arrived: {
    label: "الكابتن وصل",
    description: "الكابتن عند عنوانك، استعد لاستلام الطلب",
    offsetMin: 38,
  },
  delivered: { label: "تم التوصيل", description: "استمتع بطلبك من AHO", offsetMin: 40 },
  cancelled: { label: "تم الإلغاء", description: "تم إلغاء هذا الطلب", offsetMin: 0 },
};

export interface TrackingSource {
  _id?: string;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
  statusHistory?: Array<{ status?: string; at?: string; createdAt?: string }>;
  etaMinutes?: number;
  /** Live courier data pushed by the rider app through the backend. */
  rider?: RiderInfo;
  route?: RoutePoint[];
  /** Delivery address of the order (used as the map destination). */
  address?: { lat?: number; lng?: number; line1?: string; zoneId?: string; zone?: string } | null;
  destination?: RoutePoint | null;
  /** Pickup point (store). Accepts {lat,lng} or GeoJSON {location:{coordinates:[lng,lat]}}. */
  store?: unknown;
  origin?: unknown;
}

function normalizeAnyPoint(p: unknown): RoutePoint | null {
  if (!p || typeof p !== "object") return null;
  const o = p as Record<string, unknown>;
  const direct = normalizePoint(o as { lat?: number; lng?: number });
  if (direct) return direct;
  if (o.lng == null && o.lon != null) {
    const r = normalizePoint({ lat: Number(o.lat), lng: Number(o.lon) });
    if (r) return r;
  }
  const loc = (o.location ?? o.coordinates ?? o.geo) as unknown;
  if (Array.isArray(loc) && loc.length >= 2) return normalizePoint({ lng: Number(loc[0]), lat: Number(loc[1]) });
  if (loc && typeof loc === "object") return normalizeAnyPoint(loc);
  return null;
}


export interface RiderInfo {
  name?: string;
  phone?: string;
  lat?: number;
  lng?: number;
  /** اتجاه حركة الكابتن بالدرجات (من POST /rider/location). */
  heading?: number;
}

export interface RoutePoint {
  lat: number;
  lng: number;
}

export interface TrackingResult {
  orderId: string;
  status: TrackStatus;
  cancelled: boolean;
  delivered: boolean;
  progress: number;
  etaMinutes: number | null;
  etaAt: string | null;
  updatedAt: string;
  events: TrackEvent[];
  rider: RiderInfo | null;
  route: RoutePoint[];
  /** Where the courier is heading; null when the address has no coordinates. */
  destination: RoutePoint | null;
  /** Store / pickup point. */
  origin: RoutePoint | null;
}

function normalizeStatus(value: unknown): TrackStatus {
  let s = String(value || "pending")
    .toLowerCase()
    .replace(/[\s-]/g, "_");
  // الباك اند بيسمي حالة الوصول داخليًا arrived_customer.
  if (s === "arrived_customer" || s === "arrived_at_customer") s = "arrived";
  return (FLOW as string[]).includes(s) || s === "cancelled" ? (s as TrackStatus) : "pending";
}

/** Keeps only finite coordinates so the UI never renders a NaN marker. */
function normalizeRider(rider: RiderInfo | undefined): RiderInfo | null {
  if (!rider) return null;
  const out: RiderInfo = {};
  if (typeof rider.name === "string" && rider.name.trim()) out.name = rider.name.trim();
  if (typeof rider.phone === "string" && rider.phone.trim()) out.phone = rider.phone.trim();
  if (Number.isFinite(Number(rider.lat)) && Number.isFinite(Number(rider.lng))) {
    out.lat = Number(rider.lat);
    out.lng = Number(rider.lng);
  }
  if (Number.isFinite(Number(rider.heading))) out.heading = Number(rider.heading);
  return Object.keys(out).length ? out : null;
}

function normalizePoint(p: { lat?: number; lng?: number } | null | undefined): RoutePoint | null {
  const lat = Number(p?.lat);
  const lng = Number(p?.lng);
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
}

function normalizeRoute(route: RoutePoint[] | undefined): RoutePoint[] {
  if (!Array.isArray(route)) return [];
  const points = route
    .map((p) => ({ lat: Number(p?.lat), lng: Number(p?.lng) }))
    .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng));
  return points.length > 1 ? points : [];
}

export function buildTracking(order: TrackingSource, now = new Date()): TrackingResult {
  const status = normalizeStatus(order.status);
  const createdAt = order.createdAt ? new Date(order.createdAt) : now;
  const cancelled = status === "cancelled";

  const history = new Map<TrackStatus, string>();
  for (const entry of order.statusHistory ?? []) {
    const s = normalizeStatus(entry?.status);
    const at = entry?.at || entry?.createdAt;
    if (at && !history.has(s)) history.set(s, new Date(at).toISOString());
  }

  const currentIndex = cancelled ? -1 : FLOW.indexOf(status);

  const events: TrackEvent[] = FLOW.map((s, i) => {
    const meta = LABELS[s];
    const done = !cancelled && i <= currentIndex;
    const at =
      history.get(s) ??
      (done ? new Date(createdAt.getTime() + meta.offsetMin * 60_000).toISOString() : null);
    return {
      status: s,
      label: meta.label,
      description: meta.description,
      at,
      done,
      current: !cancelled && i === currentIndex,
    };
  });

  if (cancelled) {
    events.push({
      status: "cancelled",
      label: LABELS.cancelled.label,
      description: LABELS.cancelled.description,
      at: history.get("cancelled") ?? order.updatedAt ?? now.toISOString(),
      done: true,
      current: true,
    });
  }

  const delivered = status === "delivered";
  let etaMinutes: number | null = null;
  let etaAt: string | null = null;
  if (!cancelled && !delivered) {
    const target = new Date(
      createdAt.getTime() + (order.etaMinutes ?? LABELS.delivered.offsetMin) * 60_000,
    );
    etaAt = target.toISOString();
    etaMinutes = Math.max(1, Math.round((target.getTime() - now.getTime()) / 60_000));
  }

  return {
    orderId: String(order._id ?? ""),
    status,
    cancelled,
    delivered,
    progress: cancelled ? 0 : Math.round(((currentIndex + 1) / FLOW.length) * 100),
    etaMinutes,
    etaAt,
    updatedAt: order.updatedAt ?? now.toISOString(),
    events,
    rider: normalizeRider(order.rider),
    route: normalizeRoute(order.route),
    destination:
      normalizePoint(order.destination) ??
      normalizePoint(order.address) ??
      // آخر حل: مركز منطقة التشغيل علشان الخريطة تفضل تشتغل
      zoneCoords(order.address?.zoneId ?? order.address?.zone),
    origin: normalizeAnyPoint(order.origin) ?? normalizeAnyPoint(order.store),
  };
}
