import { describe, expect, it, beforeEach, vi } from "vitest";
import { notifyOrderStatus, alreadyNotified } from "@/lib/order-notify";
import { notifications } from "@/lib/notifications";

// بيئة node: نعمل localStorage بسيط عشان مخزن الإشعارات
const store = new Map<string, string>();
vi.stubGlobal("window", {
  localStorage: {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  },
});
vi.stubGlobal("localStorage", (globalThis as any).window.localStorage);

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }) }));

describe("order stage notifications", () => {
  beforeEach(() => {
    store.clear();
    notifications.clear();
  });

  it("يبعت إشعار لكل مرحلة مرة واحدة بس", () => {
    expect(notifyOrderStatus("order12345", "picked_up")).toBe(true);
    expect(notifyOrderStatus("order12345", "picked_up")).toBe(false);
    expect(alreadyNotified("order12345", "picked_up")).toBe(true);
    expect(notifications.list()).toHaveLength(1);
  });

  it("يغطي دورة حياة الطلب بالكامل بترتيب صحيح", () => {
    const flow = ["accepted", "preparing", "ready", "assigned", "picked_up", "on_the_way", "arrived", "delivered"];
    for (const s of flow) notifyOrderStatus("ord99999", s, { etaMinutes: 12, riderName: "أحمد" });
    const titles = notifications.list().map((n) => n.title);
    expect(titles).toHaveLength(flow.length);
    expect(titles[0]).toContain("تم تسليم طلبك");
    expect(titles.at(-1)).toContain("تم قبول طلبك");
    const onTheWay = notifications.list().find((n) => n.title.includes("في الطريق"));
    expect(onTheWay?.body).toContain("أحمد");
    expect(onTheWay?.body).toContain("12");
    expect(onTheWay?.href).toContain("track=ord99999");
  });

  it("يتجاهل الحالات غير المعروفة", () => {
    expect(notifyOrderStatus("ord11111", "weird_status")).toBe(false);
    expect(notifyOrderStatus("", "delivered")).toBe(false);
  });

  it("يفصل الإشعارات بين الطلبات المختلفة", () => {
    notifyOrderStatus("ordAAAAA", "arrived");
    expect(notifyOrderStatus("ordBBBBB", "arrived")).toBe(true);
  });
});
