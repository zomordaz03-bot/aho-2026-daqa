/** Native-independent contract. The official order backend owns access and history. */
export const CHAT_MESSAGE_LIMIT = 2000;
export type ChatMessage = {
  id: string;
  orderId: string;
  sender: "customer" | "merchant";
  text: string;
  createdAt: string;
  readAt: string | null;
  clientMessageId: string;
};
export type OrderChat = {
  orderId: string;
  orderStatus: string;
  receivedByStore: boolean;
  canSend: boolean;
  storeName: string;
  notes: string;
  messages: ChatMessage[];
  nextCursor: string | null;
  unreadCount: number;
};
export function canWriteOrderChat(status: string, receivedByStore: boolean) {
  return receivedByStore && ["pending", "accepted", "preparing", "ready", "assigned"].includes(status);
}
export function chatWritable(chat: OrderChat) {
  return chat.canSend && canWriteOrderChat(chat.orderStatus, chat.receivedByStore);
}
export function chatPath(orderId: string) {
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(orderId)) throw new Error("Invalid order ID");
  return `/customer/orders/${orderId}/chat`;
}
export function chatMessageInput(text: string, clientMessageId: string) {
  const trimmed = text.trim();
  if (!trimmed || trimmed.length > CHAT_MESSAGE_LIMIT || !/^[A-Za-z0-9_-]{8,128}$/.test(clientMessageId)) {
    throw new Error("Invalid chat message");
  }
  // Sender, store, status and timestamps must never be client supplied.
  return { text: trimmed, clientMessageId };
}
export function mergeChatMessages(...pages: ChatMessage[][]): ChatMessage[] {
  const byId = new Map<string, ChatMessage>();
  for (const page of pages) for (const message of page) byId.set(message.id, message);
  return [...byId.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
}
export type ChatTransport = <T>(path: string, options?: { method?: string; body?: string; headers?: Record<string, string> }) => Promise<T>;
export function createOrderChatRepository(request: ChatTransport) {
  return {
    async get(orderId: string, before?: string): Promise<OrderChat> {
      const query = new URLSearchParams({ limit: "40" });
      if (before) query.set("before", before);
      const chat = await request<OrderChat>(`${chatPath(orderId)}?${query}`);
      if (chat.orderId !== orderId || !Array.isArray(chat.messages) || chat.messages.some(m => m.orderId !== orderId)) {
        throw new Error("Invalid chat response");
      }
      return chat;
    },
    async send(orderId: string, text: string, clientMessageId: string) {
      const input = chatMessageInput(text, clientMessageId);
      const message = await request<ChatMessage>(chatPath(orderId), {
        method: "POST", body: JSON.stringify(input), headers: { "Idempotency-Key": clientMessageId },
      });
      if (!message.id || message.orderId !== orderId || message.clientMessageId !== clientMessageId || message.sender !== "customer") {
        throw new Error("Invalid chat response");
      }
      return message;
    },
    read(orderId: string, lastMessageId: string) {
      return request<void>(`${chatPath(orderId)}/read`, { method: "POST", body: JSON.stringify({ lastMessageId }) });
    },
  };
}