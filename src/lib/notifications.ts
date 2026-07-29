// In-app notification center (local feed + toast) for AHO Pay events.
import { toast } from "sonner";

export type AppNotification = {
  id: string;
  title: string;
  body?: string;
  kind: "wallet" | "payment" | "order" | "info";
  status?: "success" | "pending" | "error";
  createdAt: string;
  read: boolean;
  /** deep link inside the app, e.g. /wallet/tx/123 */
  href?: string;
};

const LS_KEY = "aho_notifications_v1";
const listeners = new Set<(n: AppNotification[]) => void>();

function read(): AppNotification[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LS_KEY);
    const parsed = raw ? (JSON.parse(raw) as AppNotification[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function write(list: AppNotification[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LS_KEY, JSON.stringify(list.slice(0, 80)));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l(list));
}

export const notifications = {
  list: read,
  unread: () => read().filter((n) => !n.read).length,
  subscribe(fn: (n: AppNotification[]) => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  push(
    input: Omit<AppNotification, "id" | "createdAt" | "read">,
    opts: { toast?: boolean } = { toast: true },
  ) {
    const n: AppNotification = {
      ...input,
      id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
      read: false,
    };
    write([n, ...read()]);
    if (opts.toast !== false) {
      if (n.status === "error") toast.error(n.title, { description: n.body });
      else if (n.status === "success") toast.success(n.title, { description: n.body });
      else toast(n.title, { description: n.body });
    }
    return n;
  },
  markAllRead() {
    write(read().map((n) => ({ ...n, read: true })));
  },
  markRead(id: string) {
    write(read().map((n) => (n.id === id ? { ...n, read: true } : n)));
  },
  clear() {
    write([]);
  },
};

/** Fire-and-forget email notification request (backend sends the actual mail). */
export async function requestEmailNotification(payload: {
  event: string;
  reference?: string;
  amount?: number;
  status?: string;
}) {
  try {
    const { api } = await import("@/lib/api");
    await api("/customer/notifications/email", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  } catch {
    /* البريد بيتبعت من السيرفر لما الـ endpoint يجهز */
  }
}
