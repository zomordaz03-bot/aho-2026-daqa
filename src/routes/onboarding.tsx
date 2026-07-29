import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ChevronLeft, MapPin, Bike, Star, Utensils } from "lucide-react";
import { AhoLogo } from "@/components/AhoLogo";
import { getAccessToken } from "@/lib/api";


export const Route = createFileRoute("/onboarding")({
  component: OnboardingPage,
  ssr: false,
  head: () => ({
    meta: [
      { title: "ابدأ مع AHO | All Home Order" },
      {
        name: "description",
        content:
          "تعرّف على AHO: أول أبليكيشن طلبات في محافظة الدقهلية. آلاف المطاعم والمتاجر القريبة منك مع توصيل سريع وتتبع مباشر لطلبك.",
      },
      { property: "og:title", content: "ابدأ مع AHO | All Home Order" },
      {
        property: "og:description",
        content:
          "تعرّف على AHO: أول أبليكيشن طلبات في محافظة الدقهلية. آلاف المطاعم والمتاجر القريبة منك مع توصيل سريع وتتبع مباشر لطلبك.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

const SLIDES = [
  {
    id: "dakahlia",
    emoji: "🏠",
    icon: Star,
    title: "أول أبليكيشن توصيل في الدقهلية",
    desc: "AHO أول أبليكيشن توصيل اتعمل مخصوص لأهل الدقهلية. أي حاجة تخص بيتك تطلبها من مكان واحد وتوصلك لحد باب البيت.",
    badge: "19 مركز ومدينة | خدمة 24/7",
    color: "var(--brand-accent)",
  },
  {
    id: "restaurants",
    emoji: "🍔",
    icon: Utensils,
    title: "آلاف المطاعم بين يديك",
    desc: "أحلى مطاعم وكافيهات المنصورة وطلخا وميت غمر وكل المراكز.. اختار اللي نفسك فيه واطلبه في ثواني.",
    color: "var(--brand)",
  },
  {
    id: "delivery",
    emoji: "🛵",
    icon: Bike,
    title: "توصيل سريع لحد باب بيتك",
    desc: "مندوبينا منتشرين في شوارع الدقهلية، عشان طلبك يوصلك سخن وفي أسرع وقت.",
    color: "var(--brand-accent)",
  },
  {
    id: "track",
    emoji: "📍",
    icon: MapPin,
    title: "تابع طلبك لحظة بلحظة",
    desc: "هتعرف طلبك فين بالظبط من وهو بيتحضّر لحد ما المندوب يوصل عندك.",
    color: "var(--brand)",
  },
];


function OnboardingPage() {
  const navigate = useNavigate();
  const router = useRouter();
  const [i, setI] = useState(0);
  const [direction, setDirection] = useState(1);
  const [exiting, setExiting] = useState(false);
  const slide = SLIDES[i];
  const last = i === SLIDES.length - 1;

  const target = () => (getAccessToken() ? "/home" : "/login");

  // Warm the next screen (route chunk + data) while the user is still reading,
  // so the transition lands on a painted page instead of an empty one.
  useEffect(() => {
    void router.preloadRoute({ to: target() }).catch(() => {});
  }, [router]);

  const finish = () => {
    if (exiting) return;
    try {
      localStorage.setItem("aho_onboarded", "1");
    } catch {
      /* ignore */
    }
    const to = target();
    setExiting(true);
    void router.preloadRoute({ to }).catch(() => {});
    window.setTimeout(() => {
      navigate({ to, replace: true });
    }, 260);
  };

  const goTo = (idx: number) => {
    if (idx === i) return;
    setDirection(idx > i ? 1 : -1);
    setI(idx);
  };

  const next = () => {
    if (last) finish();
    else goTo(i + 1);
  };

  // Auto-advance disabled so users can read; keyboard support kept for accessibility.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" && i > 0) goTo(i - 1);
      if (e.key === "ArrowRight" && !last) goTo(i + 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [i, last]);

  return (
    <div
      className={`min-h-dvh flex flex-col bg-background overflow-hidden onboarding-root${
        exiting ? " is-leaving" : ""
      }`}
    >

      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0) rotate(0deg); }
          50% { transform: translateY(-10px) rotate(2deg); }
        }
        @keyframes popIn {
          0% { opacity: 0; transform: scale(0.92) translateY(12px); }
          100% { opacity: 1; transform: scale(1) translateY(0); }
        }
        @keyframes slideTextIn {
          0% { opacity: 0; transform: translateX(16px); }
          100% { opacity: 1; transform: translateX(0); }
        }
        .animate-float { animation: float 4s ease-in-out infinite; }
        .animate-pop { animation: popIn 0.5s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
        .animate-slide-text { animation: slideTextIn 0.45s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
        .onboarding-slide {
          transition: opacity 0.35s ease, transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .onboarding-root {
          transition: opacity 0.26s ease, transform 0.26s cubic-bezier(0.22, 1, 0.36, 1), filter 0.26s ease;
          will-change: opacity, transform;
        }
        .onboarding-root.is-leaving {
          opacity: 0;
          transform: scale(1.04) translateY(-8px);
          filter: blur(2px);
          pointer-events: none;
        }
        @media (prefers-reduced-motion: reduce) {
          .onboarding-root, .onboarding-root.is-leaving {
            transition: none;
            transform: none;
            filter: none;
          }
        }

      `}</style>

      <header className="flex items-center justify-between px-5 pt-6 pb-2">
        <button
          type="button"
          onClick={finish}
          aria-label="تخطي شاشة الترحيب والدخول للتطبيق"
          className="flex items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2 text-sm font-bold text-foreground shadow-sm transition-all hover:border-[var(--brand)]/40 hover:text-[var(--brand)] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
        >
          تخطي
          <ChevronLeft className="h-4 w-4" />
        </button>
        <AhoLogo size={36} />
      </header>


      <div className="px-5">
        <div className="mx-auto flex w-fit items-center gap-2 rounded-full border border-[var(--brand)]/20 bg-[var(--brand)]/10 px-3.5 py-1.5 text-[11px] font-bold text-[var(--brand)]">
          <MapPin className="h-3.5 w-3.5" />
          أول أبليكيشن توصيل في محافظة الدقهلية
        </div>
      </div>


      <main className="flex-1 flex flex-col items-center justify-center px-6 text-center relative">
        {/* Progress line */}
        <div className="absolute top-4 left-6 right-6 h-1 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-brand-gradient transition-all duration-500 rounded-full"
            style={{ width: `${((i + 1) / SLIDES.length) * 100}%` }}
          />
        </div>

        <div className="w-full max-w-sm">
          {/* Illustration card */}
          <div
            key={slide.id}
            className="onboarding-slide animate-pop mx-auto w-[min(72vw,280px)] aspect-square rounded-[2.5rem] bg-brand-gradient shadow-brand flex items-center justify-center relative overflow-hidden"
            style={{ direction: "ltr" }}
          >
            {/* Soft glow orbs */}
            <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-white/10 blur-2xl" />
            <div className="absolute -bottom-10 -left-10 w-40 h-40 rounded-full bg-brand-accent/20 blur-2xl" />

            <span className="animate-float relative z-10 text-[clamp(5rem,24vw,8rem)] leading-none select-none drop-shadow-lg">
              {slide.emoji}
            </span>

            {/* Decorative icon */}
            <div className="absolute top-5 left-5 p-2 rounded-full bg-white/15 backdrop-blur-sm">
              <slide.icon className="h-5 w-5 text-white/90" />
            </div>
          </div>

          {/* Title */}
          <h1
            key={`${slide.id}-title`}
            className="animate-slide-text mt-10 text-[1.65rem] sm:text-3xl font-extrabold text-foreground leading-tight"
          >
            {slide.title}
          </h1>

          {/* Description */}
          <p
            key={`${slide.id}-desc`}
            className="animate-slide-text mt-3 max-w-xs mx-auto text-sm sm:text-base text-muted-foreground leading-relaxed"
            style={{ animationDelay: "0.08s" }}
          >
            {slide.desc}
          </p>

          {/* Special badge for Dakahlia slide */}
          {slide.badge && (
            <div
              key={`${slide.id}-badge`}
              className="animate-pop mt-4 inline-flex items-center gap-1.5 rounded-full bg-brand-accent/15 px-3 py-1.5 text-xs font-bold text-[var(--brand-accent-foreground)] border border-[var(--brand-accent)]/20"
              style={{ animationDelay: "0.15s" }}
            >
              <MapPin className="h-3.5 w-3.5" />
              {slide.badge}
            </div>
          )}
        </div>

        {/* Pagination dots */}
        <div className="mt-10 flex items-center gap-2.5">
          {SLIDES.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              aria-label={`الشريحة ${idx + 1}`}
              onClick={() => goTo(idx)}
              className="group relative h-2 rounded-full transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
              style={{
                width: idx === i ? 40 : 10,
                backgroundColor:
                  idx === i ? "var(--brand)" : "var(--muted-foreground)",
                opacity: idx === i ? 1 : 0.3,
              }}
            >
              {idx === i && (
                <span className="absolute inset-0 rounded-full bg-[var(--brand)] animate-pulse opacity-30" />
              )}
            </button>
          ))}
        </div>
      </main>

      <footer className="p-5 pb-8">
        <button
          type="button"
          onClick={next}
          className="w-full h-14 rounded-full bg-brand-gradient text-[var(--brand-foreground)] font-bold text-base shadow-brand hover:shadow-lg hover:opacity-95 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
        >
          {last ? "يلا اطلب الآن" : "التالي"}
          <ChevronLeft className="h-5 w-5" />
        </button>

        {!last && (
          <button
            type="button"
            onClick={finish}
            className="mt-3 w-full rounded-full py-2 text-sm font-bold text-muted-foreground transition-colors hover:text-[var(--brand)]"
          >
            تخطي المقدمة والدخول على طول
          </button>
        )}

        <p className="mt-3 text-xs text-center text-muted-foreground">
          {last ? "جاهزين نوصلك كل حاجة تخص بيتك" : `الخطوة ${i + 1} من ${SLIDES.length}`}
        </p>
      </footer>

    </div>
  );
}

export default OnboardingPage;
