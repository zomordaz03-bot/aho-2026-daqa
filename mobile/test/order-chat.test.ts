import { describe, expect, test } from "bun:test";
import { canWriteOrderChat, chatWritable, createOrderChatRepository, mergeChatMessages, chatMessageInput, type ChatMessage, type OrderChat, type ChatTransport } from "../../shared/order-chat";
import { backFallback } from "../src/lib/back-navigation";

const message: ChatMessage = { id: "msg_1", orderId: "order_1", sender: "customer", text: "test", createdAt: "2026-11-24T02:11:00Z", readAt: null, clientMessageId: "client_123" };
const chat: OrderChat = { orderId: "order_1", orderStatus: "preparing", receivedByStore: true, canSend: true, storeName: "Store", notes: "notes", messages: [message], nextCursor: null, unreadCount: 0 };
describe("order conversation rules", () => {
  test("opens as soon as the order is placed, before the store receives it", () => {
    expect(canWriteOrderChat("pending", true)).toBe(true);
    expect(canWriteOrderChat("pending", false)).toBe(true); // open from the moment the order is placed
  });
  test("rider assignment does not close chat before actual pickup", () => {
    for (const status of ["accepted", "preparing", "ready", "assigned"]) expect(canWriteOrderChat(status, true)).toBe(true);
  });
  test("pickup and later states close sending but leave history intact", () => {
    for (const status of ["picked_up", "on_the_way", "arrived", "delivered", "cancelled", "unknown"]) {
      const archive = { ...chat, orderStatus: status };
      expect(chatWritable(archive)).toBe(false);
      expect(archive.messages).toEqual([message]);
    }
  });
  test("server denial always overrides client eligibility", () => expect(chatWritable({ ...chat, canSend: false })).toBe(false));
  test("merges history without duplicating messages or losing receipts", () => {
    expect(mergeChatMessages([message], [{ ...message, readAt: "2026-11-24T02:12:00Z" }])).toEqual([{ ...message, readAt: "2026-11-24T02:12:00Z" }]);
  });
  test("chat requests never invoke order creation, quote, payment or state change", async () => {
    const requests: string[] = [];
    const request: ChatTransport = async <T>(path: string) => { requests.push(path); return (path.includes("?") ? chat : path.endsWith("/read") ? undefined : message) as T; };
    const repo = createOrderChatRepository(request);
    await repo.get("order_1"); await repo.send("order_1", "test", "client_123"); await repo.read("order_1", "msg_1");
    expect(requests).toEqual(["/customer/orders/order_1/chat?limit=40", "/customer/orders/order_1/chat", "/customer/orders/order_1/chat/read"]);
  });
  test("retries use the same identifier and cannot spoof merchant identity", () => {
    expect(chatMessageInput(" test ", "client_123")).toEqual({ text: "test", clientMessageId: "client_123" });
    expect(() => chatMessageInput(" ", "client_123")).toThrow();
  });
  test("rejects cross-order history returned by a broken endpoint", async () => {
    const request: ChatTransport = async <T>() => ({ ...chat, messages: [{ ...message, orderId: "another_order" }] }) as T;
    await expect(createOrderChatRepository(request).get("order_1")).rejects.toThrow("Invalid chat response");
  });
  test("cold-launch back returns to the corresponding order", () => expect(backFallback("/order-chat/order_1")).toBe("/order/order_1"));
});
import { chatPath, canWriteRiderChat } from "../../shared/order-chat";
describe("driver chat", () => {
  test("uses its own conversation, separate from the store chat", () => {
    expect(chatPath("order_1", "rider")).toBe("/customer/orders/order_1/rider-chat");
    expect(chatPath("order_1")).toBe("/customer/orders/order_1/chat");
  });
  test("opens once a driver is assigned and closes at delivery", () => {
    expect(canWriteRiderChat("ready")).toBe(false);
    for (const s of ["assigned", "picked_up", "on_the_way", "arrived"]) expect(canWriteRiderChat(s)).toBe(true);
    expect(canWriteRiderChat("delivered")).toBe(false);
  });
});
