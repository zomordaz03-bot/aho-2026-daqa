import { useEffect, useSyncExternalStore } from "react";

export type ThemeMode = "light" | "dark" | "system";
export type Lang = "ar" | "en";

export type Prefs = {
  theme: ThemeMode;
  lang: Lang;
  notifications: boolean;
  sounds: boolean;
};

const KEY = "aho.prefs.v1";
const DEFAULTS: Prefs = { theme: "system", lang: "ar", notifications: true, sounds: true };

let state: Prefs = DEFAULTS;
let hydrated = false;
const listeners = new Set<() => void>();

function read(): Prefs {
  if (typeof window === "undefined") return DEFAULTS;
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...DEFAULTS, ...(JSON.parse(raw) as Partial<Prefs>) } : DEFAULTS;
  } catch {
    return DEFAULTS;
  }
}

function apply(p: Prefs) {
  if (typeof document === "undefined") return;
  const prefersDark =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-color-scheme: dark)").matches;
  const dark = p.theme === "dark" || (p.theme === "system" && prefersDark);
  document.documentElement.classList.toggle("dark", Boolean(dark));
  document.documentElement.lang = p.lang;
  document.documentElement.dir = p.lang === "ar" ? "rtl" : "ltr";
}

function commit(next: Prefs) {
  state = next;
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  }
  apply(next);
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function usePrefs(): Prefs {
  const p = useSyncExternalStore(
    subscribe,
    () => state,
    () => DEFAULTS
  );
  useEffect(() => {
    if (!hydrated) {
      hydrated = true;
      state = read();
      apply(state);
      listeners.forEach((fn) => fn());
    }
  }, []);
  return p;
}

export const prefsActions = {
  set(patch: Partial<Prefs>) {
    commit({ ...state, ...patch });
  },
  get() {
    return state;
  },
};

/* ---------------- lightweight i18n ---------------- */

const DICT = {
  categories: { ar: "الأقسام", en: "Categories" },
  restaurants: { ar: "المطاعم والمتاجر", en: "Restaurants & Stores" },
  search: { ar: "البحث", en: "Search" },
  offers: { ar: "العروض", en: "Offers" },
  favorites: { ar: "المفضلة", en: "Favorites" },
  addresses: { ar: "عناوين التوصيل", en: "Delivery addresses" },
  settings: { ar: "الإعدادات", en: "Settings" },
  privacy: { ar: "سياسة الخصوصية", en: "Privacy Policy" },
  terms: { ar: "الشروط والأحكام", en: "Terms & Conditions" },
  currentOrders: { ar: "الطلبات الحالية", en: "Current orders" },
  orderHistory: { ar: "الطلبات السابقة", en: "Order history" },
  retry: { ar: "إعادة المحاولة", en: "Retry" },
  addToCart: { ar: "أضف للسلة", en: "Add to cart" },
  loading: { ar: "جاري التحميل...", en: "Loading..." },
} as const;

export type TKey = keyof typeof DICT;

export function t(key: TKey, lang: Lang = state.lang): string {
  return DICT[key][lang];
}

export function useT() {
  const { lang } = usePrefs();
  return (key: TKey) => t(key, lang);
}
