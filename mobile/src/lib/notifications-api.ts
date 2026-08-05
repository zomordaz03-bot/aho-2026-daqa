import { queryOptions } from "@tanstack/react-query";
import { api } from "./api";

export type AppNotification = {
  _id: string;
  title: string;
  body?: string;
  type?: "order" | "order_confirmation" | "wallet" | "transaction" | "promo";
  orderId?: string;
  transactionId?: string;
  readAt?: string | null;
  isRead?: boolean;
  createdAt: string;
};

export function isUnread(n: AppNotification) {
  return n.isRead === false || (n.isRead === undefined && !n.readAt);
}

export function notificationsQuery() {
  return queryOptions({
    queryKey: ["notifications"],
    queryFn: async () => {
      const data = await api<{ items?: AppNotification[] } | AppNotification[]>(
        "/customer/notifications",
      );
      return Array.isArray(data) ? data : (data.items ?? []);
    },
    staleTime: 15_000,
    refetchInterval: 60_000,
  });
}

export const notificationsApi = {
  markRead: (id: string) =>
    api<void>(`/customer/notifications/${id}/read`, { method: "POST" }),
  markAllRead: () => api<void>("/customer/notifications/read-all", { method: "POST" }),
};
