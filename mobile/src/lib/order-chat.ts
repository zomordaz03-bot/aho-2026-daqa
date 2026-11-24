import { api } from "./api";
import { createOrderChatRepository } from "../../../shared/order-chat";
export { chatWritable, canWriteOrderChat, CHAT_MESSAGE_LIMIT, mergeChatMessages } from "../../../shared/order-chat";
export type { ChatMessage, OrderChat } from "../../../shared/order-chat";
export const orderChatRepo = createOrderChatRepository(api);