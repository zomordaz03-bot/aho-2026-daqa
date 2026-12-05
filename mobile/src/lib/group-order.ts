/**
 * Group order ("الطلب الجماعي") client for the native app.
 *
 * Server-first against the contract in `AHO-Backend-Group-Order.md`; until
 * those endpoints ship every operation falls back to a local MMKV session so
 * the flow stays usable (flagged with `local: true`).
 */
import { useSyncExternalStore } from "react";
import { api, auth } from "./api";
import { getJSON, onAccountChange, setJSON, storage } from "./storage";

export type GroupItem = {
  key: string;
  productId: string;
  name: string;
  price: number; // piasters, unit price incl. option extras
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
  deliveryFee?: number;
  status: GroupStatus;
  participants: GroupParticipant[];
  createdAt: string;
  expiresAt?: string;
  isHost?: boolean;
  local?: boolean;
};

const KEY = "group-orders.v1";
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

function readAll(): Record<string, GroupOrder> {
  return getJSON<Record<string, GroupOrder>>(KEY) ?? {};
}

function writeAll(map: Record<string, GroupOrder>) {
  setJSON(KEY, map);
  emit();
}

function randomCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from(
    { length: 6 },
    () => alphabet[Math.floor(Math.random() * alphabet.length)],
  ).join("");
}

export function shareUrlFor(group: Pick<GroupOrder, "_id" | "code" | "shareUrl">) {
  return group.shareUrl ?? `https://aho-eg.com/group/${group._id}?code=${group.code}`;
}

export function groupTotals(group: GroupOrder) {
  const items = group.participants.flatMap((p) => p.items);
  return {
    subtotal: items.reduce((sum, i) => sum + i.price * i.quantity, 0),
    count: items.reduce((sum, i) => sum + i.quantity, 0),
    people: group.participants.length,
  };
}

export function participantSubtotal(p: GroupParticipant) {
  return p.items.reduce((sum, i) => sum + i.price * i.quantity, 0);
}

function localCreate(input: {
  storeId: string;
  storeName?: string;
  deliveryFee?: number;
  hostName?: string;
}): GroupOrder {
  const id = `local-${Date.now().toString(36)}`;
  const group: GroupOrder = {
    _id: id,
    code: randomCode(),
    storeId: input.storeId,
    storeName: input.storeName,
    deliveryFee: input.deliveryFee,
    status: "open",
    createdAt: new Date().toISOString(),
    isHost: true,
    local: true,
    participants: [{ id: "me", name: input.hostName || "أنت", isHost: true, isMe: true, items: [] }],
  };
  const map = readAll();
  map[id] = group;
  writeAll(map);
  return group;
}

function localPatch(id: string, patch: (g: GroupOrder) => GroupOrder): GroupOrder | null {
  const map = readAll();
  const current = map[id];
  if (!current) return null;
  map[id] = patch(current);
  writeAll(map);
  return map[id];
}

/* ------------------------------------------------------------------ */
/* Server shape normalisation (server sends `members`, UI uses          */
/* `participants`)                                                       */
/* ------------------------------------------------------------------ */

function decodeUserId(): string | null {
  try {
    const token = auth.get()?.accessToken;
    const payload = token?.split(".")[1];
    if (!payload) return null;
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const json =
      typeof atob === "function"
        ? atob(normalized)
        : Buffer.from(normalized, "base64").toString("utf8");
    const sub = (JSON.parse(json) as { sub?: string }).sub;
    return sub ? String(sub) : null;
  } catch {
    return null;
  }
}

type RawRecord = Record<string, unknown>;

function normalizeItem(raw: RawRecord, index: number): GroupItem {
  const productId = String(raw["productId"] ?? raw["product"] ?? raw["_id"] ?? index);
  const options = Array.isArray(raw["selectedOptions"])
    ? (raw["selectedOptions"] as unknown[]).map(String)
    : [];
  return {
    key: String(raw["key"] ?? `${productId}::${[...options].sort().join("|")}`),
    productId,
    name: String(raw["name"] ?? "صنف"),
    price: Number(raw["price"] ?? 0),
    quantity: Number(raw["quantity"] ?? 1),
    image: typeof raw["image"] === "string" ? (raw["image"] as string) : undefined,
    selectedOptions: options,
  };
}

