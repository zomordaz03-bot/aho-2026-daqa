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
/* Server shape normalisation                                           */
/* ------------------------------------------------------------------ */

/** Current user id, decoded from the stored JWT (`sub`). */
function currentUserId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem("aho_auth_tokens");
    const token = raw ? (JSON.parse(raw) as { accessToken?: string }).accessToken : null;
    const payload = token?.split(".")[1];
    if (!payload) return null;
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    const sub = (JSON.parse(json) as { sub?: string }).sub;
    return sub ? String(sub) : null;
  } catch {
    return null;
  }
}

type RawItem = Record<string, unknown>;
type RawMember = Record<string, unknown>;

function itemKey(productId: string, options: string[]) {
  return `${productId}::${[...options].sort().join("|")}`;
}

function normalizeItem(raw: RawItem, index: number): GroupItem {
  const productId = String(raw["productId"] ?? raw["product"] ?? raw["_id"] ?? index);
  const options = Array.isArray(raw["selectedOptions"])
    ? (raw["selectedOptions"] as unknown[]).map(String)
    : [];
  return {
    key: String(raw["key"] ?? itemKey(productId, options)),
    productId,
    name: String(raw["name"] ?? "صنف"),
    price: Number(raw["price"] ?? 0),
    quantity: Number(raw["quantity"] ?? 1),
    image: typeof raw["image"] === "string" ? (raw["image"] as string) : undefined,
    selectedOptions: options,
  };
}

/**
 * The backend returns `members` (with `userId`), the UI works with
 * `participants`. Anything unexpected is coerced rather than thrown so the
 * screen never crashes on a contract change.
 */
export function normalizeGroup(input: unknown): GroupOrder | null {
  if (!input || typeof input !== "object") return null;
  const box = input as Record<string, unknown>;
  const g = ((box["group"] ?? box["groupOrder"] ?? box) || {}) as Record<string, unknown>;
  const id = g["_id"] ?? g["id"];
  if (!id) return null;

  const meId = currentUserId();
  const hostId = g["hostId"] != null ? String(g["hostId"]) : null;
  const rawMembers = (Array.isArray(g["members"])
    ? g["members"]
    : Array.isArray(g["participants"])
      ? g["participants"]
      : []) as RawMember[];

  const participants: GroupParticipant[] = rawMembers.map((m, i) => {
    const pid = String(m["userId"] ?? m["id"] ?? `p${i}`);
    const items = (Array.isArray(m["items"]) ? (m["items"] as RawItem[]) : []).map(normalizeItem);
    return {
      id: pid,
      name: String(m["name"] ?? "مشارك"),
      isHost: m["isHost"] === true || (hostId != null && pid === hostId),
      isMe: typeof m["isMe"] === "boolean" ? (m["isMe"] as boolean) : meId != null && pid === meId,
      items,
    };
  });

  if (participants.length && !participants.some((p) => p.isMe)) {
    const host = participants.find((p) => p.isHost);
    (host ?? participants[0]).isMe = meId == null;
  }

  const rawShare = typeof g["shareUrl"] === "string" ? (g["shareUrl"] as string) : undefined;
  return {
    _id: String(id),
    code: String(g["code"] ?? ""),
    // The server's shareUrl points at an API endpoint; only keep app links.
    shareUrl: rawShare && !rawShare.includes("/api/") ? rawShare : undefined,
    storeId: String(g["storeId"] ?? ""),
    storeName: typeof g["storeName"] === "string" ? (g["storeName"] as string) : undefined,
    status: (["open", "locked", "placed", "cancelled"] as const).includes(
      g["status"] as GroupStatus,
    )
      ? (g["status"] as GroupStatus)
      : "open",
    participants,
    createdAt: String(g["createdAt"] ?? new Date().toISOString()),
    expiresAt: typeof g["expiresAt"] === "string" ? (g["expiresAt"] as string) : undefined,
    isHost: hostId != null && meId != null ? hostId === meId : undefined,
  };
}

/** Items payload the server accepts. */
function itemsPayload(items: GroupItem[]) {
  return items
    .filter((i) => i.productId && i.quantity > 0)
    .map((i) => ({
      productId: i.productId,
      quantity: i.quantity,
      selectedOptions: i.selectedOptions ?? [],
    }));
}

/* ------------------------------------------------------------------ */
/* Repository                                                           */
/* ------------------------------------------------------------------ */

export const groupOrders = {
  async create(input: { storeId: string; storeName?: string; hostName?: string }) {
    try {
      const res = await api<unknown>("/customer/group-orders", {
        method: "POST",
        body: JSON.stringify({ storeId: input.storeId }),
      });
      const group = normalizeGroup(res);
      if (group)
        return { ...group, storeName: group.storeName ?? input.storeName, isHost: true };
    } catch {
      /* fall through */
    }
    return localCreate(input);
  },

  async get(id: string): Promise<GroupOrder | null> {
    if (!id.startsWith("local-")) {
      try {
        const group = normalizeGroup(await api<unknown>(`/customer/group-orders/${id}`));
        if (group) return group;
      } catch {
        /* fall through */
      }
    }
    return localGet(id);
  },

  async join(code: string): Promise<GroupOrder> {
    const clean = code.trim().toUpperCase();
    try {
      const group = normalizeGroup(
        await api<unknown>("/customer/group-orders/join", {
          method: "POST",
          body: JSON.stringify({ code: clean }),
        }),
      );
      if (group) return group;
      throw new Error("رد غير متوقع");
    } catch (e) {
      const found = Object.values(readLocal()).find((g) => g.code.toUpperCase() === clean);
      if (found) return found;
      throw new Error(
        e instanceof Error && e.message && !e.message.includes("رد غير متوقع")
          ? e.message
          : "الكود ده مش موجود أو الطلب الجماعي اتقفل",
      );
    }
  },

  async setMyItems(id: string, items: GroupItem[]): Promise<GroupOrder | null> {
    if (!id.startsWith("local-")) {
      try {
        const group = normalizeGroup(
          await api<unknown>(`/customer/group-orders/${id}/items`, {
            method: "PUT",
            body: JSON.stringify({ items: itemsPayload(items) }),
          }),
        );
        if (group) return group;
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
        const group = normalizeGroup(
          await api<unknown>(`/customer/group-orders/${id}/${path}`, {
            method: "POST",
            headers: { "Idempotency-Key": `group-${path}-${id}` },
            body: payload ? JSON.stringify(payload) : undefined,
          }),
        );
        if (group) return group;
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
