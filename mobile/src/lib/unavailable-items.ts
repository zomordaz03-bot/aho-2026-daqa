import type { Order, OrderItem } from "./types";

/** Paid online/wallet orders are refunded to the AHO Pay wallet; cash orders can swap or drop the item. */
export function isPrepaid(order: Pick<Order, "paymentMethod">): boolean {
  return order.paymentMethod === "card" || order.paymentMethod === "wallet";
}
export function itemLineTotal(item: Pick<OrderItem, "price" | "quantity">): number {
  return (Number(item.price) || 0) * (Number(item.quantity) || 0);
}
export function pendingUnavailable(order: Pick<Order, "items">): OrderItem[] {
  return (order.items ?? []).filter((i) => i.availability === "pending_customer" && Boolean(i._id));
}
export type UnavailableAction = "remove" | "replace";
/** Options shown to the customer; replacing is offered for cash orders only. */
export function unavailableActions(order: Pick<Order, "paymentMethod">): UnavailableAction[] {
  return isPrepaid(order) ? ["remove"] : ["replace", "remove"];
}
/** Amount the customer should expect back in the wallet; never claims it is credited before the server says so. */
export function walletRefund(order: Pick<Order, "paymentMethod">, item: OrderItem): { amount: number; credited: boolean } | null {
  if (!isPrepaid(order)) return null;
  if (item.availability !== "pending_customer" && item.availability !== "removed") return null;
  return { amount: item.refund?.amount ?? itemLineTotal(item), credited: item.refund?.status === "credited" };
}
