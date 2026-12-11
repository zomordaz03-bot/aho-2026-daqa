import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import * as FileSystem from "expo-file-system";
import { prepareReceiptShare, RECEIPT_SLOGAN } from "./receipt-share";
import { ORDER_STATUS_AR, formatEGP } from "./format";
import { receiptDetails } from "./receipt-details";
import type { Order } from "./types";
import { trHtml } from "./translate-core";
import { BRAND, BRAND_ON, ACCENT, ACCENT_CONTAINER, ACCENT_CONTAINER_ON } from "./brand-colors";

/** Professional RTL invoice used for the PDF export. */
export function receiptHtml(order: Order, storeName: string) {
  const d = receiptDetails(order);
  const rows = (order.items ?? [])
    .map(
      (i) => `<tr>
        <td class="q">${i.quantity}×</td>
        <td>${escape(i.name)}${
          i.selectedOptions?.length ? `<div class="muted">${escape(i.selectedOptions.join("، "))}</div>` : ""
        }<div class="muted">${formatEGP(i.price)} للقطعة</div></td>
        <td class="num">${formatEGP(i.price * i.quantity)}</td>
      </tr>`,
    )
    .join("");

  const line = (label: string, value: string, cls = "") =>
    `<div class="line ${cls}"><span>${label}</span><span>${value}</span></div>`;
  const cell = (label: string, value?: string) =>
    value ? `<div class="cell"><div class="k">${label}</div><div class="v">${escape(value)}</div></div>` : "";
  const cancelled = order.status === "cancelled";

  return `<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8" />
  <style>
    * { box-sizing: border-box; }
    body { font-family: -apple-system, "Helvetica Neue", sans-serif; margin: 0; padding: 24px; color: #111827; background: #fff; }
    .head { background: ${BRAND}; color: ${BRAND_ON}; border-bottom: 3px solid ${ACCENT}; border-radius: 18px; padding: 20px 22px; display: flex; justify-content: space-between; align-items: center; }
    .head h1 { margin: 0; font-size: 30px; letter-spacing: 1px; }
    .head .s { font-size: 12px; opacity: .85; }
    .head .inv { text-align: left; font-size: 12px; }
    .head .inv b { display: block; font-size: 18px; }
    .tag { display:inline-block; margin-top: 14px; border-radius:999px; padding:5px 12px; font-size:12px; font-weight:700; background:${cancelled ? "#FEE2E2" : "#DCFCE7"}; color:${cancelled ? "#B91C1C" : "#047857"}; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 14px; }
    .cell { border: 1px solid #E5E7EB; border-radius: 12px; padding: 10px 12px; }
    .k { color: #6B7280; font-size: 11px; margin-bottom: 3px; }
    .v { font-weight: 700; font-size: 13px; }
    .full { grid-column: 1 / -1; }
    h2 { font-size: 15px; margin: 22px 0 6px; color: ${BRAND}; }
    table { width: 100%; border-collapse: collapse; }
    td { padding: 9px 0; border-bottom: 1px dashed #E5E7EB; font-size: 13px; vertical-align: top; }
    .q { width: 34px; font-weight: 800; color: ${BRAND}; }
    .num { text-align: left; white-space: nowrap; font-weight: 700; }
    .muted { color: #6B7280; font-size: 11px; margin-top: 2px; }
    .line { display: flex; justify-content: space-between; padding: 6px 0; font-size: 13px; }
    .neg span:last-child { color: #047857; font-weight: 700; }
    .total { font-weight: 900; font-size: 18px; border-top: 2px solid ${BRAND}; margin-top: 8px; padding-top: 12px; }
    .saved { background: ${ACCENT_CONTAINER}; color: ${ACCENT_CONTAINER_ON}; border-radius: 12px; padding: 10px; text-align: center; font-weight: 700; margin-top: 12px; font-size: 13px; }
    .foot { margin-top: 26px; text-align: center; color: #6B7280; font-size: 11px; border-top: 1px solid #E5E7EB; padding-top: 14px; }
  </style></head><body>
    <div class="head">
      <div><h1>AHO</h1><div class="s">All Home Orders — أول تطبيق توصيل يغطي كل مصر</div></div>
      <div class="inv">فاتورة ضريبية مبسطة<b>#${d.orderNo}</b></div>
    </div>
    <span class="tag">${escape(ORDER_STATUS_AR[order.status] ?? order.status)}</span>

    <div class="grid">
      ${cell("المتجر", storeName)}
      ${cell("طريقة الدفع", d.payment)}
      ${cell("تاريخ الطلب", d.placed ? `${d.placed.day}، ${d.placed.date}` : undefined)}
      ${cell("ساعة الطلب", d.placed?.time)}
      ${d.delivered ? cell(d.pickup ? "تاريخ الاستلام" : "تاريخ التوصيل", `${d.delivered.day}، ${d.delivered.date}`) : ""}
      ${d.delivered ? cell(d.pickup ? "ساعة الاستلام" : "ساعة التوصيل", d.delivered.time) : ""}
      ${d.pickup ? cell("طريقة الاستلام", "استلام من المتجر") : cell("الكابتن", d.riderName)}
      ${cell("اسم العميل", d.customerName)}
      ${!d.pickup && order.address ? `<div class="cell full"><div class="k">عنوان التوصيل</div><div class="v">${escape([order.address.line1, order.address.line2].filter(Boolean).join("، "))}</div></div>` : ""}
    </div>

    <h2>المنتجات (${d.itemsCount} قطعة)</h2>
    <table>${rows}</table>

    <h2>تفاصيل الحساب</h2>
    ${d.fees.map((f) => line(f.label, formatEGP(f.amount))).join("")}
    ${d.discounts.map((f) => line(f.label, `- ${formatEGP(f.amount)}`, "neg")).join("")}
    ${line("الإجمالي المدفوع", formatEGP(order.total), "total")}
    ${d.saved ? `<div class="saved">لقد وفّرت ${formatEGP(d.saved)} في الطلب ده 🎉</div>` : ""}

    <div class="foot">${RECEIPT_SLOGAN}<br/>للمساعدة: من داخل التطبيق ← الدعم · aho-eg.com</div>
  </body></html>`;
}

/** Renders the invoice to a PDF file and opens the native share sheet. */
export async function shareReceiptPdf(html: string, orderNumber: string) {
  const printed = await Print.printToFileAsync({ html: trHtml(html) });
  const directory = FileSystem.cacheDirectory;
  if (!directory) throw new Error("Receipt storage is unavailable");
  const uri = await prepareReceiptShare(printed.uri, directory, orderNumber, (from, to) => FileSystem.copyAsync({ from, to }));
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
