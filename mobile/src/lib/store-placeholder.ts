/** Calm per-type artwork used when the server sends no store cover or logo. */
export type StorePlaceholder = { icon: string; tint: string; color: string };

const BY_TYPE: Record<string, StorePlaceholder> = {
  restaurant: { icon: "silverware-fork-knife", tint: "#FFF1E3", color: "#E07A00" },
  grocery: { icon: "cart-outline", tint: "#E6F6EC", color: "#1F8A4C" },
  pharmacy: { icon: "pill", tint: "#E6F0FF", color: "#1D5BD8" },
  coffee: { icon: "coffee-outline", tint: "#F3EAE2", color: "#7A4B2A" },
  bakery: { icon: "cupcake", tint: "#FDEBF1", color: "#C2406E" },
};
const OTHER: StorePlaceholder = { icon: "storefront-outline", tint: "#EEF1F6", color: "#4B5B78" };

export function storePlaceholder(type: string | undefined, name = ""): StorePlaceholder {
  if (type && BY_TYPE[type]) return BY_TYPE[type];
  if (/صيدل|pharmacy/i.test(name)) return BY_TYPE.pharmacy!;
  return OTHER;
}
