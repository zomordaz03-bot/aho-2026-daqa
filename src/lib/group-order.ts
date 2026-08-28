/**
 * Group order ("الطلب الجماعي") client.
 *
 * Server-first: every operation hits the AHO backend contract documented in
 * `AHO-Backend-Group-Order.md`. Until those endpoints ship, the same
 * operations fall back to a local (single-device) session so the flow is
 * fully usable and testable — the fallback is flagged via `local: true`.
 */
import { useEffect, useSyncExternalStore } from "react";
import { api } from "./api";

export type GroupItem = {
  key: string;
  productId: string;
  name: string;
  price: number; // piasters, unit price incl. options extra
  quantity: number;
  image?: string;
  selectedOptions?: string[];
};

export type GroupParticipant = {
  id: string;
  name: string;
  isHost?: boolean;
  isMe?: boolean;
  items: GroupItem[];
};

export type GroupStatus = "open" | "locked" | "placed" | "cancelled";

export type GroupOrder = {
  _id: string;
  code: string;
  shareUrl?: string;
  storeId: string;
  storeName?: string;
  status: GroupStatus;
  participants: GroupParticipant[];
  createdAt: string;
  expiresAt?: string;
  isHost?: boolean;
  local?: boolean;
};

const KEY = "aho.group-orders.v1";

function readLocal(): Record<string, GroupOrder> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}") as Record<string, GroupOrder>;
  } catch {
    return {};
  }
}

function writeLocal(map: Record<string, GroupOrder>) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify(map));
  listeners.forEach((l) => l());
}

const listeners = new Set<() => void>();

function randomCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 6 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join(
    "",
  );
}

export function shareUrlFor(group: Pick<GroupOrder, "_id" | "code" | "shareUrl">) {
  if (group.shareUrl) return group.shareUrl;
  const origin = typeof window !== "undefined" ? window.location.origin : "https://aho.app";
  return `${origin}/group/${group._id}?code=${group.code}`;
}

export function groupTotals(group: GroupOrder) {
  const items = group.participants.flatMap((p) => p.items);
  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const count = items.reduce((sum, i) => sum + i.quantity, 0);
  return { subtotal, count, people: group.participants.length };
}

export function participantSubtotal(p: GroupParticipant) {
  return p.items.reduce((sum, i) => sum + i.price * i.quantity, 0);
}

/* ------------------------------------------------------------------ */
/* Local fallback                                                       */
/* ------------------------------------------------------------------ */

function localCreate(input: { storeId: string; storeName?: string; hostName?: string }): GroupOrder {
  const id = `local-${Date.now().toString(36)}`;
  const group: GroupOrder = {
    _id: id,
    code: randomCode(),
    storeId: input.storeId,
    storeName: input.storeName,
    status: "open",
    createdAt: new Date().toISOString(),
    isHost: true,
    local: true,
    participants: [
      { id: "me", name: input.hostName || "أنت", isHost: true, isMe: true, items: [] },
    ],
  };
  const map = readLocal();
  map[id] = group;
  writeLocal(map);
  return group;
}

function localGet(id: string): GroupOrder | null {
  return readLocal()[id] ?? null;
}

function localPatch(id: string, patch: (g: GroupOrder) => GroupOrder): GroupOrder | null {
  const map = readLocal();
  const current = map[id];
  if (!current) return null;
  const next = patch(current);
  map[id] = next;
  writeLocal(map);
  return next;
}

/* ------------------------------------------------------------------ */
/* Repository                                                           */
/* ------------------------------------------------------------------ */

export const groupOrders = {
  async create(input: { storeId: string; storeName?: string; hostName?: string }) {
    try {
      return await api<GroupOrder>("/customer/group-orders", {
        method: "POST",
        body: JSON.stringify({ storeId: input.storeId }),
      });
    } catch {
      return localCreate(input);
    }
  },

  async get(id: string): Promise<GroupOrder | null> {
    if (!id.startsWith("local-")) {
      try {
        return await api<GroupOrder>(`/customer/group-orders/${id}`);
      } catch {
        /* fall through */
      }
    }
    return localGet(id);
  },

  async join(code: string): Promise<GroupOrder> {
    try {
      return await api<GroupOrder>("/customer/group-orders/join", {
        method: "POST",
        body: JSON.stringify({ code: code.trim().toUpperCase() }),
      });
    } catch {
      const found = Object.values(readLocal()).find(
        (g) => g.code.toUpperCase() === code.trim().toUpperCase(),
      );
      if (found) return found;
      throw new Error("الكود ده مش موجود أو الطلب الجماعي اتقفل");
    }
  },

  async setMyItems(id: string, items: GroupItem[]): Promise<GroupOrder | null> {
    if (!id.startsWith("local-")) {
      try {
        return await api<GroupOrder>(`/customer/group-orders/${id}/items`, {
          method: "PUT",
          body: JSON.stringify({ items }),
        });
      } catch {
        /* fall through */
      }
    }
    return localPatch(id, (g) => ({
      ...g,
      participants: g.participants.map((p) => (p.isMe ? { ...p, items } : p)),
    }));
  },

  /**
   * `payload` is required by the server only for `placed`
   * (`{ addressId, paymentMethod, couponCode?, notes? }`).
   */
  async setStatus(
    id: string,
    status: Exclude<GroupStatus, "open">,
    payload?: { addressId?: string; paymentMethod?: string; couponCode?: string; notes?: string },
  ): Promise<GroupOrder | null> {
    const path = status === "cancelled" ? "cancel" : status === "locked" ? "lock" : "place";
    if (!id.startsWith("local-")) {
      try {
        return await api<GroupOrder>(`/customer/group-orders/${id}/${path}`, {
          method: "POST",
          headers: { "Idempotency-Key": `group-${path}-${id}` },
          body: payload ? JSON.stringify(payload) : undefined,
        });
      } catch {
        /* fall through */
      }
    }
    return localPatch(id, (g) => ({ ...g, status }));
  },

};

/** Live view over the local fallback so screens re-render after edits. */
export function useLocalGroups() {
  const snapshot = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => localStorage.getItem(KEY) ?? "{}",
    () => "{}",
  );
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) listeners.forEach((l) => l());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  return JSON.parse(snapshot) as Record<string, GroupOrder>;
}
