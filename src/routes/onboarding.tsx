import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronLeft } from "lucide-react";
import { AhoLogo } from "@/components/AhoLogo";

export const Route = createFileRoute("/onboarding")({
  component: OnboardingPage,
  ssr: false,
  head: () => ({
    meta: [
      { title: "ابدأ مع AHO | All Home Order" },
      {
        name: "description",
        content:
          "تعرّف على AHO: آلاف المطاعم والمتاجر القريبة منك مع توصيل سريع وتتبع مباشر لطلبك.",
      },
      { property: "og:title", content: "ابدأ مع AHO | All Home Order" },
      {
        property: "og:description",
        content:
          "تعرّف على AHO: آلاف المطاعم والمتاجر القريبة منك مع توصيل سريع وتتبع مباشر لطلبك.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

const SLIDES = [
  {
    emoji: "🍔",
    title: "آلاف المطاعم بين يديك",
    desc: "اكتشف ألذ المطاعم القريبة منك واطلب ما يحلو لك ببضع نقرات فقط.",
  },
  {
    emoji: "🛵",
    title: "توصيل سريع لباب بيتك",
    desc: "مندوبينا في كل مكان عشان طلبك يوصلك ساخن وفي أسرع وقت.",
  },
  {
    emoji: "📍",
    title: "تابع طلبك لحظة بلحظة",
    desc: "اعرف طلبك فين بالظبط من لحظة التحضير لحد ما يوصل عندك.",
  },
];

function OnboardingPage() {
  const navigate = useNavigate();
  const [i, setI] = useState(0);
  const slide = SLIDES[i];
  const last = i === SLIDES.length - 1;

  const finish = () => {
    try {
      localStorage.setItem("aho_onboarded", "1");
    } catch {
      /* ignore */
    }
    navigate({ to: "/login", replace: true });
  };

  return (
    <div className="min-h-dvh flex flex-col bg-background">
      <header className="flex items-center justify-between px-5 pt-5">
        <button
          type="button"
          onClick={finish}
          className="text-sm font-semibold text-muted-foreground hover:text-foreground transition"
        >
          تخطي
        </button>
        <AhoLogo size={34} />
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-6 text-center">
        <div className="w-[min(78vw,320px)] aspect-square rounded-[2.5rem] bg-[var(--brand)] shadow-brand flex items-center justify-center">
          <span className="text-[clamp(4rem,22vw,7rem)] leading-none select-none">
            {slide.emoji}
          </span>
        </div>

        <h1 className="mt-10 text-2xl sm:text-3xl font-extrabold text-foreground">
          {slide.title}
        </h1>
        <p className="mt-3 max-w-md text-sm sm:text-base text-muted-foreground leading-relaxed">
          {slide.desc}
        </p>

        <div className="mt-8 flex items-center gap-2">
          {SLIDES.map((_, idx) => (
            <button
              key={idx}
              type="button"
              aria-label={`الشريحة ${idx + 1}`}
              onClick={() => setI(idx)}
              className={
                "h-2 rounded-full transition-all " +
                (idx === i
                  ? "w-7 bg-[var(--brand)]"
                  : "w-2 bg-muted-foreground/30")
              }
            />
          ))}
        </div>
      </main>

      <footer className="p-5">
        <button
          type="button"
          onClick={() => (last ? finish() : setI(i + 1))}
          className="w-full h-14 rounded-full bg-[var(--brand)] text-[var(--brand-foreground)] font-bold text-base shadow-brand hover:opacity-95 active:scale-[0.99] transition flex items-center justify-center gap-2"
        >
          {last ? "يلا نبدأ" : "التالي"}
          <ChevronLeft className="h-5 w-5" />
        </button>
      </footer>
    </div>
  );
}
