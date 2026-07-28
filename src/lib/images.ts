// Realistic fallback imagery (Unsplash) used when the backend has no
// cover/logo/product photo yet. Deterministic per id so the UI stays stable.

const U = (id: string, w: number, h: number) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&h=${h}&q=80`;

const COVERS: Record<string, string[]> = {
  restaurant: ["1517248135467-4c7edcad34c4", "1552566626-52f8b828add9", "1414235077428-338989a2e8c0"],
  grocery: ["1542838132-92c53300491e", "1578916171728-46686eac8d58", "1604719312566-8912e9227c6a"],
  pharmacy: ["1587854692152-cbe660dbde88", "1576091160399-112ba8d25d1d", "1631549916768-4119b2e5f926"],
  bakery: ["1509440159596-0249088772ff", "1517433670267-08bbd4be890f", "1555507036-ab1f4038808a"],
  coffee: ["1495474472287-4d71bcdd2085", "1501339847302-ac426a4a7cbb", "1442512595331-e89e73853f31"],
  other: ["1441986300917-64674bd600d8", "1481437156560-3205f6a55735", "1519567241046-7f570eee3ce6"],
};

const PRODUCTS = [
  "1568901346375-23c9450c58cd",
  "1565299624946-b28f40a0ae38",
  "1546069901-ba9599a7e63c",
  "1567620905732-2d1ec7ab7445",
  "1540189549336-e6e99c3679fe",
  "1482049016688-2d3e1b311543",
  "1476224203421-9ac39bcb3327",
  "1504674900247-0877df9cc836",
];

function hash(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h;
}

function pick(list: string[], id: string) {
  return list[hash(id) % list.length];
}

export function storeCoverUrl(store: { _id: string; cover?: string; type?: string; name?: string }, w = 1200, h = 500) {
  if (store.cover) return store.cover;
  const list = COVERS[storeCategory(store)] || COVERS.other;
  return U(pick(list, store._id), w, h);
}

export function storeLogoUrl(store: { _id: string; logo?: string; type?: string; name?: string }, size = 160) {
  if (store.logo) return store.logo;
  const list = COVERS[storeCategory(store)] || COVERS.other;
  return U(pick(list, store._id + "logo"), size, size);
}

export function productImageUrl(product: { _id: string; image?: string }, w = 600, h = 600) {
  if (product.image) return product.image;
  return U(pick(PRODUCTS, product._id), w, h);
}

/* ---------------- Smart fallbacks ---------------- */

// Keyword → category, for when the backend doesn't send a `type`.
const NAME_HINTS: Array<[RegExp, string]> = [
  [/صيدل|pharm|دواء/i, "pharmacy"],
  [/بقال|سوبر|ماركت|grocer|market|خضار|فاكهة/i, "grocery"],
  [/مخبز|فرن|حلوان|حلويات|باتيسري|bakery|cake|كيك/i, "bakery"],
  [/قهوة|كافيه|كوفي|coffee|cafe|شاي/i, "coffee"],
  [/مطعم|برجر|بيتزا|شاورما|كشري|دجاج|فراخ|grill|restaurant|burger|pizza/i, "restaurant"],
];

export function storeCategory(store: { name?: string; type?: string }) {
  if (store.type && COVERS[store.type]) return store.type;
  const name = store.name || "";
  for (const [re, cat] of NAME_HINTS) if (re.test(name)) return cat;
  return "other";
}

// Product photo sets per store category, so a pharmacy never shows a burger.
const PRODUCTS_BY_CAT: Record<string, string[]> = {
  restaurant: PRODUCTS,
  grocery: ["1542838132-92c53300491e", "1610832958506-aa56368176cf", "1518977676601-b53f82aba655", "1590779033100-9f60a05a013d"],
  pharmacy: ["1584308666744-24d5c474f2ae", "1471864190281-a93a3070b6de", "1550572017-edd951b55104", "1587854692152-cbe660dbde88"],
  bakery: ["1509440159596-0249088772ff", "1555507036-ab1f4038808a", "1486427944299-d1955d23e34d", "1517433670267-08bbd4be890f"],
  coffee: ["1495474472287-4d71bcdd2085", "1461023058943-07fcbe16d735", "1447933601403-0c6688de566e", "1442512595331-e89e73853f31"],
  other: PRODUCTS,
};

const PRODUCT_NAME_HINTS: Array<[RegExp, string]> = [
  [/برجر|burger/i, "1568901346375-23c9450c58cd"],
  [/بيتزا|pizza/i, "1513104890138-7c749659a591"],
  [/شاورما|سندوت|sandwich/i, "1553909489-cd47e0907980"],
  [/دجاج|فراخ|chicken/i, "1562967914-608f82629710"],
  [/سلطة|salad/i, "1512621776951-a57141f2eefd"],
  [/عصير|juice|مشروب/i, "1600271886742-f049cd451bba"],
  [/قهوة|coffee|لاتيه/i, "1495474472287-4d71bcdd2085"],
  [/كيك|حلو|dessert|cake/i, "1486427944299-d1955d23e34d"],
];

/** Smart single image: server image → name match → category set → generic. */
export function smartProductImage(
  product: { _id: string; image?: string; name?: string },
  store?: { name?: string; type?: string },
  w = 600,
  h = 600
) {
  if (product.image) return product.image;
  for (const [re, id] of PRODUCT_NAME_HINTS)
    if (re.test(product.name || "")) return U(id, w, h);
  const cat = store ? storeCategory(store) : "other";
  const list = PRODUCTS_BY_CAT[cat] || PRODUCTS;
  return U(pick(list, product._id), w, h);
}

/** A small realistic gallery for a product (server image first, then fallbacks). */
export function productGallery(
  product: { _id: string; image?: string; images?: string[]; name?: string },
  store?: { name?: string; type?: string },
  count = 4
): string[] {
  const out: string[] = [];
  if (Array.isArray(product.images)) out.push(...product.images.filter(Boolean));
  if (product.image && !out.includes(product.image)) out.unshift(product.image);
  const cat = store ? storeCategory(store) : "other";
  const list = PRODUCTS_BY_CAT[cat] || PRODUCTS;
  const start = hash(product._id) % list.length;
  const hinted = PRODUCT_NAME_HINTS.find(([re]) => re.test(product.name || ""))?.[1];
  if (hinted && out.length === 0) out.push(U(hinted, 1000, 1000));
  for (let i = 0; out.length < count && i < list.length; i++) {
    const url = U(list[(start + i) % list.length], 1000, 1000);
    if (!out.includes(url)) out.push(url);
  }
  return out.slice(0, count);
}
