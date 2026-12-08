import restaurants from "@/assets/sections/restaurants-photo.webp.asset.json";
import market from "@/assets/sections/market-photo.webp.asset.json";
import pharmacy from "@/assets/sections/pharmacy-photo.webp.asset.json";
import cafe from "@/assets/sections/cafe-photo.webp.asset.json";
import other from "@/assets/sections/other.webp.asset.json";
import all from "@/assets/sections/all.webp.asset.json";

export const MAIN_SECTIONS = [
  { id: "restaurant", type: "restaurant", name: "مطاعم", nameEn: "Restaurants", image: restaurants.url },
  { id: "grocery", type: "grocery", name: "ماركت", nameEn: "Market", image: market.url },
  { id: "pharmacy", type: "pharmacy", name: "صيدليات", nameEn: "Pharmacies", image: pharmacy.url },
  { id: "coffee", type: "coffee", name: "كافيهات", nameEn: "Cafés", image: cafe.url },
  { id: "other", type: "other", name: "أخرى", nameEn: "Other", image: other.url },
] as const;

export const ALL_SECTION_IMAGE = all.url;