import { expect, test } from "bun:test";
import { medicinePhotoKind, usablePhoto } from "../src/lib/pharmacy-image-policy";

test("known pharmacy demo drawings and unrelated sample photos are not product photos", () => {
  expect(usablePhoto("https://res.cloudinary.com/eixpu8kq/image/upload/c_limit,w_600/v1/aho/test-pharmacy/medicine.png?_a=abc")).toBeNull();
  expect(usablePhoto("https://res.cloudinary.com/demo/image/upload/samples/food/spices.jpg")).toBeNull();
});
test("genuine signed product photos are preserved", () => {
  const uri = "https://www.aho-eg.com/api/photos/medicine.jpg?signature=abc%2Fdef";
  expect(usablePhoto(uri)).toBe(uri);
});
test("medicines and masks use their matching photo families", () => {
  expect(medicinePhotoKind("بنادول 400 مجم")).toBe("medicine");
  expect(medicinePhotoKind("كمامات طبية")).toBe("masks");
  expect(medicinePhotoKind("فيتامين سي 1000mg")).toBe("vitamin");
});