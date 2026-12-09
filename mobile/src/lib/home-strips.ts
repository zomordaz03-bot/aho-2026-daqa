import type { Order, OrderStatus, Product } from "./types";

const DONE: OrderStatus[] = ["delivered", "cancelled"];
const isActiveOrder = (s?: OrderStatus) => !!s && !DONE.includes(s);

/** Order's store id/name whether the server populated the store or sent its id. */
export function orderStore(order: Pick<Order, "storeId">): { id: string; name: string } {
  const s = order.storeId;
  if (s && typeof s === "object") return { id: s._id, name: s.name ?? "" };
  return { id: String(s ?? ""), name: "" };
}

const time = (o: Pick<Order, "createdAt" | "deliveredAt">, delivered = false) =>
  Date.parse((delivered && o.deliveredAt) || o.createdAt || "") || 0;

/** Newest delivered order with items, for "اطلب تاني". */
export function latestDelivered(orders: Order[] | undefined): Order | null {
  const done = (orders ?? []).filter((o) => o.status === "delivered" && o.items?.length && orderStore(o).id);
  done.sort((a, b) => time(b, true) - time(a, true));
  return done[0] ?? null;
}

/** Orders still in progress (not delivered / cancelled), newest first. */
export function activeOrders(orders: Order[] | undefined): Order[] {
  return (orders ?? []).filter((o) => isActiveOrder(o.status)).sort((a, b) => time(b) - time(a));
}

const DELIVERY: Partial<Record<OrderStatus, [string, string]>> = {
  pending: ["بانتظار تأكيد المتجر", "clock-outline"],
  accepted: ["المتجر قبل طلبك", "check-circle-outline"],
  preparing: ["طلبك بيتجهّز", "chef-hat"],
  ready: ["الطلب جاهز ومستني الكابتن", "package-variant-closed"],
  assigned: ["الكابتن رايح يستلم طلبك", "moped-outline"],
  picked_up: ["الكابتن استلم طلبك", "moped-outline"],
  on_the_way: ["الطلب في الطريق", "moped-outline"],
  arrived: ["الكابتن وصل", "map-marker-check-outline"],
};
const PICKUP: Partial<Record<OrderStatus, [string, string]>> = {
  pending: ["بانتظار تأكيد المتجر", "clock-outline"],
  accepted: ["المتجر قبل طلبك", "check-circle-outline"],
  preparing: ["طلبك بيتجهّز للاستلام", "chef-hat"],
  ready: ["طلبك جاهز للاستلام من الفرع", "storefront-outline"],
  assigned: ["طلبك جاهز للاستلام من الفرع", "storefront-outline"],
  picked_up: ["طلبك جاهز للاستلام من الفرع", "storefront-outline"],
  on_the_way: ["طلبك جاهز للاستلام من الفرع", "storefront-outline"],
  arrived: ["طلبك جاهز للاستلام من الفرع", "storefront-outline"],
};

/** Arabic status line + icon for the live order strip; pickup never mentions a courier. */
export function liveOrderLabel(order: Pick<Order, "status" | "fulfillment" | "etaMinutes">): { text: string; icon: string; eta: number | null } {
  const pickup = order.fulfillment === "pickup";
  const [text, icon] = (pickup ? PICKUP : DELIVERY)[order.status] ?? ["طلبك شغال", "receipt-text-outline"];
  const eta = typeof order.etaMinutes === "number" && order.etaMinutes > 0 ? Math.round(order.etaMinutes) : null;
  return { text, icon, eta };
}

export type ReorderLine = { product: Product; quantity: number; options: string[]; extra: number; unit: number; oldUnit: number };
export type ReorderPlan = { add: ReorderLine[]; unavailable: string[]; changed: ReorderLine[] };

/**
 * Rebuilds a delivered order against the store's current catalogue. Prices
 * always come from the catalogue; missing/unavailable products or option
 * choices are reported, never silently added.
 */
export function planReorder(order: Pick<Order, "items">, catalogue: Product[]): ReorderPlan {
  const byId = new Map(catalogue.map((p) => [p._id, p]));
  const plan: ReorderPlan = { add: [], unavailable: [], changed: [] };
  for (const item of order.items ?? []) {
    if (item.availability === "removed") continue;
    const id = typeof item.productId === "object" ? item.productId?._id : item.productId;
    const product = id ? byId.get(String(id)) : undefined;
    if (!product || product.isAvailable === false) {
      plan.unavailable.push(item.name);
      continue;
    }
    const options = item.selectedOptions ?? [];
    let extra = 0;
    let missing = false;
    for (const label of options) {
      const sep = label.indexOf(": ");
      const group = sep > 0 ? product.options?.find((o) => o.title === label.slice(0, sep)) : undefined;
      if (!group) continue; // free-text note
      const choice = group.choices.find((c) => c.label === label.slice(sep + 2));
      if (!choice) missing = true;
      else extra += choice.extraPrice ?? 0;
    }
    if (missing) {
      plan.unavailable.push(item.name);
      continue;
    }
    const line: ReorderLine = { product, quantity: Math.max(1, item.quantity || 1), options, extra, unit: product.price + extra, oldUnit: item.price };
    plan.add.push(line);
    if (line.unit !== line.oldUnit) plan.changed.push(line);
  }
  return plan;
}

/** "Open basket" strip data: newest basket (baskets are appended on change) + how many others. */
export function openBasketSummary<B extends { storeName: string | null; lines: { quantity: number }[] }>(baskets: B[]) {
  const filled = baskets.filter((b) => b.lines.length > 0);
  const latest = filled[filled.length - 1];
  if (!latest) return null;
  return { basket: latest, count: latest.lines.reduce((s, l) => s + l.quantity, 0), others: filled.length - 1 };
}
