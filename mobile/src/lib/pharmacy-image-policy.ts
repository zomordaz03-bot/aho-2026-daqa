/** Only known demo artwork is replaced; genuine/signed backend photos stay intact. */
export function usablePhoto(uri?: string | null): string | null {
  if (!uri) return null;
  if (/res\.cloudinary\.com\/demo\/|placehold|dummyimage|picsum/i.test(uri)) return null;
  if (/\/aho\/test-pharmacy\/(medicine|mask)\.png(?:\?|$)/i.test(uri)) return null;
  return uri;
}

export function medicinePhotoKind(name: string): "medicine" | "vitamin" | "masks" | null {
  if (/كمام|mask/i.test(name)) return "masks";
  if (/فيتامين|مكمل|vitamin|supplement/i.test(name)) return "vitamin";
  if (/بنادول|باراسيتامول|دواء|أقراص|اقراص|كبسول|مسكن|panadol|paracetamol|medicine|tablet/i.test(name)) return "medicine";
  return null;
}