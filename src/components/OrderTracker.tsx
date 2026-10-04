import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getAccessToken } from "@/lib/api";
import { notifyOrderStatus } from "@/lib/order-notify";
import { Bike, Check, Clock, Loader2, MapPin, Navigation, Phone, Store, XCircle } from "lucide-react";
import { LiveMap } from "@/components/LiveMap";
import { fetchDirections, type LatLng } from "@/lib/maps";
import { useOrderStream } from "@/lib/order-stream";


interface TrackEvent {
  status: string;
  label: string;
  description: string;
  at: string | null;
  done: boolean;
  current: boolean;
}

interface Tracking {
  orderId: string;
  status: string;
  cancelled: boolean;
  delivered: boolean;
  progress: number;
  etaMinutes: number | null;
  events: TrackEvent[];
  /** Live courier data relayed from the rider app (may be absent). */
  rider?: { name?: string; phone?: string; lat?: number; lng?: number; heading?: number } | null;
  route?: LatLng[];
  destination?: LatLng | null;
  origin?: LatLng | null;
  etaAt?: string | null;
}

function haversineKm(a: LatLng, b: LatLng) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [active]);
  return now;
}

const STAGE_TEXT: Record<string, string> = {
  pending: "بانتظار تأكيد المتجر",
  accepted: "المتجر قبل طلبك",
  preparing: "المتجر بيجهز طلبك",
  ready: "طلبك جاهز وبانتظار الكابتن",
  assigned: "الكابتن رايح للمتجر",
  picked_up: "الكابتن استلم طلبك",
  on_the_way: "الكابتن في الطريق إليك",
  arrived: "الكابتن وصل! استعد للاستلام",
};

async function fetchTracking(id: string): Promise<Tracking> {
  const token = getAccessToken();
  const res = await fetch(`/api/orders/${id}/track`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    credentials: "include",
  });
  if (!res.ok) throw new Error("تعذر تتبع الطلب");
  return (await res.json()) as Tracking;
}

function timeOf(at: string | null) {
  if (!at) return "";
  return new Date(at).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });
}

