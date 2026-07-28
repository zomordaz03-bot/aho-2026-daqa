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

export function storeCoverUrl(store: { _id: string; cover?: string; type?: string }, w = 1200, h = 500) {
  if (store.cover) return store.cover;
  const list = COVERS[store.type || "other"] || COVERS.other;
  return U(pick(list, store._id), w, h);
}

export function storeLogoUrl(store: { _id: string; logo?: string; type?: string }, size = 160) {
  if (store.logo) return store.logo;
  const list = COVERS[store.type || "other"] || COVERS.other;
  return U(pick(list, store._id + "logo"), size, size);
}

export function productImageUrl(product: { _id: string; image?: string }, w = 600, h = 600) {
  if (product.image) return product.image;
  return U(pick(PRODUCTS, product._id), w, h);
}
