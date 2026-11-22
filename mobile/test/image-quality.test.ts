import { expect, test } from "bun:test";
import { clearImageUrl } from "../src/lib/image-quality";

test("known photo CDN requests full-detail renditions instead of tiny thumbnails", () => {
  const url = new URL(clearImageUrl("https://images.unsplash.com/photo-example?auto=format&w=400&q=70"));
  expect(url.searchParams.get("w")).toBe("1600");
  expect(url.searchParams.get("q")).toBe("90");
});

test("already larger images are never reduced", () => {
  const url = new URL(clearImageUrl("https://images.unsplash.com/photo-example?w=2400&q=100"));
  expect(url.searchParams.get("w")).toBe("2400");
  expect(url.searchParams.get("q")).toBe("100");
});

test("backend and signed image references are preserved byte for byte", () => {
  const uri = "https://www.aho-eg.com/api/images/item.jpg?w=200&signature=abc%2Fdef";
  expect(clearImageUrl(uri)).toBe(uri);
  expect(clearImageUrl("local-image.png")).toBe("local-image.png");
});