export function OrderTracker({ orderId }: { orderId: string }) {
  // SSE يخلي التحديث فوري؛ الـ polling يفضل شبكة أمان لو الستريم مش متاح.
  const liveRef = useRef(false);
  const q = useQuery({
    queryKey: ["order-tracking", orderId],
    queryFn: () => fetchTracking(orderId),
    // نوقف التحديث بعد التسليم/الإلغاء أو لما التطبيق يكون في الخلفية
    refetchInterval: (query) => {
      const d = query.state.data;
      if (!d || d.delivered || d.cancelled) return false;
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return false;
      return liveRef.current ? 20000 : 5000;
    },
    refetchOnWindowFocus: true,
    staleTime: 0,
  });

  const refetch = q.refetch;
  const streaming = useOrderStream(
    orderId,
    () => {
      void refetch();
    },
    !(q.data?.delivered || q.data?.cancelled),
  );
  liveRef.current = streaming;

  const rider = q.data?.rider;
  const rLat = rider?.lat;
  const rLng = rider?.lng;
  const riderPoint = useMemo<LatLng | null>(
    () => (rLat != null && rLng != null ? { lat: rLat, lng: rLng } : null),
    [rLat, rLng],
  );
  const dLat = q.data?.destination?.lat;
  const dLng = q.data?.destination?.lng;
  const destination = useMemo<LatLng | null>(
    () => (dLat != null && dLng != null ? { lat: dLat, lng: dLng } : null),
    [dLat, dLng],
  );
  const oLat = q.data?.origin?.lat;
  const oLng = q.data?.origin?.lng;
  const origin = useMemo<LatLng | null>(
    () => (oLat != null && oLng != null ? { lat: oLat, lng: oLng } : null),
    [oLat, oLng],
  );
  // قبل ما الكابتن يستلم: المسار من المتجر للعميل. بعدها: من موقع الكابتن الحي.
  const from = riderPoint ?? origin;

  // مسار حقيقي على الشوارع من Mapbox لما الباك اند ميبعتش polyline
  const directions = useQuery({
    queryKey: [
      "order-route",
      orderId,
      from ? `${from.lat.toFixed(3)},${from.lng.toFixed(3)}` : null,
      destination ? `${destination.lat},${destination.lng}` : null,
    ],
    enabled: Boolean(from && destination),
    queryFn: () => fetchDirections(from!, destination!),
    staleTime: 30_000,
  });

  // إشعار (داخل التطبيق + على شاشة الجهاز) مع كل مرحلة جديدة للطلب
  const status = q.data?.status ?? null;
  const etaMinutes = q.data?.etaMinutes ?? null;
  const riderName = q.data?.rider?.name ?? null;
  const doneStatuses = q.data?.events
    .filter((e) => e.done)
    .map((e) => e.status)
    .join(",");
  useEffect(() => {
    if (!status || !doneStatuses) return;
    // نبعت أي مرحلة اتعدّت ولسه ماتبعتش (مثلاً لو التطبيق كان مقفول)
    for (const s of doneStatuses.split(",")) {
      notifyOrderStatus(orderId, s, { etaMinutes, riderName });
    }
    notifyOrderStatus(orderId, status, { etaMinutes, riderName });
  }, [status, doneStatuses, orderId, etaMinutes, riderName]);


  const active = Boolean(q.data && !q.data.delivered && !q.data.cancelled);
  const now = useNow(active);
  const routeEtaMin = directions.data?.etaMinutes ?? null;
  const routeFetchedAt = directions.dataUpdatedAt;
  const distanceKm =
    directions.data?.distanceKm ?? (from && destination ? haversineKm(from, destination) * 1.3 : null);
  // الهدف: مع كابتن حي نعتمد على زمن الطريق الفعلي، وإلا موعد الوصول من السيرفر.
  const targetMs = useMemo(() => {
    if (riderPoint && routeEtaMin != null && routeFetchedAt) return routeFetchedAt + routeEtaMin * 60_000;
    if (q.data?.etaAt) return new Date(q.data.etaAt).getTime();
    if (q.data?.etaMinutes != null) return q.dataUpdatedAt + q.data.etaMinutes * 60_000;
    return null;
  }, [riderPoint, routeEtaMin, routeFetchedAt, q.data?.etaAt, q.data?.etaMinutes, q.dataUpdatedAt]);
  const remainingSec = targetMs != null ? Math.max(0, Math.round((targetMs - now) / 1000)) : null;
  const mm = remainingSec != null ? Math.floor(remainingSec / 60) : 0;
  const ss = remainingSec != null ? remainingSec % 60 : 0;
  const arrivalClock =
    targetMs != null
      ? new Date(targetMs).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" })
      : null;

  if (q.isLoading) {
    return (
      <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
        <Loader2 className="h-3.5 w-3.5 animate-spin" /> جاري تحميل حالة الطلب...
      </div>
    );
  }

  if (q.isError || !q.data) {
    return (
      <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
        <span>تعذر تحميل تتبع الطلب</span>
        <button onClick={() => q.refetch()} className="font-bold text-[var(--brand)]">
          إعادة المحاولة
        </button>
      </div>
    );
  }

  const t = q.data;

  return (
    <div className="mt-3 rounded-2xl bg-muted/50 p-3">
      <div className="flex items-center justify-between text-xs font-bold">
        <span className="flex items-center gap-1.5">
          {t.cancelled ? (
            <XCircle className="h-3.5 w-3.5 text-destructive" />
          ) : (
            <Clock className="h-3.5 w-3.5 text-[var(--brand)]" />
          )}
          تتبع الطلب
        </span>
        {!t.cancelled && !t.delivered && t.etaMinutes != null && (
          <span className="text-[var(--brand)]">الوصول خلال ~{t.etaMinutes} دقيقة</span>
        )}
      </div>

      {!t.cancelled && !active && (
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-border">
          <div
            className="h-full rounded-full bg-brand-gradient transition-all duration-500"
            style={{ width: `${t.progress}%` }}
          />
        </div>
      )}

      {active && (
        <div className="mt-3 overflow-hidden rounded-2xl bg-brand-gradient p-4 text-white shadow-lg">
          <p className="text-[11px] font-bold opacity-90">{STAGE_TEXT[t.status] ?? "جاري متابعة طلبك"}</p>
          <div className="mt-1 flex items-end justify-between gap-3">
            <div>
              {remainingSec != null && remainingSec > 0 ? (
                <p className="font-black tabular-nums leading-none" dir="ltr" aria-live="polite">
                  <span className="text-4xl">{String(mm).padStart(2, "0")}</span>
                  <span className="text-2xl opacity-80">:{String(ss).padStart(2, "0")}</span>
                </p>
              ) : (
                <p className="text-2xl font-black leading-none">على وصول</p>
              )}
              <p className="mt-1 text-[11px] opacity-90">
                {arrivalClock ? `الوصول المتوقع ${arrivalClock}` : "دقيقة متبقية"}
              </p>
            </div>
            <div className="text-left">
              {distanceKm != null && (
                <p className="flex items-center justify-end gap-1 text-lg font-black tabular-nums">
                  <Navigation className="h-4 w-4" />
                  {distanceKm < 1
                    ? `${Math.round(distanceKm * 1000)} م`
                    : `${distanceKm.toLocaleString("ar-EG", { maximumFractionDigits: 1 })} كم`}
                </p>
              )}
              <p className="text-[11px] opacity-90">{riderPoint ? "بين الكابتن وبينك" : "من المتجر لعنوانك"}</p>
            </div>
          </div>
          <div className="mt-3 flex items-center gap-1.5 text-[10px] font-bold">
            <Store className="h-3.5 w-3.5 shrink-0" />
            <div className="relative h-1.5 flex-1 rounded-full bg-white/30">
              <div
                className="absolute inset-y-0 right-0 rounded-full bg-white transition-all duration-700"
                style={{ width: `${t.progress}%` }}
              />
              <Bike
                className="absolute -top-2 h-5 w-5 transition-all duration-700"
                style={{ right: `calc(${t.progress}% - 10px)` }}
              />
            </div>
            <MapPin className="h-3.5 w-3.5 shrink-0" />
          </div>
        </div>
      )}

      {t.rider && !t.cancelled && !t.delivered && (
        <div className="mt-3 flex items-center gap-2.5 rounded-xl border border-border bg-card p-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--brand)]/10">
            <Bike className="h-4 w-4 text-[var(--brand)]" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold">{t.rider.name || "الكابتن في الطريق"}</p>
            <p className="text-[11px] text-muted-foreground">
              {t.rider.lat != null ? "بنتابع موقعه لحظيًا" : "تم إسناد الطلب للمندوب"}
            </p>
          </div>
          {t.rider.phone && (
            <a
              href={`tel:${t.rider.phone}`}
              aria-label="اتصال بالمندوب"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--brand)] text-white"
            >
              <Phone className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      )}

      {!t.cancelled && !t.delivered && (riderPoint || destination || origin) && (
        <LiveMap
          destination={destination}
          rider={riderPoint}
          origin={riderPoint ? null : origin}
          route={t.route && t.route.length > 1 ? t.route : (directions.data?.route ?? [])}
        />
      )}

      <ol className="mt-3 space-y-2.5">
        {t.events.map((e) => (
          <li key={e.status} className="flex items-start gap-2.5">
            <span
              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] ${
                e.done
                  ? "bg-[var(--brand)] text-white"
                  : "border border-border bg-card text-muted-foreground"
              }`}
            >
              {e.done ? <Check className="h-3 w-3" /> : "•"}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p
                  className={`text-xs font-bold ${
                    e.current ? "text-[var(--brand)]" : e.done ? "" : "text-muted-foreground"
                  }`}
                >
                  {e.label}
                </p>
                <span className="text-[10px] text-muted-foreground">{timeOf(e.at)}</span>
              </div>
              {(e.current || e.done) && (
                <p className="text-[11px] text-muted-foreground">{e.description}</p>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
