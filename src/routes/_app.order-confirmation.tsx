import { createFileRoute, Link } from "@tanstack/react-router";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { formatEGP } from "@/lib/format";
import { PageHeader } from "@/components/PageHeader";
import { CheckCircle2, Clock, Home, ReceiptText, Wallet } from "lucide-react";

const searchSchema = z.object({
  total: fallback(z.number(), 0).default(0),
  wallet: fallback(z.boolean(), false).default(false),
  eta: fallback(z.number(), 35).default(35),
  store: fallback(z.string(), "").default(""),
});

export const Route = createFileRoute("/_app/order-confirmation")({
  head: () => ({
    meta: [
      { title: "تم تأكيد الطلب — AHO" },
      {
        name: "description",
        content: "طلبك اتأكد بنجاح — تابع حالة التحضير والتوصيل لحظة بلحظة مع AHO.",
      },
      { property: "og:title", content: "تم تأكيد الطلب — AHO" },
      { property: "og:description", content: "طلبك في الطريق إليك من AHO." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  validateSearch: zodValidator(searchSchema),
  component: OrderConfirmationPage,
});

function OrderConfirmationPage() {
  const { total, wallet, eta, store } = Route.useSearch();

  return (
    <div>
      <PageHeader title="تم تأكيد الطلب" backTo="/home" />
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-5 pb-12 pt-10 text-center">
      <span className="mb-5 flex h-24 w-24 items-center justify-center rounded-full bg-brand-gradient shadow-brand">
        <CheckCircle2 className="h-12 w-12 text-white" />
      </span>

      <h1 className="text-xl font-black">تم تأكيد طلبك 🎉</h1>
      <p className="mt-2 max-w-sm text-xs font-semibold leading-relaxed text-muted-foreground">
        {store ? `${store} استلم طلبك و` : "المتجر استلم طلبك و"}هيبدأ التحضير حالًا، وهنبعتلك إشعار
        مع كل تحديث.
      </p>

      <div className="mt-6 w-full max-w-sm space-y-2 rounded-3xl border border-border bg-card p-4 text-start shadow-sm">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-xs font-bold text-muted-foreground">
            <ReceiptText className="h-4 w-4" /> إجمالي الطلب
          </span>
          <span className="text-sm font-black text-[var(--brand)]">{formatEGP(total)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-xs font-bold text-muted-foreground">
            <Wallet className="h-4 w-4" /> طريقة الدفع
          </span>
          <span className="text-xs font-black">{wallet ? "AHO Pay" : "كاش عند الاستلام"}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-xs font-bold text-muted-foreground">
            <Clock className="h-4 w-4" /> وقت التوصيل المتوقع
          </span>
          <span className="text-xs font-black">{eta} دقيقة</span>
        </div>
      </div>

      <div className="mt-6 grid w-full max-w-sm gap-2">
        <Link
          to="/orders"
          className="rounded-full bg-brand-gradient py-3 text-sm font-black text-white shadow-brand"
        >
          تتبع الطلب
        </Link>
        <Link
          to="/home"
          search={{ q: "", type: "all", category: "", open: false }}
          className="flex items-center justify-center gap-2 rounded-full border border-border bg-card py-3 text-sm font-black"
        >
          <Home className="h-4 w-4" /> الرجوع للرئيسية
        </Link>
      </div>
    </div>
    </div>
  );
}
