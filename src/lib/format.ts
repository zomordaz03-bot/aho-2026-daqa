// Format piasters -> "12.50 ج.م"
export function formatEGP(piasters: number): string {
  const egp = (piasters || 0) / 100;
  return `${egp.toLocaleString("ar-EG", {
    minimumFractionDigits: egp % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })} ج.م`;
}

export function formatPhone(phone: string): string {
  return phone.replace(/^\+20/, "0");
}
