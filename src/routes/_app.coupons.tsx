import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { PageHeader } from "@/components/PageHeader";
import { Copy, Ticket, Check } from "lucide-react";

export const Route = createFileRoute("/_app/coupons")({
  head: () => ({
    meta: [
      { title: "القسائم والكوبونات — AHO" },
      {
        name: "description",
        content:
          "كل أكواد الخصم والقسائم المتاحة لطلبات AHO في محافظة الدقهلية في مكان واحد.",
      },
      { property: "og:title", content: "القسائم والكوبونات — AHO" },
      {
        property: "og:description",
        content: "اكواد خصم وتوصيل مجاني على طلباتك من متاجر الدقهلية.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CouponsPage,
});

type Coupon = {
  code: string;
  title: string;
  description?: string;
  expiresAt?: string;
};

const FALLBACK: Coupon[] = [
  { code: "AHO50", title: "خصم 50 ج.م", description: "على أول طلب من AHO بحد أدنى 150 ج.م" },
  { code: "FREEDEL", title: "توصيل مجاني", description: "على أي طلب من متاجر المنصورة" },
  { code: "AHO15", title: "خصم 15%", description: "بحد أقصى 40 ج.م على طلبات المطاعم" },
];

function CouponsPage() {
  const [copied, setCopied] = useState<string | null>(null);

  const q = useQuery({
    queryKey: ["coupons"],
    queryFn: async () => {
      try {
        const res = await api<Coupon[]>("/customer/coupons");
        return res?.length ? res : FALLBACK;
      } catch {
        return FALLBACK;
      }
    },
  });

  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      /* ignore */
    }
    setCopied(code);
    toast.success(`تم نسخ الكود ${code}`);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div className="pb-6">
      <PageHeader title="القسائم والكوبونات" subtitle="استخدمها في السلة قبل الدفع" />

      <div className="space-y-3 px-5">
        {q.isLoading &&
          [0, 1, 2].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-muted" />
          ))}

        {q.data?.map((c) => (
          <div
            key={c.code}
            className="flex items-center gap-3 rounded-2xl border border-dashed border-[var(--brand)]/40 bg-card p-4"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--brand-accent)]/15 text-[var(--brand-accent)]">
              <Ticket className="h-6 w-6" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-extrabold">{c.title}</p>
              {c.description && (
                <p className="mt-0.5 text-xs text-muted-foreground">{c.description}</p>
              )}
              <p className="mt-1 text-xs font-black tracking-widest text-[var(--brand)]">
                {c.code}
              </p>
            </div>
            <button
              onClick={() => copy(c.code)}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted text-[var(--brand)]"
              aria-label="نسخ الكود"
            >
              {copied === c.code ? (
                <Check className="h-4 w-4" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </button>
          </div>
        ))}

        <Link
          to="/cart"
          className="mt-2 flex h-12 items-center justify-center rounded-2xl bg-[var(--brand)] text-sm font-black text-primary-foreground"
        >
          روح للسلة وطبّق الكود
        </Link>
      </div>
    </div>
  );
}
