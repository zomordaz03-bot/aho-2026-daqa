// Egyptian payment gateway — UI mock only (Paymob-style).
// لا يتم أي اتصال حقيقي ببوابة دفع؛ الشاشة جاهزة للربط لاحقًا.
import { useState } from "react";
import {
  CreditCard,
  Smartphone,
  Store,
  ShieldCheck,
  Loader2,
  CheckCircle2,
  X,
  ArrowLeft,
} from "lucide-react";
import { formatEGP } from "@/lib/format";

export type GatewayMethod = "card" | "mobile_wallet" | "kiosk";

const METHODS: { id: GatewayMethod; label: string; hint: string; icon: typeof CreditCard }[] = [
  { id: "card", label: "بطاقة بنكية", hint: "فيزا / ماستركارد / ميزة", icon: CreditCard },
  {
    id: "mobile_wallet",
    label: "محفظة موبايل",
    hint: "فودافون كاش، إتصالات، أورنج",
    icon: Smartphone,
  },
  { id: "kiosk", label: "فوري / أمان", hint: "ادفع كاش من أقرب منفذ", icon: Store },
];

function refCode() {
  return `AHO${Math.floor(100000 + Math.random() * 899999)}`;
}

export function PaymentGatewaySheet({
  amount,
  onClose,
  onSuccess,
  title = "الدفع الإلكتروني",
}: {
  /** المبلغ بالقروش */
  amount: number;
  onClose: () => void;
  onSuccess: (method: GatewayMethod, reference: string) => void;
  title?: string;
}) {
  const [method, setMethod] = useState<GatewayMethod | null>(null);
  const [step, setStep] = useState<"select" | "form" | "processing" | "done">("select");
  const [card, setCard] = useState({ number: "", name: "", exp: "", cvv: "" });
  const [phone, setPhone] = useState("");
  const [reference] = useState(refCode);

  const pay = () => {
    setStep("processing");
    window.setTimeout(() => {
      setStep("done");
      window.setTimeout(() => onSuccess(method ?? "card", reference), 900);
    }, 1600);
  };

  const cardValid =
    card.number.replace(/\s/g, "").length >= 16 &&
    /^\d{2}\/\d{2}$/.test(card.exp) &&
    card.cvv.length >= 3;
  const phoneValid = /^01\d{9}$/.test(phone);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center">
      <div className="w-full max-w-md rounded-t-3xl bg-background p-5 sm:rounded-3xl">
        <div className="mb-1 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {step === "form" && (
              <button onClick={() => setStep("select")} aria-label="رجوع" className="p-1">
                <ArrowLeft className="h-5 w-5 rotate-180" />
              </button>
            )}
            <h3 className="text-base font-black">{title}</h3>
          </div>
          <button onClick={onClose} aria-label="إغلاق" className="p-1">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-4 flex items-center justify-between rounded-2xl bg-[var(--brand)]/5 px-4 py-3">
          <span className="text-xs font-bold text-muted-foreground">المبلغ المطلوب</span>
          <span className="text-lg font-black text-[var(--brand)]">{formatEGP(amount)}</span>
        </div>

        {step === "select" && (
          <div className="space-y-2">
            {METHODS.map((m) => (
              <button
                key={m.id}
                onClick={() => {
                  setMethod(m.id);
                  setStep("form");
                }}
                className="flex w-full items-center gap-3 rounded-2xl border border-border bg-card p-4 text-start transition hover:border-[var(--brand)]/50"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--brand)]/10">
                  <m.icon className="h-5 w-5 text-[var(--brand)]" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-extrabold">{m.label}</p>
                  <p className="text-[11px] text-muted-foreground">{m.hint}</p>
                </div>
              </button>
            ))}
          </div>
        )}

        {step === "form" && method === "card" && (
          <div className="space-y-3">
            <Field label="رقم البطاقة">
              <input
                inputMode="numeric"
                dir="ltr"
                placeholder="0000 0000 0000 0000"
                value={card.number}
                onChange={(e) =>
                  setCard({
                    ...card,
                    number: e.target.value
                      .replace(/\D/g, "")
                      .slice(0, 16)
                      .replace(/(.{4})/g, "$1 ")
                      .trim(),
                  })
                }
                className="h-12 w-full rounded-xl border border-border bg-card px-3 text-base font-bold focus:outline-none"
              />
            </Field>
            <Field label="اسم حامل البطاقة">
              <input
                value={card.name}
                onChange={(e) => setCard({ ...card, name: e.target.value })}
                placeholder="AHMED MOHAMED"
                dir="ltr"
                className="h-12 w-full rounded-xl border border-border bg-card px-3 text-sm font-bold focus:outline-none"
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="تاريخ الانتهاء">
                <input
                  inputMode="numeric"
                  dir="ltr"
                  placeholder="MM/YY"
                  value={card.exp}
                  onChange={(e) => {
                    const v = e.target.value.replace(/\D/g, "").slice(0, 4);
                    setCard({ ...card, exp: v.length > 2 ? `${v.slice(0, 2)}/${v.slice(2)}` : v });
                  }}
                  className="h-12 w-full rounded-xl border border-border bg-card px-3 text-sm font-bold focus:outline-none"
                />
              </Field>
              <Field label="CVV">
                <input
                  inputMode="numeric"
                  dir="ltr"
                  placeholder="123"
                  value={card.cvv}
                  onChange={(e) =>
                    setCard({ ...card, cvv: e.target.value.replace(/\D/g, "").slice(0, 4) })
                  }
                  className="h-12 w-full rounded-xl border border-border bg-card px-3 text-sm font-bold focus:outline-none"
                />
              </Field>
            </div>
            <PayButton disabled={!cardValid} onClick={pay} amount={amount} />
          </div>
        )}

        {step === "form" && method === "mobile_wallet" && (
          <div className="space-y-3">
            <Field label="رقم المحفظة">
              <input
                inputMode="numeric"
                dir="ltr"
                placeholder="01xxxxxxxxx"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 11))}
                className="h-12 w-full rounded-xl border border-border bg-card px-3 text-base font-bold focus:outline-none"
              />
            </Field>
            <p className="rounded-xl bg-amber-500/10 p-3 text-[11px] font-semibold text-amber-700">
              هيوصلك إشعار على المحفظة، أكّد العملية بالرقم السري خلال دقيقتين.
            </p>
            <PayButton disabled={!phoneValid} onClick={pay} amount={amount} />
          </div>
        )}

        {step === "form" && method === "kiosk" && (
          <div className="space-y-3">
            <div className="rounded-2xl border border-dashed border-border p-5 text-center">
              <p className="text-xs font-bold text-muted-foreground">كود الدفع</p>
              <p
                dir="ltr"
                className="mt-1 text-3xl font-black tracking-[0.2em] text-[var(--brand)]"
              >
                {reference}
              </p>
              <p className="mt-2 text-[11px] text-muted-foreground">
                قول للكاشير «فوري — مدفوعات إلكترونية» واعطيه الكود. الكود صالح 48 ساعة.
              </p>
            </div>
            <PayButton onClick={pay} amount={amount} label="تأكيد السداد" />
          </div>
        )}

        {step === "processing" && (
          <div className="py-10 text-center">
            <Loader2 className="mx-auto h-10 w-10 animate-spin text-[var(--brand)]" />
            <p className="mt-4 text-sm font-bold">جاري تأكيد العملية...</p>
            <p className="mt-1 text-xs text-muted-foreground">من فضلك متقفلش الشاشة</p>
          </div>
        )}

        {step === "done" && (
          <div className="py-10 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
            <p className="mt-3 text-sm font-black">تمت العملية بنجاح</p>
            <p dir="ltr" className="mt-1 text-xs text-muted-foreground">
              {reference}
            </p>
          </div>
        )}

        <p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
          مدفوعات مؤمّنة — واجهة تجريبية للعرض قبل ربط البوابة
        </p>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs font-bold text-muted-foreground">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}

function PayButton({
  disabled,
  onClick,
  amount,
  label,
}: {
  disabled?: boolean;
  onClick: () => void;
  amount: number;
  label?: string;
}) {
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className="mt-2 h-12 w-full rounded-xl bg-[var(--brand)] font-black text-white shadow-brand disabled:opacity-50"
    >
      {label ?? `ادفع ${formatEGP(amount)}`}
    </button>
  );
}