export function normalizeGroup(input: unknown): GroupOrder | null {
  if (!input || typeof input !== "object") return null;
  const box = input as RawRecord;
  const g = ((box["group"] ?? box["groupOrder"] ?? box) || {}) as RawRecord;
  const id = g["_id"] ?? g["id"];
  if (!id) return null;

  const meId = decodeUserId();
  const hostId = g["hostId"] != null ? String(g["hostId"]) : null;
  const rawMembers = (Array.isArray(g["members"])
    ? g["members"]
    : Array.isArray(g["participants"])
      ? g["participants"]
      : []) as RawRecord[];

  const participants: GroupParticipant[] = rawMembers.map((m, i) => {
    const pid = String(m["userId"] ?? m["id"] ?? `p${i}`);
    return {
      id: pid,
      name: String(m["name"] ?? "مشارك"),
      isHost: m["isHost"] === true || (hostId != null && pid === hostId),
      isMe: typeof m["isMe"] === "boolean" ? (m["isMe"] as boolean) : meId != null && pid === meId,
      items: (Array.isArray(m["items"]) ? (m["items"] as RawRecord[]) : []).map(normalizeItem),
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

function itemsPayload(items: GroupItem[]) {
  return items
    .filter((i) => i.productId && i.quantity > 0)
    .map((i) => ({
      productId: i.productId,
      quantity: i.quantity,
      selectedOptions: i.selectedOptions ?? [],
    }));
}

export const groupOrdersRepo = {
  async create(input: {
    storeId: string;
    storeName?: string;
    deliveryFee?: number;
    hostName?: string;
  }) {
    try {
      const group = normalizeGroup(
        await api<unknown>("/customer/group-orders", {
          method: "POST",
          body: JSON.stringify({ storeId: input.storeId }),
        }),
      );
      if (group) return { ...group, storeName: group.storeName ?? input.storeName, isHost: true };
    } catch {
      /* fall back to the local session */
    }
    return localCreate(input);
  },

  async get(id: string): Promise<GroupOrder | null> {
    if (!id.startsWith("local-")) {
      try {
        const group = normalizeGroup(await api<unknown>(`/customer/group-orders/${id}`));
        if (group) return group;
      } catch {
        /* fall back to the local session */
      }
    }
    return readAll()[id] ?? null;
  },

  async join(code: string): Promise<GroupOrder> {
    const value = code.trim().toUpperCase();
    try {
      const group = normalizeGroup(
        await api<unknown>("/customer/group-orders/join", {
          method: "POST",
          body: JSON.stringify({ code: value }),
        }),
      );
      if (group) return group;
      throw new Error("رد غير متوقع");
    } catch (e) {
      const found = Object.values(readAll()).find((g) => g.code.toUpperCase() === value);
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
        /* fall back to the local session */
      }
    }
    return localPatch(id, (g) => ({
      ...g,
      participants: g.participants.map((p) => (p.isMe ? { ...p, items } : p)),
    }));
  },

  /** `payload` is required by the server only for `placed`. */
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
        /* fall back to the local session */
      }
    }
    return localPatch(id, (g) => ({ ...g, status }));
  },

};

/** Re-renders screens after any local-session mutation. */
export function useGroupOrder(id: string): GroupOrder | null {
  const raw = useSyncExternalStore(
    (l) => {
      // The scoped account storage has no change events; writeAll() and
      // account switches notify through these listeners instead.
      listeners.add(l);
      const offAccount = onAccountChange(l);
      return () => {
        listeners.delete(l);
        offAccount();
      };
    },
    () => storage.getString(KEY) ?? "{}",
  );
  try {
    return (JSON.parse(raw) as Record<string, GroupOrder>)[id] ?? null;
  } catch {
    return null;
  }
}
