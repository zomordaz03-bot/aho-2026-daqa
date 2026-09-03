import { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { getAccessToken } from "@/lib/api";
import { notifications } from "@/lib/notifications";
import { Bike, Check, Clock, Loader2, Phone, XCircle } from "lucide-react";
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
}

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
  const riderPoint: LatLng | null =
    rider?.lat != null && rider?.lng != null ? { lat: rider.lat, lng: rider.lng } : null;
  const destination = q.data?.destination ?? null;

  // مسار حقيقي على الشوارع من Mapbox لما الباك اند ميبعتش polyline
  const directions = useQuery({
    queryKey: [
      "order-route",
      orderId,
      riderPoint ? `${riderPoint.lat.toFixed(3)},${riderPoint.lng.toFixed(3)}` : null,
      destination ? `${destination.lat},${destination.lng}` : null,
    ],
    enabled: Boolean(riderPoint && destination && !(q.data?.route && q.data.route.length > 1)),
    queryFn: () => fetchDirections(riderPoint!, destination!),
    staleTime: 30_000,
  });

  // إشعار داخل التطبيق مع كل تغيير في حالة الطلب
  const lastStatus = useRef<string | null>(null);
  const status = q.data?.status ?? null;
  const currentLabel = q.data?.events.find((e) => e.current)?.label ?? "";
  useEffect(() => {
    if (!status) return;
    if (lastStatus.current === null) {
      lastStatus.current = status;
      return;
    }
    if (lastStatus.current === status) return;
    lastStatus.current = status;
    notifications.push({
      kind: "order",
      status: q.data?.cancelled ? "error" : q.data?.delivered ? "success" : "pending",
      title: `تحديث على طلبك #${String(orderId).slice(-5)}`,
      body: currentLabel || "اتغيرت حالة الطلب",
      href: "/orders",
    });
  }, [status, currentLabel, orderId, q.data?.cancelled, q.data?.delivered]);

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

      {!t.cancelled && (
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-border">
          <div
            className="h-full rounded-full bg-brand-gradient transition-all duration-500"
            style={{ width: `${t.progress}%` }}
          />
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

      {!t.cancelled && !t.delivered && (riderPoint || destination) && (
        <LiveMap
          destination={destination}
          rider={riderPoint}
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
