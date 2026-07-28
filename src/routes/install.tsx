/**
 * AHO — install landing.
 *
 * A single scannable entry point: the QR resolves here, the visitor picks the
 * platform, and the app installs to the home screen without exposing the
 * underlying web URL flow.
 */
import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import {
  Apple,
  Check,
  Download,
  Loader2,
  Share,
  Smartphone,
  SquarePlus,
  MoreVertical,
} from "lucide-react";
import { AhoLogo } from "@/components/AhoLogo";
import { downloadQrPng, downloadQrSvg } from "@/lib/qr-poster";


export const Route = createFileRoute("/install")({
  component: InstallPage,
  ssr: false,
  head: () => ({
    meta: [
      { title: "حمّل تطبيق AHO — تثبيت على الآيفون والأندرويد" },
      {
        name: "description",
        content:
          "امسح الكود أو اضغط زر الآيفون أو الأندرويد لتثبيت تطبيق AHO على شاشتك الرئيسية في ثوانٍ.",
      },
      { property: "og:title", content: "حمّل تطبيق AHO" },
      {
        property: "og:description",
        content: "ثبّت AHO على الآيفون أو الأندرويد بضغطة واحدة — أول تطبيق طلبات في الدقهلية.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

const PUBLIC_ORIGIN = "https://aho-2026-daqa.lovable.app";
const PUBLIC_HOST = "aho-2026-daqa.lovable.app";

type Platform = "ios" | "android" | "desktop";

interface DeviceInfo {
  platform: Platform;
  /** iOS only installs from Safari; other engines need a hand-off hint. */
  iosSafari: boolean;
  standalone: boolean;
}

/**
 * Single source of truth for platform routing on this page. iPadOS reports a
 * desktop UA, so touch points disambiguate it from a real Mac.
 */
function detectDevice(): DeviceInfo {
  if (typeof navigator === "undefined") {
    return { platform: "desktop", iosSafari: false, standalone: false };
  }
  const ua = navigator.userAgent;
  const isIOS =
    /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/.test(ua);
  const iosSafari = isIOS && !/CriOS|FxiOS|EdgiOS|OPiOS|Instagram|FBAN|FBAV/.test(ua);
  const standalone =
    (typeof window !== "undefined" &&
      window.matchMedia?.("(display-mode: standalone)").matches) ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return {
    platform: isIOS ? "ios" : isAndroid ? "android" : "desktop",
    iosSafari,
    standalone: Boolean(standalone),
  };
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}


function useInstallPrompt() {
  const deferred = useRef<BeforeInstallPromptEvent | null>(null);
  const [ready, setReady] = useState(false);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      deferred.current = e as BeforeInstallPromptEvent;
      setReady(true);
    };
    const onInstalled = () => {
      setInstalled(true);
      setReady(false);
      deferred.current = null;
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    if (detectDevice().standalone) setInstalled(true);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    const evt = deferred.current;
    if (!evt) return "unavailable" as const;
    await evt.prompt();
    const { outcome } = await evt.userChoice;
    deferred.current = null;
    setReady(false);
    return outcome;
  }, []);

  return { ready, installed, promptInstall };
}

const IOS_STEPS = [
  { icon: Share, text: "اضغط زر المشاركة في شريط Safari بالأسفل" },
  { icon: SquarePlus, text: "اختر «إضافة إلى الشاشة الرئيسية»" },
  { icon: Check, text: "اضغط «إضافة» — هيظهر أيقونة AHO زي أي تطبيق" },
];

const IOS_BROWSER_STEP = {
  icon: Apple,
  text: "افتح الرابط في متصفح Safari أولاً (التثبيت على iOS من Safari فقط)",
};

const ANDROID_STEPS = [
  { icon: MoreVertical, text: "افتح القائمة (⋮) في Chrome" },
  { icon: Download, text: "اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»" },
  { icon: Check, text: "أكّد التثبيت — هيتفتح كتطبيق مستقل" },
];

function InstallPage() {
  const { ready, installed, promptInstall } = useInstallPrompt();
  const [qr, setQr] = useState<string | null>(null);
  const [sheet, setSheet] = useState<Exclude<Platform, "desktop"> | null>(null);
  const [busy, setBusy] = useState(false);
  // Detection runs after mount so the markup matches on hydration.
  const [device, setDevice] = useState<DeviceInfo>({
    platform: "desktop",
    iosSafari: false,
    standalone: false,
  });
  const [showBoth, setShowBoth] = useState(false);

  useEffect(() => {
    setDevice(detectDevice());
  }, []);


  // The QR must always resolve to the public production domain. Preview and
  // sandbox origins are gated behind a login, which is what made scans land on
  // a "page not found" screen.
  const installUrl = useMemo(() => {
    if (typeof window === "undefined") return `${PUBLIC_ORIGIN}/install`;
    const host = window.location.hostname;
    const isPublic = host === PUBLIC_HOST || (!host.includes("preview") && !host.includes("localhost") && !host.includes("lovableproject"));
    return `${isPublic ? window.location.origin : PUBLIC_ORIGIN}/install`;
  }, []);

  useEffect(() => {
    if (!installUrl) return;
    QRCode.toDataURL(installUrl, {
      width: 640,
      margin: 1,
      errorCorrectionLevel: "H",
      color: { dark: "#1D4ED8", light: "#FFFFFF" },
    })
      .then(setQr)
      .catch(() => setQr(null));
  }, [installUrl]);

  // Scanning the QR lands here on a phone: start the install automatically.
  // Android gets the native prompt as soon as the browser offers it; iOS has no
  // programmatic install API, so the Add-to-Home-Screen steps open by themselves.
  const auto = useRef(false);
  useEffect(() => {
    if (auto.current || installed) return;
    if (device.platform === "ios") {
      auto.current = true;
      const t = setTimeout(() => setSheet("ios"), 600);
      return () => clearTimeout(t);
    }
    if (device.platform === "android" && ready) {
      auto.current = true;
      setBusy(true);
      promptInstall()
        .then((outcome) => {
          if (outcome !== "accepted") setSheet("android");
        })
        .finally(() => setBusy(false));
    }
  }, [ready, installed, promptInstall, device.platform]);

  const handle = async (platform: Exclude<Platform, "desktop">) => {
    if (platform === "android" && ready) {
      setBusy(true);
      const outcome = await promptInstall();
      setBusy(false);
      if (outcome === "accepted") return;
      if (outcome === "dismissed") return;
    }
    setSheet(platform);
  };

  const steps =
    sheet === "ios"
      ? device.platform === "ios" && !device.iosSafari
        ? [IOS_BROWSER_STEP, ...IOS_STEPS]
        : IOS_STEPS
      : ANDROID_STEPS;

  const showIos = showBoth || device.platform !== "android";
  const showAndroid = showBoth || device.platform !== "ios";
  const detected = !showBoth && device.platform !== "desktop";


  return (
    <main className="relative min-h-screen overflow-hidden bg-primary">
      <div className="pointer-events-none absolute -top-24 -start-24 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-32 -end-20 h-80 w-80 rounded-full bg-accent/30 blur-3xl" />

      <div className="relative mx-auto flex min-h-screen w-full max-w-lg flex-col items-center px-5 py-10">
        <div className="rounded-3xl bg-white px-6 py-4 shadow-lg">
          <AhoLogo size={64} />
        </div>

        <h1 className="mt-6 text-center text-2xl font-extrabold text-primary-foreground">
          حمّل تطبيق AHO
        </h1>
        <p className="mt-2 text-center text-sm text-primary-foreground/85">
          أول تطبيق طلبات في محافظة الدقهلية — ثبّته على شاشتك الرئيسية في ثوانٍ، بدون متجر تطبيقات.
        </p>

        <div className="mt-7 w-full rounded-3xl bg-card p-5 shadow-2xl">
          <div className="flex flex-col items-center">
            <div className="rounded-2xl border-4 border-primary/10 bg-white p-3">
              {qr ? (
                <img
                  src={qr}
                  alt="امسح الكود لتحميل تطبيق AHO"
                  className="h-44 w-44"
                  width={176}
                  height={176}
                />
              ) : (
                <div className="flex h-44 w-44 items-center justify-center">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                </div>
              )}
            </div>
            <p className="mt-3 text-center text-xs font-semibold text-muted-foreground">
              امسح الكود بكاميرا موبايلك ثم اختر نظامك
            </p>
            <div className="mt-4 grid w-full grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => downloadQrPng(installUrl)}
                className="flex items-center justify-center gap-2 rounded-xl border border-border bg-background px-3 py-2.5 text-xs font-bold text-foreground transition hover:bg-muted"
              >
                <Download className="h-4 w-4" /> تحميل PNG
              </button>
              <button
                type="button"
                onClick={() => downloadQrSvg(installUrl)}
                className="flex items-center justify-center gap-2 rounded-xl border border-border bg-background px-3 py-2.5 text-xs font-bold text-foreground transition hover:bg-muted"
              >
                <Download className="h-4 w-4" /> تحميل SVG
              </button>
            </div>
            <p className="mt-2 text-center text-[11px] text-muted-foreground">
              الملف بإطار AHO وعليه علامتَي iPhone وAndroid — جاهز للطباعة
            </p>
          </div>


          {installed ? (
            <div className="mt-5 flex items-center justify-center gap-2 rounded-2xl bg-primary/10 px-4 py-4 text-sm font-bold text-primary">
              <Check className="h-5 w-5" /> التطبيق متثبّت بالفعل على جهازك
            </div>
          ) : (
            <>
              {detected && (
                <p className="mt-5 text-center text-xs font-bold text-primary">
                  {device.platform === "ios"
                    ? "اكتشفنا إنك على آيفون — اتبع خطوات التثبيت بالأسفل"
                    : "اكتشفنا إنك على أندرويد — اضغط الزر لتثبيت التطبيق"}
                </p>
              )}
              {device.platform === "ios" && !device.iosSafari && (
                <p className="mt-2 rounded-2xl bg-accent/15 px-3 py-2 text-center text-[11px] font-semibold text-foreground">
                  للتثبيت على iOS لازم تفتح الرابط في متصفح Safari
                </p>
              )}
              <div
                className={`mt-3 grid gap-3 ${showIos && showAndroid ? "grid-cols-2" : "grid-cols-1"}`}
              >
                {showIos && (
                  <button
                    type="button"
                    onClick={() => handle("ios")}
                    className="flex flex-col items-center gap-2 rounded-2xl bg-foreground px-4 py-4 text-background transition-transform active:scale-95"
                  >
                    <Apple className="h-7 w-7" />
                    <span className="text-sm font-extrabold">آيفون</span>
                    <span className="text-[11px] opacity-70">iOS / iPadOS</span>
                  </button>
                )}
                {showAndroid && (
                  <button
                    type="button"
                    onClick={() => handle("android")}
                    disabled={busy}
                    className="flex flex-col items-center gap-2 rounded-2xl bg-primary px-4 py-4 text-primary-foreground transition-transform active:scale-95 disabled:opacity-70"
                  >
                    {busy ? (
                      <Loader2 className="h-7 w-7 animate-spin" />
                    ) : (
                      <Smartphone className="h-7 w-7" />
                    )}
                    <span className="text-sm font-extrabold">أندرويد</span>
                    <span className="text-[11px] opacity-80">Android</span>
                  </button>
                )}
              </div>
              {detected && (
                <button
                  type="button"
                  onClick={() => setShowBoth(true)}
                  className="mx-auto mt-3 block text-[11px] font-bold text-muted-foreground underline underline-offset-4"
                >
                  {device.platform === "ios"
                    ? "أنا على أندرويد — اعرض خطوات أندرويد"
                    : "أنا على آيفون — اعرض خطوات الآيفون"}
                </button>
              )}
            </>
          )}


          <p className="mt-4 text-center text-[11px] leading-5 text-muted-foreground">
            التثبيت مجاني وسريع ولا يستهلك مساحة تقريبًا — التطبيق بيشتغل بنفس أداء تطبيقات المتجر.
          </p>
        </div>
      </div>

      {sheet && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4"
          onClick={() => setSheet(null)}
        >
          <div
            className="w-full max-w-lg rounded-t-3xl bg-card p-6 sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-muted sm:hidden" />
            <h2 className="text-lg font-extrabold text-foreground">
              {sheet === "ios" ? "التثبيت على الآيفون" : "التثبيت على الأندرويد"}
            </h2>
            <ol className="mt-4 space-y-3">
              {steps.map((s, i) => (
                <li key={i} className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <s.icon className="h-4 w-4" />
                  </span>
                  <span className="pt-2 text-sm font-medium text-foreground">{s.text}</span>
                </li>
              ))}
            </ol>
            <button
              type="button"
              onClick={() => setSheet(null)}
              className="mt-6 w-full rounded-2xl bg-primary py-3 text-sm font-extrabold text-primary-foreground"
            >
              تمام، فهمت
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
