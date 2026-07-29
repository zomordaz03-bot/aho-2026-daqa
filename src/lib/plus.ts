// AHO Plus subscription state.
// يحاول يقرأ من الباك اند، ولو الـ endpoint لسه مش متاح بيرجع لتخزين محلي.
import { api } from "./api";

const KEY = "aho_plus_subscription";

export type PlusPlanId = "monthly" | "yearly";

export type PlusPlan = {
  id: PlusPlanId;
  nameAr: string;
  /** integer piasters */
  price: number;
  /** integer piasters — السعر قبل الخصم (اختياري) */
  compareAt?: number;
  periodAr: string;
  noteAr: string;
  badgeAr?: string;
};

export const PLUS_PLANS: PlusPlan[] = [
  {
    id: "monthly",
    nameAr: "اشتراك شهري",
    price: 4900,
    periodAr: "/ شهر",
    noteAr: "أول شهر مجاني، تقدر تلغي في أي وقت",
  },
  {
    id: "yearly",
    nameAr: "اشتراك سنوي",
    price: 39900,
    compareAt: 58800,
    periodAr: "/ سنة",
    noteAr: "وفّر أكتر من 30% لو دفعت سنوي",
    badgeAr: "الأوفر",
  },
];

export type PlusStatus = {
  active: boolean;
  planId?: PlusPlanId;
  /** ISO date */
  renewsAt?: string;
  startedAt?: string;
  autoRenew: boolean;
  /** إحصائيات المزايا */
  savedPiasters: number;
  freeDeliveries: number;
};

const DEFAULT_STATUS: PlusStatus = {
  active: false,
  autoRenew: true,
  savedPiasters: 0,
  freeDeliveries: 0,
};

function readLocal(): PlusStatus {
  if (typeof window === "undefined") return DEFAULT_STATUS;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return DEFAULT_STATUS;
    return { ...DEFAULT_STATUS, ...(JSON.parse(raw) as Partial<PlusStatus>) };
  } catch {
    return DEFAULT_STATUS;
  }
}

function writeLocal(s: PlusStatus): PlusStatus {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(s));
    } catch {
      // ignore
    }
  }
  return s;
}

export async function fetchPlusStatus(): Promise<PlusStatus> {
  try {
    const res = await api<{ data?: PlusStatus } | PlusStatus>(
      "/customer/plus/status",
    );
    const data = (res as { data?: PlusStatus })?.data ?? (res as PlusStatus);
    if (data && typeof data.active === "boolean") return writeLocal({ ...DEFAULT_STATUS, ...data });
  } catch {
    // endpoint لسه مش جاهز — نكمل محليًا
  }
  return readLocal();
}

export async function subscribePlus(planId: PlusPlanId): Promise<PlusStatus> {
  try {
    const res = await api<{ data?: PlusStatus } | PlusStatus>(
      "/customer/plus/subscribe",
      { method: "POST", body: JSON.stringify({ planId }) },
    );
    const data = (res as { data?: PlusStatus })?.data ?? (res as PlusStatus);
    if (data && typeof data.active === "boolean") return writeLocal({ ...DEFAULT_STATUS, ...data });
  } catch {
    // fallback محلي
  }
  const now = new Date();
  const renews = new Date(now);
  if (planId === "yearly") renews.setFullYear(renews.getFullYear() + 1);
  else renews.setMonth(renews.getMonth() + 1);

  const prev = readLocal();
  return writeLocal({
    ...prev,
    active: true,
    planId,
    autoRenew: true,
    startedAt: now.toISOString(),
    renewsAt: renews.toISOString(),
  });
}

export async function cancelPlus(): Promise<PlusStatus> {
  try {
    const res = await api<{ data?: PlusStatus } | PlusStatus>(
      "/customer/plus/cancel",
      { method: "POST" },
    );
    const data = (res as { data?: PlusStatus })?.data ?? (res as PlusStatus);
    if (data && typeof data.active === "boolean") return writeLocal({ ...DEFAULT_STATUS, ...data });
  } catch {
    // fallback محلي
  }
  const prev = readLocal();
  return writeLocal({ ...prev, active: false, autoRenew: false });
}

export function formatArabicDate(iso?: string): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("ar-EG", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return "—";
  }
}

export function daysLeft(iso?: string): number | null {
  if (!iso) return null;
  const ms = new Date(iso).getTime() - Date.now();
  if (Number.isNaN(ms)) return null;
  return Math.max(0, Math.ceil(ms / 86_400_000));
}
