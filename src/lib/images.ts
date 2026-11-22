// Realistic fallback imagery (Unsplash) used when the backend has no
// cover/logo/product photo yet. Deterministic per id so the UI stays stable.

const U = (id: string, w: number, h: number) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&h=${h}&q=80`;

const COVERS: Record<string, string[]> = {
  restaurant: [
    "1517248135467-4c7edcad34c4",
    "1552566626-52f8b828add9",
    "1414235077428-338989a2e8c0",
  ],
  grocery: ["1542838132-92c53300491e", "1578916171728-46686eac8d58", "1604719312566-8912e9227c6a"],
  pharmacy: [
    "1587854692152-cbe660dbde88",
    "1576091160399-112ba8d25d1d",
    "1631549916768-4119b2e5f926",
  ],
  bakery: ["1509440159596-0249088772ff", "1517433670267-08bbd4be890f", "1555507036-ab1f4038808a"],
  coffee: [
    "1495474472287-4d71bcdd2085",
    "1501339847302-ac426a4a7cbb",
    "1442512595331-e89e73853f31",
  ],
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

// Demo/placeholder hosts the backend sometimes sends; treat as "no image".
const PLACEHOLDER_HOSTS = /res\.cloudinary\.com\/demo|placehold|via\.placeholder|dummyimage|loremflickr|picsum|\/aho\/test-pharmacy\/(?:medicine|mask)\.png(?:\?|$)/i;

function isRealImage(url?: string) {
  return !!url && !PLACEHOLDER_HOSTS.test(url);
}

function hash(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h;
}

function pick(list: string[], id: string) {
  return list[hash(id) % list.length];
}

export function storeCoverUrl(
  store: { _id: string; cover?: string; type?: string; name?: string },
  w = 1200,
  h = 500,
) {
  if (isRealImage(store.cover)) return store.cover!;
  const list = COVERS[storeCategory(store)] || COVERS.other;
  return U(pick(list, store._id), w, h);
}

export function storeLogoUrl(
  store: { _id: string; logo?: string; type?: string; name?: string },
  size = 160,
) {
  if (isRealImage(store.logo)) return store.logo!;
  const list = COVERS[storeCategory(store)] || COVERS.other;
  return U(pick(list, store._id + "logo"), size, size);
}

export function productImageUrl(product: { _id: string; image?: string }, w = 600, h = 600) {
  if (isRealImage(product.image)) return product.image!;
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

// Locally-rendered pack shots for common grocery / household items so a
// product never shows an unrelated photo (e.g. rice showing potatoes).
import imgRice from "@/assets/prod-rice.jpg";
import imgOil from "@/assets/prod-oil.jpg";
import imgDishSoap from "@/assets/prod-dishsoap.jpg";
import imgDetergent from "@/assets/prod-detergent.jpg";
import imgSugar from "@/assets/prod-sugar.jpg";
import imgPasta from "@/assets/prod-pasta.jpg";
import imgMilk from "@/assets/prod-milk.jpg";
import imgWater from "@/assets/prod-water.jpg";
import imgTea from "@/assets/prod-tea.jpg";
import imgEggs from "@/assets/prod-eggs.jpg";
import imgFlour from "@/assets/prod-flour.jpg";
import imgTissue from "@/assets/prod-tissue.jpg";
import imgCare from "@/assets/prod-care.jpg";
import imgSnacks from "@/assets/prod-snacks.jpg";
import imgDairy from "@/assets/prod-dairy.jpg";
import imgCanned from "@/assets/prod-canned.jpg";
import imgParacetamol from "@/assets/prod-paracetamol.jpg";
import imgVitaminC from "@/assets/prod-vitaminc.jpg";
import imgMasks from "@/assets/prod-masks.jpg";

// Product photo sets per store category, so a pharmacy never shows a burger.
const PRODUCTS_BY_CAT: Record<string, string[]> = {
  restaurant: PRODUCTS.map((id) => U(id, 800, 800)),
  grocery: [
    imgRice,
    imgOil,
    imgSugar,
    imgPasta,
    imgMilk,
    imgWater,
    imgTea,
    imgEggs,
    imgFlour,
    imgCanned,
    imgDairy,
    imgSnacks,
  ],
  pharmacy: [
    imgParacetamol,
    imgVitaminC,
    imgMasks,
    imgCare,
    imgTissue,
  ],
  bakery: [
    U("1509440159596-0249088772ff", 800, 800),
    U("1555507036-ab1f4038808a", 800, 800),
    U("1486427944299-d1955d23e34d", 800, 800),
    U("1517433670267-08bbd4be890f", 800, 800),
  ],
  coffee: [
    U("1495474472287-4d71bcdd2085", 800, 800),
    U("1461023058943-07fcbe16d735", 800, 800),
    U("1447933601403-0c6688de566e", 800, 800),
    imgTea,
  ],
  other: [
    imgRice,
    imgOil,
    imgSugar,
    imgPasta,
    imgMilk,
    imgWater,
    imgTea,
    imgEggs,
    imgTissue,
    imgCare,
    imgSnacks,
    imgCanned,
  ],
};

// Name → exact image. Ordered: the most specific keywords come first.
const PRODUCT_NAME_HINTS: Array<[RegExp, string]> = [
  // pharmacy / medicine
  [/باراسيتامول|بنادول|سيتال|بيراميدول|paracetamol|panadol/i, imgParacetamol],
  [/فيتامين|مكمل|vitamin|supplement/i, imgVitaminC],
  [/كمامة|كمامات|ماسك|mask/i, imgMasks],
  [/غسول|مطهر|معقم|sanitiz|antiseptic|hand ?wash/i, imgCare],
  [/دواء|أقراص|اقراص|قرص|كبسول|شراب|مضاد حيوي|مسكن|خافض|pills?|tablet|capsule|syrup|antibiotic|medicine/i, imgParacetamol],
  // grocery staples
  [/أرز|ارز|رز\b|rice/i, imgRice],
  [/زيت|oil/i, imgOil],
  [/سكر|sugar/i, imgSugar],
  [/مكرون|معكرون|شعري|pasta|spaghetti|macaroni/i, imgPasta],
  [/دقيق|طحين|flour/i, imgFlour],
  [/لبن|حليب|milk/i, imgMilk],
  [/جبن|زبادي|قشط|زبد|cheese|yogurt|butter/i, imgDairy],
  [/بيض|egg/i, imgEggs],
  [/مياه|ماء|مية|water/i, imgWater],
  [/شاي|tea/i, imgTea],
  [/تون|صلصة|معلب|طماطم معلب|tuna|canned|paste/i, imgCanned],
  [/بسكوت|بسكويت|شيبس|سناك|شوكولات|biscuit|chips|snack|chocolate|wafer/i, imgSnacks],
  // household & care
  [/جلي|صحون|dish|washing[- ]?up/i, imgDishSoap],
  [/مسحوق|منظف|غسيل|كلور|مطهر|detergent|bleach|cleaner/i, imgDetergent],
  [/مناديل|مندي|ورق تواليت|تواليت|tissue|toilet paper|napkin/i, imgTissue],
  [/شامبو|صابون|شاور|معجون|فرشاة|shampoo|soap|shower|toothpaste/i, imgCare],
  // prepared food
  [/برجر|burger/i, U("1568901346375-23c9450c58cd", 800, 800)],
  [/بيتزا|pizza/i, U("1513104890138-7c749659a591", 800, 800)],
  [/شاورما|سندوت|سندويتش|sandwich/i, U("1553909489-cd47e0907980", 800, 800)],
  [/دجاج|فراخ|chicken/i, U("1562967914-608f82629710", 800, 800)],
  [/سلطة|salad/i, U("1512621776951-a57141f2eefd", 800, 800)],
  [/عصير|juice|مشروب|صودا|كولا/i, U("1600271886742-f049cd451bba", 800, 800)],
  [/قهوة|coffee|لاتيه|كابتشينو/i, U("1495474472287-4d71bcdd2085", 800, 800)],
  [/كيك|حلو|تحلية|dessert|cake/i, U("1486427944299-d1955d23e34d", 800, 800)],
];

function hintFor(name?: string) {
  if (!name) return undefined;
  for (const [re, url] of PRODUCT_NAME_HINTS) if (re.test(name)) return url;
  return undefined;
}

/** Smart single image: server image → name match → category set → generic.
 *  Falls back on a hash of id + name so two different products in the same
 *  category don't land on the same photo. */
export function smartProductImage(
  product: { _id: string; image?: string; name?: string },
  store?: { name?: string; type?: string },
  _w = 600,
  _h = 600,
) {
  if (isRealImage(product.image)) return product.image!;
  const hinted = hintFor(product.name);
  if (hinted) return hinted;
  const cat = store ? storeCategory(store) : "other";
  const list = PRODUCTS_BY_CAT[cat] || PRODUCTS_BY_CAT.other;
  return pick(list, `${product._id}|${product.name || ""}`);
}

/** A small realistic gallery for a product (server image first, then fallbacks). */
export function productGallery(
  product: { _id: string; image?: string; images?: string[]; name?: string },
  store?: { name?: string; type?: string },
  count = 4,
): string[] {
  const out: string[] = [];
  if (Array.isArray(product.images)) out.push(...product.images.filter(isRealImage));
  if (isRealImage(product.image) && !out.includes(product.image!)) out.unshift(product.image!);
  if (out.length) return out.slice(0, count);

  const primary = smartProductImage(product, store);
  out.push(primary);
  const cat = store ? storeCategory(store) : "other";
  const list = PRODUCTS_BY_CAT[cat] || PRODUCTS_BY_CAT.other;
  const start = hash(`${product._id}|${product.name || ""}`) % list.length;
  for (let i = 0; out.length < count && i < list.length; i++) {
    const url = list[(start + i) % list.length];
    if (!out.includes(url)) out.push(url);
  }
  return out.slice(0, count);
}
