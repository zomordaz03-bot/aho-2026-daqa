/**
 * Main store sections and food shortcuts use bundled square artwork for offline use.
 * Section names follow the official order: مطاعم - ماركت - صيدليات - كافيهات - أخرى.
 */
export const MAIN_SECTIONS = [
  { id: "restaurant", type: "restaurant", name: "مطاعم", nameEn: "Restaurants", image: require("../../assets/categories/restaurants-photo.webp") },
  { id: "grocery", type: "grocery", name: "ماركت", nameEn: "Market", image: require("../../assets/categories/market-photo.webp") },
  { id: "pharmacy", type: "pharmacy", name: "صيدليات", nameEn: "Pharmacies", image: require("../../assets/categories/pharmacy-photo.webp") },
  { id: "coffee", type: "coffee", name: "كافيهات", nameEn: "Cafés", image: require("../../assets/categories/cafe-photo.webp") },
  { id: "other", type: "other", name: "أخرى", nameEn: "Other", image: require("../../assets/categories/other-3d.webp") },
] as const;

/** Food-only shortcuts on the home page — no pharmacies or non-food items here. */
export const FOOD_CATEGORIES = [
  { id: "burger", name: "برجر", image: require("../../assets/food/burger.webp") },
  { id: "pizza", name: "بيتزا", image: require("../../assets/food/pizza.webp") },
  { id: "chicken", name: "دجاج", image: require("../../assets/food/chicken.webp") },
  { id: "grill", name: "مشويات", image: require("../../assets/food/grill.webp") },
  { id: "seafood", name: "أسماك", image: require("../../assets/food/seafood.webp") },
  { id: "sweets", name: "حلويات", image: require("../../assets/food/sweets.webp") },
  { id: "juice", name: "عصائر", image: require("../../assets/food/juice.webp") },
  { id: "healthy", name: "صحي", image: require("../../assets/food/healthy.webp") },
] as const;
