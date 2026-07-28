/**
 * Branded QR poster generator.
 *
 * Produces a print-ready AHO frame around the install QR — brand colours,
 * wordmark, slogan and platform labels — as vector (SVG) or raster (PNG).
 * The same markup backs both formats, so print and screen stay identical.
 */
import QRCode from "qrcode";

const BRAND = "#1D4ED8";
const ACCENT = "#F59E0B";
const INK = "#0F172A";

const W = 900;
const H = 1220;

/** Renders the QR matrix as a single SVG path (crisp at any scale). */
function qrPath(url: string, size: number, x: number, y: number) {
  const qr = QRCode.create(url, { errorCorrectionLevel: "H" });
  const count = qr.modules.size;
  const data = qr.modules.data;
  const cell = size / count;
  let d = "";
  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (!data[r * count + c]) continue;
      const px = x + c * cell;
      const py = y + r * cell;
      d += `M${px.toFixed(2)} ${py.toFixed(2)}h${cell.toFixed(2)}v${cell.toFixed(2)}h-${cell.toFixed(2)}z`;
    }
  }
  return d;
}

/** Apple mark, drawn as vector so the poster carries no bitmap dependencies. */
const APPLE_GLYPH =
  "M17.6 13.4c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.8-2.1-1.6-.2-3.1.9-3.9.9-.8 0-2.1-.9-3.4-.9-1.8 0-3.4 1-4.3 2.6-1.8 3.2-.5 7.9 1.3 10.5.9 1.3 1.9 2.7 3.2 2.6 1.3-.1 1.8-.8 3.3-.8 1.5 0 2 .8 3.4.8 1.4 0 2.3-1.3 3.2-2.6 1-1.5 1.4-2.9 1.4-3-.1 0-2.6-1-2.6-4.1zM15.1 5.8c.7-.9 1.2-2.1 1.1-3.3-1 0-2.3.7-3.1 1.6-.7.8-1.2 2-1.1 3.2 1.2.1 2.4-.6 3.1-1.5z";
/** Android mark. */
const ANDROID_GLYPH =
  "M6 10.5h16v9.8a1.4 1.4 0 0 1-1.4 1.4H7.4A1.4 1.4 0 0 1 6 20.3zM3.4 10.5c.8 0 1.4.6 1.4 1.4v5.5a1.4 1.4 0 1 1-2.8 0v-5.5c0-.8.6-1.4 1.4-1.4zm21.2 0c.8 0 1.4.6 1.4 1.4v5.5a1.4 1.4 0 1 1-2.8 0v-5.5c0-.8.6-1.4 1.4-1.4zM9.6 22.9h2.8v3.4a1.4 1.4 0 1 1-2.8 0zm6 0h2.8v3.4a1.4 1.4 0 1 1-2.8 0zM8.6 4.2l-1.2-2a.5.5 0 1 1 .9-.5l1.2 2.1A9.4 9.4 0 0 1 14 3c1.6 0 3.1.3 4.5.9l1.2-2.1a.5.5 0 1 1 .9.5l-1.2 2c2 1.2 3.4 3.1 3.6 5.3H5c.2-2.2 1.6-4.1 3.6-5.3zm1.5 3.1a.9.9 0 1 0 0-1.8.9.9 0 0 0 0 1.8zm7.8 0a.9.9 0 1 0 0-1.8.9.9 0 0 0 0 1.8z";

function platformBadge(x: number, glyph: string, label: string, sub: string) {
  return `
  <g transform="translate(${x} 962)">
    <rect width="340" height="150" rx="34" fill="#ffffff" opacity="0.08"/>
    <rect width="340" height="150" rx="34" fill="none" stroke="#ffffff" stroke-opacity="0.28" stroke-width="2"/>
    <g transform="translate(38 44) scale(2.1)" fill="#ffffff">
      <path d="${glyph}"/>
    </g>
    <text x="120" y="72" font-family="Cairo, Segoe UI, Helvetica, Arial, sans-serif" font-size="40" font-weight="800" fill="#ffffff">${label}</text>
    <text x="120" y="110" font-family="Cairo, Segoe UI, Helvetica, Arial, sans-serif" font-size="26" font-weight="600" fill="#ffffff" opacity="0.75">${sub}</text>
  </g>`;
}

