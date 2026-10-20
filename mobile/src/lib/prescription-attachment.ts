export type PrescriptionPhoto = { image: string };

export function prescriptionOrderFields(id?: string) {
  return id ? { prescriptionId: id } : {};
}

export function prescriptionRequestOnly(itemCount: number, photo?: PrescriptionPhoto) {
  return itemCount === 0 && Boolean(photo);
}