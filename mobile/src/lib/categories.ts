/**
 * Built-in category catalogue.
 *
 * Kept outside `queries.ts` so the repository layer can fall back to it
 * without importing React Query definitions (avoids an import cycle).
 */
export const APP_CATEGORIES = [
  { id: "burger", name: "برجر", nameEn: "Burgers", emoji: "🍔", type: "restaurant" },
  { id: "pizza", name: "بيتزا", nameEn: "Pizza", emoji: "🍕", type: "restaurant" },
  { id: "chicken", name: "دجاج", nameEn: "Chicken", emoji: "🍗", type: "restaurant" },
  { id: "grill", name: "مشويات", nameEn: "Grills", emoji: "🥩", type: "restaurant" },
  { id: "seafood", name: "أسماك", nameEn: "Seafood", emoji: "🐟", type: "restaurant" },
  { id: "koshary", name: "كشري", nameEn: "Koshary", emoji: "🍚", type: "restaurant" },
  { id: "sweets", name: "حلويات", nameEn: "Desserts", emoji: "🍰", type: "bakery" },
  { id: "coffee", name: "قهوة", nameEn: "Coffee", emoji: "☕", type: "coffee" },
  { id: "grocery", name: "سوبر ماركت", nameEn: "Grocery", emoji: "🛒", type: "grocery" },
  { id: "pharmacy", name: "صيدليات", nameEn: "Pharmacy", emoji: "💊", type: "pharmacy" },
] as const;
