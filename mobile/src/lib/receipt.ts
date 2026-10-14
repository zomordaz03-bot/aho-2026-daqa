import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { ORDER_STATUS_AR, formatDate, formatEGP } from "./format";
import type { Order } from "./types";

/** Simple RTL invoice document used for the PDF export. */
export function receiptHtml(order: Order, storeName: string) {
  const rows = (order.items ?? [])
    .map(
      (i) => `<tr>
        <td>${i.quantity}× ${escape(i.name)}${
          i.selectedOptions?.length
            ? `<div class="muted">${escape(i.selectedOptions.join("، "))}</div>`
            : ""
        }</td>
        <td class="num">${formatEGP(i.price * i.quantity)}</td>
      </tr>`,
    )
    .join("");

  const line = (label: string, value: string, bold = false) =>
    `<div class="line${bold ? " bold" : ""}"><span>${label}</span><span>${value}</span></div>`;

  return `<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8" />
  <style>
    body { font-family: -apple-system, "Helvetica Neue", sans-serif; padding: 28px; color: #111827; }
    h1 { color: #1D4ED8; margin: 0; font-size: 28px; }
    .sub { color: #6B7280; font-size: 13px; margin-bottom: 18px; }
    table { width: 100%; border-collapse: collapse; margin: 12px 0; }
    td { padding: 8px 0; border-bottom: 1px solid #E5E7EB; font-size: 14px; }
    .num { text-align: left; white-space: nowrap; font-weight: 700; }
    .muted { color: #6B7280; font-size: 12px; }
    .line { display: flex; justify-content: space-between; padding: 5px 0; font-size: 14px; }
    .bold { font-weight: 800; font-size: 16px; border-top: 2px solid #1D4ED8; margin-top: 6px; padding-top: 10px; }
    .box { border: 1px solid #E5E7EB; border-radius: 12px; padding: 14px; margin-top: 16px; }
    .tag { display:inline-block; background:#F59E0B22; color:#B45309; border-radius:999px; padding:4px 10px; font-size:12px; }
  </style></head><body>
    <h1>AHO</h1>
    <div class="sub">All Home Orders — أول تطبيق توصيل يغطي كل مصر</div>
    <span class="tag">${escape(ORDER_STATUS_AR[order.status] ?? order.status)}</span>
    <div class="box">
      ${line("المتجر", escape(storeName))}
      ${line("رقم الطلب", `#${order._id.slice(-6)}`)}
      ${line("التاريخ", formatDate(order.createdAt))}
      ${order.address ? line("العنوان", escape(order.address.line1)) : ""}
    </div>
    <table>${rows}</table>
    ${line("إجمالي المنتجات", formatEGP(order.subtotal))}
    ${line("رسوم التوصيل", formatEGP(order.deliveryFee))}
    ${order.tip ? line("إكرامية الكابتن", formatEGP(order.tip)) : ""}
    ${order.discount ? line("الخصم", `- ${formatEGP(order.discount)}`) : ""}
    ${line("الإجمالي المدفوع", formatEGP(order.total), true)}
    <p class="muted" style="margin-top:24px">شكراً لطلبك من AHO 💙</p>
  </body></html>`;
}

/** Renders the invoice to a PDF file and opens the native share sheet. */
export async function shareReceiptPdf(html: string) {
  const { uri } = await Print.printToFileAsync({ html });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { mimeType: "application/pdf", UTI: "com.adobe.pdf" });
  } else {
    await Print.printAsync({ uri });
  }
  return uri;
}

function escape(value: string) {
  return String(value).replace(
    /[<>&]/g,
    (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" })[c] ?? c,
  );
}