/** Full branded poster markup for the given install URL. */
export function buildQrPosterSvg(url: string) {
  const qrSize = 470;
  const qrX = (W - qrSize) / 2;
  const qrY = 372;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="AHO install QR">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#2563EB"/>
      <stop offset="1" stop-color="${BRAND}"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <circle cx="70" cy="80" r="180" fill="#ffffff" opacity="0.06"/>
  <circle cx="${W - 40}" cy="${H - 60}" r="220" fill="${ACCENT}" opacity="0.18"/>

  <text x="${W / 2}" y="150" text-anchor="middle" font-family="Cairo, Segoe UI, Helvetica, Arial, sans-serif" font-size="104" font-weight="900" letter-spacing="6" fill="#ffffff">AHO</text>
  <text x="${W / 2}" y="200" text-anchor="middle" font-family="Cairo, Segoe UI, Helvetica, Arial, sans-serif" font-size="30" font-weight="700" letter-spacing="10" fill="${ACCENT}">ALL HOME ORDER</text>
  <text x="${W / 2}" y="272" text-anchor="middle" font-family="Cairo, Segoe UI, Helvetica, Arial, sans-serif" font-size="38" font-weight="800" fill="#ffffff">امسح الكود وحمّل التطبيق</text>
  <text x="${W / 2}" y="322" text-anchor="middle" font-family="Cairo, Segoe UI, Helvetica, Arial, sans-serif" font-size="26" font-weight="600" fill="#ffffff" opacity="0.85">أول تطبيق طلبات في محافظة الدقهلية</text>

  <rect x="${qrX - 40}" y="${qrY - 40}" width="${qrSize + 80}" height="${qrSize + 80}" rx="48" fill="#ffffff"/>
  <rect x="${qrX - 22}" y="${qrY - 22}" width="${qrSize + 44}" height="${qrSize + 44}" rx="34" fill="none" stroke="${ACCENT}" stroke-width="6"/>
  <path d="${qrPath(url, qrSize, qrX, qrY)}" fill="${BRAND}" shape-rendering="crispEdges"/>

  ${platformBadge(70, APPLE_GLYPH, "iPhone", "iOS / iPadOS")}
  ${platformBadge(490, ANDROID_GLYPH, "Android", "Chrome")}

  <text x="${W / 2}" y="1168" text-anchor="middle" font-family="Cairo, Segoe UI, Helvetica, Arial, sans-serif" font-size="24" font-weight="600" fill="#ffffff" opacity="0.8">${url.replace(/^https?:\/\//, "")}</text>
  <rect x="0" y="${H - 14}" width="${W}" height="14" fill="${ACCENT}"/>
  <rect x="0" y="0" width="${W}" height="0" fill="${INK}"/>
</svg>`;
}

function triggerDownload(href: string, filename: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export function downloadQrSvg(url: string, filename = "aho-install-qr.svg") {
  const blob = new Blob([buildQrPosterSvg(url)], { type: "image/svg+xml;charset=utf-8" });
  const href = URL.createObjectURL(blob);
  triggerDownload(href, filename);
  setTimeout(() => URL.revokeObjectURL(href), 4000);
}

/** Rasterises the same poster at 2x for print-quality PNG output. */
export async function downloadQrPng(url: string, filename = "aho-install-qr.png", scale = 2) {
  const svg = buildQrPosterSvg(url);
  const source = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
  try {
    const img = new Image();
    img.crossOrigin = "anonymous";
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("render failed"));
      img.src = source;
    });
    const canvas = document.createElement("canvas");
    canvas.width = W * scale;
    canvas.height = H * scale;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas unavailable");
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const href = canvas.toDataURL("image/png");
    triggerDownload(href, filename);
  } finally {
    URL.revokeObjectURL(source);
  }
}
