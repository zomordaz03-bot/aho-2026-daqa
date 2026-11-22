import { medicinePhotoKind, usablePhoto } from "./pharmacy-image-policy";

const photos: Record<"medicine" | "vitamin" | "masks", number> = {
  medicine: require("../../assets/pharmacy/medicine.jpg"),
  vitamin: require("../../assets/pharmacy/vitamin.jpg"),
  masks: require("../../assets/pharmacy/masks.jpg"),
};
const cover: number = require("../../assets/pharmacy/cover.jpg");

export function storePhoto(store: { type?: string; name: string; cover?: string; logo?: string }, logo = false) {
  const pharmacy = store.type === "pharmacy" || /صيدل|pharmacy/i.test(store.name);
  const uri = usablePhoto(logo ? store.logo : store.cover) ?? (pharmacy && !logo ? null : usablePhoto(logo ? store.cover : store.logo));
  return pharmacy ? { uri, bundledFallback: cover } : { uri };
}

export function productPhoto(product: { name: string; image?: string }, store?: { type?: string }) {
  const kind = medicinePhotoKind(product.name) ?? (store?.type === "pharmacy" ? "medicine" : null);
  const uri = usablePhoto(product.image);
  return kind ? { uri, bundledFallback: photos[kind] } : { uri };
}