import { notifications } from "@/lib/notifications";

/**
 * إشعارات مراحل الطلب (زي تطبيقات التوصيل): إشعار داخل التطبيق + إشعار نظام
 * على شاشة الجهاز لو المستخدم سمح بالإشعارات. كل مرحلة بتتبعت مرة واحدة بس
 * لكل طلب حتى لو الصفحة اتقفلت واتفتحت تاني (dedupe محفوظ محليًا).
 */

export type NotifyStatus =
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

type Tone = "success" | "pending" | "error";

const MESSAGES: Record<NotifyStatus, { title: string; body: string; tone: Tone }> = {
  pending: { title: "تم استلام طلبك", body: "بنراجع الطلب مع المتجر دلوقتي", tone: "pending" },
  accepted: { title: "تم قبول طلبك", body: "المتجر أكد الطلب وبدأ التجهيز", tone: "pending" },
  preparing: { title: "طلبك بيتجهز", body: "المتجر بيحضّر طلبك دلوقتي", tone: "pending" },
  ready: { title: "طلبك جاهز", body: "الطلب جاهز وبانتظار الكابتن", tone: "pending" },
  assigned: { title: "تم تعيين كابتن", body: "الكابتن في طريقه للمتجر", tone: "pending" },
  picked_up: {
    title: "الكابتن استلم الطلب",
    body: "الكابتن استلم طلبك من المتجر وهيتحرك ليك",
    tone: "pending",
  },
  on_the_way: {
    title: "الكابتن في الطريق إليك",
    body: "تقدر تتابع مكانه لحظيًا على الخريطة",
    tone: "pending",
  },
  arrived: { title: "الكابتن وصل", body: "الكابتن عند عنوانك، استعد لاستلام الطلب", tone: "success" },
  delivered: { title: "تم تسليم طلبك", body: "بالهنا والشفا 🎉 قيّم تجربتك", tone: "success" },
  cancelled: { title: "تم إلغاء الطلب", body: "لو ده مش مقصود تواصل مع الدعم", tone: "error" },
};

const KEY = "aho:order-notify:v1";

type Sent = Record<string, string[]>;

function readSent(): Sent {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as Sent) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeSent(sent: Sent) {
  if (typeof window === "undefined") return;
  try {
    // نحتفظ بآخر ٢٠ طلب بس
    const entries = Object.entries(sent).slice(-20);
    window.localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    /* ignore */
  }
}

export function alreadyNotified(orderId: string, status: string) {
  return (readSent()[orderId] ?? []).includes(status);
}

function markNotified(orderId: string, status: string) {
  const sent = readSent();
  sent[orderId] = [...(sent[orderId] ?? []), status];
  writeSent(sent);
}

function systemNotify(title: string, body: string, tag: string, href: string) {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission !== "granted") return;
  try {
    const n = new Notification(title, {
      body,
      tag,
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      dir: "rtl",
      lang: "ar",
    });
    n.onclick = () => {
      window.focus();
      window.location.href = href;
      n.close();
    };
  } catch {
    /* المتصفح ممكن يمنع الإشعارات داخل iframe */
  }
}

export function notifyOrderStatus(
  orderId: string,
  status: string,
  opts: { etaMinutes?: number | null; riderName?: string | null } = {},
) {
  const key = String(status || "").toLowerCase();
  const meta = MESSAGES[key as NotifyStatus];
  if (!meta || !orderId) return false;
  if (alreadyNotified(orderId, key)) return false;
  markNotified(orderId, key);

  const short = `#${String(orderId).slice(-5)}`;
  let body = meta.body;
  if (opts.riderName && (key === "assigned" || key === "picked_up" || key === "on_the_way")) {
    body = `${opts.riderName} — ${body}`;
  }
  if (opts.etaMinutes != null && key === "on_the_way") {
    body = `${body} • الوصول خلال ~${opts.etaMinutes} دقيقة`;
  }

  const title = `${meta.title} ${short}`;
  notifications.push({
    kind: "order",
    status: meta.tone,
    title,
    body,
    href: `/orders?track=${encodeURIComponent(orderId)}`,
  });
  systemNotify(title, body, `aho-order-${orderId}`, `/orders?track=${encodeURIComponent(orderId)}`);
  return true;
}

export const ORDER_NOTIFY_MESSAGES = MESSAGES;
