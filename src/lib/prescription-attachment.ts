export type PrescriptionPhoto = { image: string };

/** Photo stays in memory; never persist medical images in browser cart storage. */
export function prescriptionOrderFields(id?: string) {
  return id ? { prescriptionId: id } : {};
}

export function prescriptionRequestOnly(itemCount: number, photo?: PrescriptionPhoto) {
  return itemCount === 0 && Boolean(photo);
}

export function validatePrescriptionImage(image: string) {
  if (image.length > 7_000_000) return false;
  const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(image);
  if (!match) return false;
  try {
    const bytes = atob(match[2]);
    if (match[1] === "jpeg") return bytes.startsWith("\xff\xd8\xff");
    if (match[1] === "png") return bytes.startsWith("\x89PNG\r\n\x1a\n");
    return bytes.startsWith("RIFF") && bytes.slice(8, 12) === "WEBP";
  } catch {
    return false;
  }
}