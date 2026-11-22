import { expect, test } from "vitest";
import { smartProductImage, storeLogoUrl } from "../images";

test("preview replaces the same pharmacy demo drawings as mobile", () => {
  const image = "https://res.cloudinary.com/eixpu8kq/image/upload/c_limit,w_600/v1/aho/test-pharmacy/medicine.png?_a=test";
  expect(smartProductImage({ _id: "test", name: "بنادول 400 مجم", image }, { type: "pharmacy" })).not.toBe(image);
  expect(storeLogoUrl({ _id: "test", type: "pharmacy", logo: image })).not.toBe(image);
});
test("preview preserves genuine signed pharmacy photos", () => {
  const image = "https://www.aho-eg.com/api/images/product.jpg?signature=abc%2Fdef";
  expect(smartProductImage({ _id: "test", image }, { type: "pharmacy" })).toBe(image);
});