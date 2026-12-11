/** Human-readable basename, never the print engine's random UUID. */
export const RECEIPT_SLOGAN = "Always Here, On-demand";
export function receiptFileName(orderNumber: string): string {
  const safe = orderNumber.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48);
  return `AHO-Receipt${safe ? `-${safe}` : ""}.pdf`;
}
export async function prepareReceiptShare(source: string, directory: string, orderNumber: string, copy: (from: string, to: string) => Promise<void>) {
  const uri = `${directory.replace(/\/?$/, "/")}${receiptFileName(orderNumber)}`;
  await copy(source, uri);
  return uri;
}
