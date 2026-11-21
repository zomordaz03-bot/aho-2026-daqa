// English forms of proper names that come from server data (areas, governorates,
// categories), so the English UI never shows an Arabic name that has a translation.
import { EGYPT_GOVERNORATES } from "./egypt-governorates";

const AR = /[\u0600-\u06FF]/;
const norm = (s: string) => s.replace(/\s+/g, " ").trim();
const NAMES = new Map<string, string>();
const listeners = new Set<() => void>();

export function registerNames(pairs: Array<[string | undefined | null, string | undefined | null]>) {
  let changed = false;
  for (const [ar, en] of pairs) {
    if (ar && en && AR.test(ar) && !AR.test(en) && NAMES.get(norm(ar)) !== en.trim()) {
      NAMES.set(norm(ar), en.trim());
      changed = true;
    }
  }
  if (changed) listeners.forEach((l) => l());
}

export function englishName(ar: string): string | undefined {
  return NAMES.get(norm(ar));
}

export function onNamesChange(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

registerNames(EGYPT_GOVERNORATES.map((g) => [g.nameAr, g.nameEn]));
