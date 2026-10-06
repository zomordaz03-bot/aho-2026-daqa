import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { getAccessToken } from "@/lib/api";
import { markOnboarded } from "@/lib/onboarding";
import p76 from "@/assets/promo/p76.json";
import p72 from "@/assets/promo/p72.json";
import p69 from "@/assets/promo/p69.json";

export const Route = createFileRoute("/onboarding")({
  component: OnboardingPage,
  ssr: false,
  head: () => ({
    meta: [
      { title: "ابدأ مع AHO | All Home Order" },
      {
        name: "description",
        content:
          "تعرّف على AHO: أبليكيشن طلبات بيغطي كل محافظات مصر. آلاف المطاعم والمتاجر القريبة منك مع توصيل سريع وتتبع مباشر لطلبك.",
      },
      { property: "og:title", content: "ابدأ مع AHO | All Home Order" },
      {
        property: "og:description",
        content:
          "تعرّف على AHO: أبليكيشن طلبات بيغطي كل محافظات مصر. آلاف المطاعم والمتاجر القريبة منك مع توصيل سريع وتتبع مباشر لطلبك.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

const P = (id: string) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&h=1800&q=80`;

const SLIDES = [
  {
    id: "dakahlia",
    image: p76.url,
    title: "توصيل لكل محافظات\nمصر",
    desc: "AHO اتعمل مخصوص لكل بيت في مصر.. أي حاجة تخص بيتك تطلبها من مكان واحد وتوصلك لحد باب البيت.",
  },
  {
    id: "shops",
    image: p72.url,
    title: "اشتري أونلاين\nمن محلات مدينتك",
    desc: "شوف المنتجات والأسعار والعروض الخاصة، واطلبها مباشرة من التطبيق بسهولة وأمان.",
  },
  {
    id: "delivery",
    image: p69.url,
    title: "توصيل سريع\nوتتبع لحظة بلحظة",
    desc: "مندوبينا منتشرين في كل مراكز المحافظة، وهتعرف طلبك فين بالظبط لحد ما يوصل عندك.",
  },
];

function OnboardingPage() {
  const navigate = useNavigate();
  const router = useRouter();
  const [i, setI] = useState(0);
  const [exiting, setExiting] = useState(false);
  const slide = SLIDES[i];
  const last = i === SLIDES.length - 1;

  const target = () => (getAccessToken() ? "/home" : "/login");

  useEffect(() => {
    void router.preloadRoute({ to: target() }).catch(() => {});
  }, [router]);

  const finish = () => {
    if (exiting) return;
    markOnboarded();
    const to = target();
    setExiting(true);
    void router.preloadRoute({ to }).catch(() => {});
    window.setTimeout(() => navigate({ to, replace: true }), 260);
  };

  const next = () => (last ? finish() : setI(i + 1));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" && i > 0) setI(i - 1);
      if (e.key === "ArrowRight" && !last) setI(i + 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [i, last]);

  return (
    <div
      className={`relative min-h-dvh overflow-hidden bg-black onboarding-root${
        exiting ? " is-leaving" : ""
      }`}
    >
      <style>{`
        .onboarding-root {
          transition: opacity .26s ease, transform .26s cubic-bezier(.22,1,.36,1), filter .26s ease;
        }
        .onboarding-root.is-leaving {
          opacity: 0; transform: scale(1.04) translateY(-8px); filter: blur(2px); pointer-events: none;
        }
        @keyframes obIn { 0% { opacity: 0; transform: translateY(18px) } 100% { opacity: 1; transform: none } }
        .ob-in { animation: obIn .45s cubic-bezier(.22,1,.36,1) both; }
        @media (prefers-reduced-motion: reduce) {
          .onboarding-root, .onboarding-root.is-leaving { transition: none; transform: none; filter: none }
          .ob-in { animation: none }
        }
      `}</style>

      {/* Background photos */}
      {SLIDES.map((s, idx) => (
        <img
          key={s.id}
          src={s.image}
          alt=""
          aria-hidden={idx !== i}
          className={`absolute inset-0 h-full w-full object-cover object-top transition-all duration-700 ${
            idx === i ? "opacity-100 scale-100" : "opacity-0 scale-105"
          }`}
        />
      ))}
      <div className="absolute inset-0 bg-linear-to-t from-black/90 via-transparent to-transparent" />
      

      {/* Content */}
      <div className="absolute bottom-0 start-0 end-0 z-10 mx-auto w-full max-w-lg px-6 pb-8">
        {/* Dots */}
        <div className="mb-6 flex justify-end gap-2.5">
          {SLIDES.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              aria-label={`الشريحة ${idx + 1}`}
              onClick={() => setI(idx)}
              className={`h-3.5 rounded-full transition-all duration-300 ${
                idx === i ? "w-8 bg-white" : "w-3.5 bg-white/45"
              }`}
            />
          ))}
        </div>

        <h1 className="sr-only">{slide.title}</h1>

        <div className="mt-8 flex items-center gap-3">
          <button
            type="button"
            onClick={next}
            className="h-14 flex-1 rounded-2xl bg-[var(--brand)] text-base font-black text-white shadow-brand transition hover:brightness-110 active:scale-[0.98]"
          >
            {last ? "إبدأ الآن" : "التالي"}
          </button>
          <button
            type="button"
            onClick={finish}
            aria-label="تخطي شاشة الترحيب"
            className="h-14 rounded-2xl border border-white/25 bg-white/10 px-7 text-sm font-black text-white backdrop-blur-md transition hover:bg-white/20 active:scale-95"
          >
            تخطي
          </button>
        </div>
      </div>
    </div>
  );
}

export default OnboardingPage;
