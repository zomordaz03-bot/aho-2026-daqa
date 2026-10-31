import type { Order } from "./types";

/** Extra invoice fields the server may send; every line is shown only when present (never invented). */
type ReceiptExtras = {
  orderNumber?: string;
  couponCode?: string;
  coupon?: { code?: string; discount?: number } | string;
  couponDiscount?: number;
  newCustomerDiscount?: number;
  firstOrderDiscount?: number;
  welcomeDiscountPercent?: number;
  plusDiscount?: number;
  serviceFee?: number;
  appFee?: number;
  platformFee?: number;
  smallOrderFee?: number;
  tax?: number;
  vat?: number;
  taxPercent?: number;
  customerName?: string;
  user?: { name?: string; phone?: string };
  paymentStatus?: string;
};

export type ReceiptLine = { label: string; amount: number; negative?: boolean };

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v !== 0 ? v : 0);

function parts(iso?: string) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return {
    day: d.toLocaleDateString("ar-EG", { weekday: "long" }),
    date: d.toLocaleDateString("ar-EG", { day: "numeric", month: "long", year: "numeric" }),
    time: d.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }),
  };
}

export function paymentLabel(method?: Order["paymentMethod"]) {
  return method === "wallet" ? "AHO Pay" : method === "card" ? "دفع أونلاين" : "كاش عند الاستلام";
}

export function receiptDetails(order: Order) {
  const x = order as Order & ReceiptExtras;
  const itemsTotal = order.items?.reduce((s, i) => s + (Number(i.price) || 0) * (Number(i.quantity) || 0), 0) || order.subtotal;
  const itemsCount = order.items?.reduce((s, i) => s + (Number(i.quantity) || 0), 0) ?? 0;
  const couponCode = x.couponCode ?? (typeof x.coupon === "object" ? x.coupon?.code : x.coupon);
  const couponDiscount = num(x.couponDiscount) || (typeof x.coupon === "object" ? num(x.coupon?.discount) : 0);
  const welcome = num(x.newCustomerDiscount) || num(x.firstOrderDiscount);
  const appFee = num(x.serviceFee) || num(x.appFee) || num(x.platformFee);
  const tax = num(x.tax) || num(x.vat);
  const pickup = order.fulfillment === "pickup";

  const fees: ReceiptLine[] = [{ label: "إجمالي المنتجات", amount: itemsTotal }];
  if (!pickup) fees.push({ label: "رسوم التوصيل", amount: order.deliveryFee || 0 });
  if (appFee) fees.push({ label: "رسوم الخدمة (عمولة التطبيق)", amount: appFee });
  if (num(x.smallOrderFee)) fees.push({ label: "رسوم الطلب الصغير", amount: num(x.smallOrderFee) });
  if (tax) fees.push({ label: x.taxPercent ? `ضريبة القيمة المضافة (${x.taxPercent}%)` : "ضريبة القيمة المضافة", amount: tax });
  if (num(order.tip)) fees.push({ label: "إكرامية الكابتن", amount: num(order.tip) });

  const discounts: ReceiptLine[] = [];
  if (couponDiscount) discounts.push({ label: couponCode ? `كوبون الخصم (${couponCode})` : "كوبون الخصم", amount: couponDiscount, negative: true });
  if (welcome) discounts.push({ label: x.welcomeDiscountPercent ? `خصم عميل جديد (${x.welcomeDiscountPercent}%)` : "خصم عميل جديد", amount: welcome, negative: true });
  if (num(x.plusDiscount)) discounts.push({ label: "خصم AHO Plus", amount: num(x.plusDiscount), negative: true });
  const itemized = discounts.reduce((s, d) => s + d.amount, 0);
  const rest = num(order.discount) - itemized;
  if (rest > 0) discounts.push({ label: discounts.length ? "خصومات أخرى" : "الخصم", amount: rest, negative: true });
  const saved = Math.max(num(order.discount), itemized);

  return {
    orderNo: String(x.orderNumber ?? order._id ?? "").slice(-6).toUpperCase(),
    itemsCount,
    placed: parts(order.createdAt),
    delivered: parts(order.deliveredAt),
    riderName: order.rider?.name,
    customerName: x.customerName ?? x.user?.name,
    payment: paymentLabel(order.paymentMethod),
    pickup,
    fees,
    discounts,
    saved,
  };
}
