import { useEffect, useRef, useState } from "react";
import splashVideo from "@/assets/aho-splash.mp4.asset.json";
import splashPoster from "@/assets/aho-splash-poster.jpg.asset.json";

const MAX_MS = 8000;

/**
 * Full-screen intro video shown once at app start (per browser session).
 * Fits the screen on every device (contain, never cropped/oversized).
 */
export function SplashScreen({ onDone }: { onDone: () => void }) {
  const [hiding, setHiding] = useState(false);
  const doneRef = useRef(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    setHiding(true);
    setTimeout(onDone, 400);
  };

  useEffect(() => {
    const t = setTimeout(finish, MAX_MS);

    // iOS/Android: autoplay only allowed when muted + playsinline.
    const v = videoRef.current;
    if (v) {
      v.muted = true;
      v.defaultMuted = true;
      const tryPlay = () => {
        const p = v.play();
        if (p && typeof p.catch === "function") {
          // If autoplay is blocked (low power mode / strict policies), skip the splash.
          p.catch(() => finish());
        }
      };
      if (v.readyState >= 2) tryPlay();
      else v.addEventListener("loadeddata", tryPlay, { once: true });
    }

    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      onClick={finish}
      className={`fixed inset-0 z-[100] bg-[var(--brand)] flex items-center justify-center overflow-hidden transition-opacity duration-400 ${
        hiding ? "opacity-0" : "opacity-100"
      }`}
      style={{ height: "100dvh", width: "100vw" }}
    >
      <video
        ref={videoRef}
        src={splashVideo.url}
        poster={splashPoster.url}
        autoPlay
        muted
        playsInline
        {...({ "webkit-playsinline": "true" } as Record<string, string>)}

        disablePictureInPicture
        controls={false}
        preload="auto"
        onEnded={finish}
        onError={finish}
        onStalled={() => {}}
        className="max-w-full max-h-full w-auto h-auto object-contain"
      />
      <button
        onClick={finish}
        className="absolute bottom-[max(2rem,env(safe-area-inset-bottom))] inset-x-0 mx-auto w-fit text-xs font-bold text-white/90 px-4 py-2 rounded-full bg-black/30 backdrop-blur"
      >
        تخطي
      </button>
    </div>
  );
}
