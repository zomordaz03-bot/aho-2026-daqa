import { api } from "./api";
import { createOrderChatRepository } from "../../../shared/order-chat";
export { chatWritable, canWriteOrderChat, canWriteRiderChat, CHAT_MESSAGE_LIMIT, mergeChatMessages } from "../../../shared/order-chat";
export type { ChatMessage, OrderChat, ChatChannel } from "../../../shared/order-chat";
export const orderChatRepo = createOrderChatRepository(api);
export const riderChatRepo = createOrderChatRepository(api, "rider");